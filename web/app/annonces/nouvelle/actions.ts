"use server";

import { redirect } from "next/navigation";
import { z } from "zod";
import type { EstimationApi } from "@/lib/api";
import { utilisateurConnecte } from "@/lib/auth";
import { chargerListes, estimationAEnregistrer, estimerVehicule } from "@/lib/estimation";
import { autoriser } from "@/lib/frequence";
import { ANNONCES_ACTIVES_MAX, dateExpirationNouvelle } from "@/lib/limites";
import { preparerPhotos } from "@/lib/photos";
import { prisma } from "@/lib/prisma";
import { schemaAnnonce, schemaVehicule } from "@/lib/validation";

export type Erreurs = Partial<Record<string, string[]>>;
export type ReponseEstimation = { estimation?: EstimationApi; erreurs?: Erreurs; panne?: boolean; message?: string };
export type ReponsePublication = { erreurs?: Erreurs; message?: string };

const NON_VERIFIE = "Confirmez d’abord votre adresse e-mail, avec le lien reçu à l’inscription (page « Mon compte »).";
const TROP_D_ANNONCES = `Vous avez déjà ${ANNONCES_ACTIVES_MAX} annonces en ligne : supprimez-en une ou attendez qu’elle expire.`;

// Une Server Action est une adresse publique : chaque action revérifie la connexion.
async function exigerConnexion() {
  const utilisateur = await utilisateurConnecte();
  if (!utilisateur) redirect("/connexion?retour=/annonces/nouvelle");
  return utilisateur;
}

const annoncesActives = (utilisateurId: number, tx: Pick<typeof prisma, "annonce"> = prisma) =>
  tx.annonce.count({ where: { utilisateurId, dateExpiration: { gt: new Date() } } });

// Bouton « Estimer le prix » : rien n'est enregistré.
export async function estimerPrix(saisie: Record<string, unknown>): Promise<ReponseEstimation> {
  const utilisateur = await exigerConnexion();
  if (!utilisateur.emailVerifie) return { message: NON_VERIFIE };
  const resultat = schemaVehicule(await chargerListes()).safeParse(saisie);
  if (!resultat.success) return { erreurs: z.flattenError(resultat.error).fieldErrors };
  if (!(await autoriser("estimation", utilisateur.id))) {
    return { message: "Trop d’estimations demandées en une heure. Réessayez plus tard." };
  }
  try {
    return { estimation: await estimerVehicule(resultat.data) };
  } catch (erreur) {
    console.error("Estimation impossible :", erreur);
    return { panne: true };
  }
}

export async function publierAnnonce(formulaire: FormData): Promise<ReponsePublication> {
  const utilisateur = await exigerConnexion();
  if (!utilisateur.emailVerifie) return { message: NON_VERIFIE };
  const resultat = schemaAnnonce(await chargerListes()).safeParse(Object.fromEntries(formulaire));
  if (!resultat.success) return { erreurs: z.flattenError(resultat.error).fieldErrors };
  // Vérifié avant le travail coûteux (photos, estimation), puis de nouveau sous verrou au moment d'enregistrer
  if ((await annoncesActives(utilisateur.id)) >= ANNONCES_ACTIVES_MAX) return { message: TROP_D_ANNONCES };
  if (!(await autoriser("publication", utilisateur.id))) {
    return { message: "Vous avez publié beaucoup d’annonces aujourd’hui. Réessayez demain." };
  }
  const photos = await preparerPhotos(formulaire.getAll("photos"));
  if ("images" in photos && photos.images.length === 0) {
    return { erreurs: { photos: ["Ajoutez au moins une photo de la voiture."] } };
  }
  if ("erreur" in photos) return { erreurs: { photos: [photos.erreur] } };

  const { titre, description, prixVendeur, telephone, gouvernorat, ...vehicule } = resultat.data;
  // L'estimation est refaite ici : un prix estimé envoyé par le navigateur n'est jamais lu.
  const estimation = await estimationAEnregistrer(vehicule);

  let id: number | null;
  try {
    id = await prisma.$transaction(async (tx) => {
      // Un verrou par vendeur : deux publications simultanées ne dépassent pas la limite
      await tx.$queryRaw`SELECT 1 AS ok FROM (SELECT pg_advisory_xact_lock(2, ${utilisateur.id}::int)) verrou`;
      if ((await annoncesActives(utilisateur.id, tx)) >= ANNONCES_ACTIVES_MAX) return null;
      const annonce = await tx.annonce.create({
        data: {
          titre,
          description,
          prixVendeur,
          telephone,
          gouvernorat,
          dateExpiration: dateExpirationNouvelle(),
          utilisateurId: utilisateur.id,
          vehicule: { create: vehicule },
          estimation: { create: estimation },
          photos: { create: photos.images.map((contenu, ordre) => ({ contenu, ordre })) },
        },
      });
      return annonce.id;
    });
  } catch (erreur) {
    console.error("Publication impossible :", erreur);
    return { message: "L’annonce n’a pas pu être enregistrée. Réessayez dans un instant." };
  }
  if (id === null) return { message: TROP_D_ANNONCES };
  redirect(`/annonces/${id}`);
}
