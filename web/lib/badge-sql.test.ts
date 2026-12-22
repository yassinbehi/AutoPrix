// Compare le badge calculé par la base et par lib/badge.ts. La base doit être démarrée ;
// aucune table n'est lue ni modifiée.
import "dotenv/config";
import { PrismaPg } from "@prisma/adapter-pg";
import { afterAll, expect, it } from "vitest";
import { PrismaClient } from "@/generated/prisma/client";
import { calculerBadge, type DonneesBadge } from "./badge";
import { BADGE_SQL } from "./badge-sql";

const prisma = new PrismaClient({ adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL }) });
afterAll(() => prisma.$disconnect());

function cas(): DonneesBadge[] {
  const liste: DonneesBadge[] = [];
  const ajouter = (prixVendeur: number, prixEstime: number | null, confiance: string | null, seuil: number | null) =>
    liste.push({ prixVendeur, prixEstime, confiance, seuilBadgePct: seuil, disponible: prixEstime !== null });
  for (let estime = 1_000; estime <= 200_000; estime += 700) {
    for (const seuil of [10, 12.5, 20]) {
      // Autour des deux seuils, là où l'arrondi peut changer le badge
      for (const limite of [1 - seuil / 100, 1 + seuil / 100]) {
        for (let pas = -5; pas <= 5; pas++) {
          ajouter(Math.round(estime * (limite + pas * 0.00025)), estime, "normale", seuil);
        }
      }
    }
    ajouter(estime * 2, estime, "faible", 20);
  }
  ajouter(30_000, null, null, 20);
  ajouter(30_000, null, null, null);
  return liste;
}

it("la base et badge.ts donnent le même badge", async () => {
  const liste = cas();
  const lignes = await prisma.$queryRaw<{ badge: string | null }[]>`
    SELECT ${BADGE_SQL} AS badge
    FROM unnest(
      ${liste.map((c) => c.prixVendeur)}::int[], ${liste.map((c) => c.prixEstime)}::int[],
      ${liste.map((c) => c.confiance)}::text[], ${liste.map((c) => c.seuilBadgePct)}::float8[],
      ${liste.map((c) => c.disponible)}::bool[]
    ) WITH ORDINALITY AS a("prixVendeur", pe, conf, seuil, dispo, rang)
    CROSS JOIN LATERAL (
      SELECT a.pe AS "prixEstime", a.conf AS confiance, a.seuil AS "seuilBadgePct", a.dispo AS disponible
    ) e
    ORDER BY a.rang`;
  const attendus = liste.map(calculerBadge);
  expect(lignes.map((l) => l.badge)).toEqual(attendus);
  expect(new Set(attendus).size).toBe(4); // les 3 badges et « pas de badge » sont bien testés
});
