"use server";

import { utilisateurConnecte } from "@/lib/auth";
import { REVELATIONS_PAR_HEURE } from "@/lib/limites";
import { prisma } from "@/lib/prisma";
import { wherePublique } from "@/lib/visibilite";

export type ReponseTelephone =
  | { telephone: string }
  | { erreur: "connexion" | "limite" | "introuvable" | "panne" };

// Le numéro n'est envoyé qu'à un visiteur connecté, après un clic, et au plus 20 fois par heure.
// Chaque affichage est enregistré (RevelationTelephone) : la limite se compte dans cette table.
export async function lireTelephone(annonceId: number): Promise<ReponseTelephone> {
  if (!Number.isSafeInteger(annonceId) || annonceId < 1 || annonceId > 999_999_999) return { erreur: "introuvable" };
  const utilisateur = await utilisateurConnecte();
  if (!utilisateur) return { erreur: "connexion" };
  try {
    return await prisma.$transaction(async (tx) => {
      // Un verrou par utilisateur : deux clics simultanés ne dépassent pas la limite
      await tx.$queryRaw`SELECT 1 AS ok FROM (SELECT pg_advisory_xact_lock(1, ${utilisateur.id}::int)) verrou`;
      const annonce = await tx.annonce.findFirst({
        where: { id: annonceId, ...wherePublique() },
        select: { telephone: true },
      });
      if (!annonce?.telephone) return { erreur: "introuvable" } as const;
      const recentes = await tx.revelationTelephone.count({
        where: { utilisateurId: utilisateur.id, date: { gt: new Date(Date.now() - 3600_000) } },
      });
      if (recentes >= REVELATIONS_PAR_HEURE) return { erreur: "limite" } as const;
      await tx.revelationTelephone.create({ data: { utilisateurId: utilisateur.id, annonceId } });
      return { telephone: annonce.telephone };
    });
  } catch (erreur) {
    console.error("Numéro impossible à lire :", erreur);
    return { erreur: "panne" };
  }
}
