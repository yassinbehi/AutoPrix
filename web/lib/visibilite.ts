// Seule définition d'une annonce visible du public : pas expirée, pas cachée par la modération,
// et son vendeur n'est pas suspendu. Le vendeur et les administrateurs voient aussi les autres.
import "server-only";
import { Prisma } from "@/generated/prisma/client";

// Alias attendu dans la requête : a = "Annonce"
export const PUBLIQUE_SQL = Prisma.sql`(a."dateExpiration" > now() AND a.masquee IS NULL
  AND NOT EXISTS (SELECT 1 FROM "Utilisateur" u WHERE u.id = a."utilisateurId" AND u.suspendu IS NOT NULL))`;

export const wherePublique = (): Prisma.AnnonceWhereInput => ({
  dateExpiration: { gt: new Date() },
  masquee: null,
  utilisateur: { suspendu: null },
});

type Etat = { dateExpiration: Date; masquee: Date | null; utilisateur: { suspendu: Date | null } };

export const estPublique = (a: Etat, maintenant = new Date()) =>
  a.dateExpiration > maintenant && a.masquee === null && a.utilisateur.suspendu === null;
