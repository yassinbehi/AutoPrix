// Accès réservé aux administrateurs, et trace de ce qu'ils font.
import "server-only";
import { notFound } from "next/navigation";
import { utilisateurConnecte, type UtilisateurConnecte } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

// Pour un visiteur ou un membre ordinaire, l'administration n'existe pas : page introuvable, pas « accès refusé ».
// À appeler dans chaque page ET chaque action : une Server Action est une adresse publique.
export async function exigerAdmin(): Promise<UtilisateurConnecte> {
  const u = await utilisateurConnecte();
  if (!u?.estAdmin) notFound();
  return u;
}

export type ActionJournal =
  | "masquer"
  | "afficher"
  | "supprimer_annonce"
  | "suspendre"
  | "reactiver"
  | "supprimer_compte"
  | "reestimer";

export function journaliser(admin: UtilisateurConnecte, action: ActionJournal, cible: string, details?: string) {
  return prisma.actionAdmin.create({
    data: { adminId: admin.id, adminEmail: admin.email, action, cible, details: details?.slice(0, 500) },
  });
}

export const idValide = (v: unknown): number | null => {
  const n = Number(v);
  return Number.isSafeInteger(n) && n >= 1 && n <= 999_999_999 ? n : null;
};
