"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { utilisateurConnecte } from "@/lib/auth";
import { ANNONCES_ACTIVES_MAX, DUREE_ANNONCE_JOURS, dateExpirationNouvelle } from "@/lib/limites";
import { prisma } from "@/lib/prisma";

const idValide = (id: number) => Number.isSafeInteger(id) && id >= 1 && id <= 999_999_999;

// Renvoie un message en cas d'échec, sinon null.
export async function supprimerAnnonce(annonceId: number): Promise<string | null> {
  const utilisateur = await utilisateurConnecte();
  if (!utilisateur) redirect("/connexion?retour=/mes-voitures");
  if (!idValide(annonceId)) return "Annonce introuvable.";
  try {
    // utilisateurId dans la condition : l'annonce d'un autre vendeur n'est jamais supprimée.
    // Déjà supprimée dans un autre onglet : rien à faire, la liste est simplement mise à jour.
    await prisma.annonce.deleteMany({ where: { id: annonceId, utilisateurId: utilisateur.id } });
  } catch (erreur) {
    console.error("Suppression impossible :", erreur);
    return "L’annonce n’a pas pu être supprimée. Réessayez dans un instant.";
  }
  revalidatePath("/mes-voitures");
  return null;
}

// Remet l'annonce en ligne pour 60 jours à partir d'aujourd'hui. Une annonce expirée ne revient que si le vendeur
// a moins de 10 annonces en ligne. Renvoie un message en cas d'échec, sinon null.
export async function renouvelerAnnonce(annonceId: number): Promise<string | null> {
  const utilisateur = await utilisateurConnecte();
  if (!utilisateur) redirect("/connexion?retour=/mes-voitures");
  if (!idValide(annonceId)) return "Annonce introuvable.";
  try {
    const message = await prisma.$transaction(async (tx) => {
      await tx.$queryRaw`SELECT 1 AS ok FROM (SELECT pg_advisory_xact_lock(2, ${utilisateur.id}::int)) verrou`;
      const maintenant = new Date();
      const annonce = await tx.annonce.findFirst({
        where: { id: annonceId, utilisateurId: utilisateur.id },
        select: { dateExpiration: true },
      });
      if (!annonce) return "Annonce introuvable.";
      if (annonce.dateExpiration <= maintenant) {
        const actives = await tx.annonce.count({
          where: { utilisateurId: utilisateur.id, dateExpiration: { gt: maintenant } },
        });
        if (actives >= ANNONCES_ACTIVES_MAX) {
          return `Vous avez déjà ${ANNONCES_ACTIVES_MAX} annonces en ligne : supprimez-en une avant de remettre celle-ci.`;
        }
      }
      await tx.annonce.update({ where: { id: annonceId }, data: { dateExpiration: dateExpirationNouvelle(maintenant) } });
      return null;
    });
    if (message) return message;
  } catch (erreur) {
    console.error("Renouvellement impossible :", erreur);
    return `L’annonce n’a pas pu être renouvelée pour ${DUREE_ANNONCE_JOURS} jours. Réessayez dans un instant.`;
  }
  revalidatePath("/mes-voitures");
  revalidatePath(`/annonces/${annonceId}`);
  return null;
}
