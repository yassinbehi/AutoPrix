// Limites de fréquence et ralentissement des connexions. La base doit être démarrée ;
// seules les lignes de test (clé aléatoire) sont créées, puis effacées.
import "dotenv/config";
import { randomUUID } from "node:crypto";
import { afterAll, describe, expect, it } from "vitest";
import { attenteMs } from "./auth";
import { autoriser, LIMITES } from "./frequence";
import { prisma } from "./prisma";

const qui = `test-${randomUUID()}`;
afterAll(async () => {
  await prisma.compteurLimite.deleteMany({ where: { cle: { endsWith: qui } } });
  await prisma.$disconnect();
});

describe("autoriser", () => {
  it("accepte jusqu’à la limite, puis refuse", async () => {
    const [max] = LIMITES.renvoiVerification;
    const reponses = [];
    for (let i = 0; i <= max; i++) reponses.push(await autoriser("renvoiVerification", qui));
    expect(reponses).toEqual([...Array(max).fill(true), false]);
  });
  it("compte séparément chaque action", async () => {
    expect(await autoriser("oubliEmail", qui)).toBe(true);
  });
  it("compte juste quand les demandes arrivent ensemble", async () => {
    const [max] = LIMITES.oubliIp;
    const reponses = await Promise.all(Array.from({ length: max + 3 }, () => autoriser("oubliIp", qui)));
    expect(reponses.filter(Boolean)).toHaveLength(max);
  });
});

describe("attenteMs", () => {
  it("laisse 5 essais libres, puis double l’attente jusqu’à 15 minutes au plus", () => {
    expect([0, 4].map(attenteMs)).toEqual([0, 0]);
    expect([5, 6, 7].map(attenteMs)).toEqual([30_000, 60_000, 120_000]);
    expect(attenteMs(50)).toBe(15 * 60_000);
  });
});
