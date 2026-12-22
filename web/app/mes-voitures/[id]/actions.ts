"use server";

import { redirect } from "next/navigation";
import { z } from "zod";
import { utilisateurConnecte } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { schemaModification, schemaModificationDemo } from "@/lib/validation";

type Saisie = { titre: string; description: string; prixVendeur: string; gouvernorat: string; telephone: string };
export type EtatModification = { erreurs: Partial<Record<string, string[]>>; message?: string; saisie: Saisie };

export async function modifierAnnonce(
  annonceId: number,
  _: EtatModification,
  formulaire: FormData,
): Promise<EtatModification> {
  const utilisateur = await utilisateurConnecte();
  if (!utilisateur) redirect("/connexion?retour=/mes-voitures");
  const lire = (nom: string) => String(formulaire.get(nom) ?? "");
  const saisie = {
    titre: lire("titre"), description: lire("description"),
    prixVendeur: lire("prixVendeur"), gouvernorat: lire("gouvernorat"), telephone: lire("telephone"),
  };
  const introuvable = { saisie, erreurs: {}, message: "Cette annonce n’existe plus." };
  if (!Number.isSafeInteger(annonceId) || annonceId < 1 || annonceId > 999_999_999) return introuvable;

  try {
    // Le vendeur fait partie de la condition : l'annonce d'un autre n'est ni lue ni modifiée
    const where = { id: annonceId, utilisateurId: utilisateur.id };
    const annonce = await prisma.annonce.findFirst({ where, select: { estDemo: true } });
    if (!annonce) return introuvable;
    const resultat = (annonce.estDemo ? schemaModificationDemo : schemaModification).safeParse(saisie);
    if (!resultat.success) return { saisie, erreurs: z.flattenError(resultat.error).fieldErrors };
    const { count } = await prisma.annonce.updateMany({ where, data: resultat.data });
    if (count === 0) return introuvable;
  } catch (erreur) {
    console.error("Modification impossible :", erreur);
    return { saisie, erreurs: {}, message: "L’annonce n’a pas pu être enregistrée. Réessayez dans un instant." };
  }
  redirect(`/annonces/${annonceId}`);
}
