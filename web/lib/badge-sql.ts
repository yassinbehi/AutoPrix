// Même règle que lib/badge.ts, écrite en SQL pour filtrer et paginer dans la base.
// lib/badge-sql.test.ts vérifie que les deux donnent toujours le même badge.
// Alias attendus dans la requête : a = "Annonce", e = "Estimation".
import { Prisma } from "@/generated/prisma/client";

// Type numeric : calcul décimal exact, arrondi à 1 décimale comme calculerEcart
const ECART = Prisma.sql`round((a."prixVendeur" - e."prixEstime")::numeric * 100 / e."prixEstime", 1)`;
const SEUIL = Prisma.sql`e."seuilBadgePct"::numeric`;

export const BADGE_SQL = Prisma.sql`
  CASE
    WHEN NOT e.disponible OR e."prixEstime" IS NULL OR e."seuilBadgePct" IS NULL THEN NULL
    WHEN e.confiance IS DISTINCT FROM 'normale' THEN NULL
    WHEN ${ECART} < -${SEUIL} THEN 'BONNE_AFFAIRE'
    WHEN ${ECART} > ${SEUIL} THEN 'SUREVALUE'
    ELSE 'PRIX_CORRECT'
  END`;
