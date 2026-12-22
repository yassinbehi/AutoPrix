// Liens à usage unique et suppression en cascade d'un compte. La base doit être démarrée ;
// un compte temporaire est créé, puis effacé.
import "dotenv/config";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { consommerJeton, creerJeton } from "./jetons";
import { prisma } from "./prisma";

let id: number;
beforeAll(async () => {
  const u = await prisma.utilisateur.create({
    data: { nom: "Test temporaire", email: `temp-${Date.now()}@autoprix.example`, motDePasseHache: "x" },
  });
  id = u.id;
});
afterAll(async () => {
  await prisma.utilisateur.deleteMany({ where: { id } });
  await prisma.$disconnect();
});

describe("jetons", () => {
  it("ne vaut qu’une fois, pour son type, et seul le dernier lien envoyé compte", async () => {
    const ancien = await creerJeton(id, "verification");
    const jeton = await creerJeton(id, "verification");
    expect(await consommerJeton(ancien, "verification")).toBeNull();
    expect(await consommerJeton(jeton, "reinitialisation")).toBeNull();
    expect(await consommerJeton(jeton, "verification")).toBe(id);
    expect(await consommerJeton(jeton, "verification")).toBeNull();
  });
  it("refuse un lien expiré, et la base ne garde que son hachage", async () => {
    const jeton = await creerJeton(id, "reinitialisation");
    expect(await prisma.jetonCompte.count({ where: { hache: jeton } })).toBe(0);
    await prisma.jetonCompte.updateMany({ where: { utilisateurId: id }, data: { expire: new Date(Date.now() - 1000) } });
    expect(await consommerJeton(jeton, "reinitialisation")).toBeNull();
  });
  it("refuse un jeton mal formé sans interroger la base", async () => {
    expect(await consommerJeton("x", "verification")).toBeNull();
    expect(await consommerJeton(undefined, "verification")).toBeNull();
  });
});

describe("suppression du compte", () => {
  it("efface ses annonces, voitures, estimations, photos, numéros vus et liens", async () => {
    const a = await prisma.annonce.create({
      data: {
        titre: "Test", description: "Annonce de test", prixVendeur: 10_000, utilisateurId: id,
        vehicule: { create: { marque: "Kia", modele: "Rio", annee: 2018, kilometrage: 1, carburant: "Petrol", boite: "Manual", puissanceFiscale: 5 } },
        estimation: { create: { disponible: false, raison: "api_unavailable" } },
        photos: { create: [{ ordre: 0, contenu: new Uint8Array([1, 2, 3]) }] },
      },
    });
    await prisma.revelationTelephone.create({ data: { utilisateurId: id, annonceId: a.id } });
    await creerJeton(id, "verification");
    await prisma.utilisateur.delete({ where: { id } });
    const restes = await Promise.all([
      prisma.annonce.count({ where: { id: a.id } }),
      prisma.vehicule.count({ where: { annonceId: a.id } }),
      prisma.estimation.count({ where: { annonceId: a.id } }),
      prisma.photo.count({ where: { annonceId: a.id } }),
      prisma.revelationTelephone.count({ where: { utilisateurId: id } }),
      prisma.jetonCompte.count({ where: { utilisateurId: id } }),
    ]);
    expect(restes).toEqual([0, 0, 0, 0, 0, 0]);
  });
});
