import { describe, expect, it } from "vitest";
import { calculerBadge, calculerEcart, type DonneesBadge } from "./badge";

const base: DonneesBadge = {
  prixVendeur: 40_000,
  disponible: true,
  prixEstime: 40_000,
  confiance: "normale",
  seuilBadgePct: 20,
};
const badge = (d: Partial<DonneesBadge>) => calculerBadge({ ...base, ...d });

describe("calculerEcart", () => {
  it("donne le signe et une décimale", () => {
    expect(calculerEcart(50_000, 40_000)).toBe(25);
    expect(calculerEcart(30_000, 40_000)).toBe(-25);
    expect(calculerEcart(40_100, 30_000)).toBe(33.7);
    expect(Object.is(calculerEcart(39_999, 40_000), 0)).toBe(true); // jamais « -0 »
  });
});

describe("calculerBadge", () => {
  it("donne les 3 badges", () => {
    expect(badge({ prixVendeur: 30_000 })).toBe("BONNE_AFFAIRE");
    expect(badge({ prixVendeur: 41_000 })).toBe("PRIX_CORRECT");
    expect(badge({ prixVendeur: 50_000 })).toBe("SUREVALUE");
  });

  it("reste « prix correct » exactement au seuil", () => {
    expect(badge({ prixVendeur: 32_000 })).toBe("PRIX_CORRECT"); // -20 %
    expect(badge({ prixVendeur: 48_000 })).toBe("PRIX_CORRECT"); // +20 %
  });

  it("change dès 0,1 % au-delà du seuil", () => {
    expect(badge({ prixVendeur: 31_960 })).toBe("BONNE_AFFAIRE"); // -20,1 %
    expect(badge({ prixVendeur: 48_040 })).toBe("SUREVALUE"); // +20,1 %
  });

  it("utilise le seuil enregistré, pas une valeur fixe", () => {
    expect(badge({ prixVendeur: 46_000, seuilBadgePct: 10 })).toBe("SUREVALUE");
    expect(badge({ prixVendeur: 46_000, seuilBadgePct: 20 })).toBe("PRIX_CORRECT");
  });

  it("ne donne pas de badge si l'estimation est indisponible", () => {
    expect(badge({ disponible: false, prixEstime: null, confiance: null })).toBeNull();
    expect(badge({ disponible: false, prixEstime: null, confiance: null, seuilBadgePct: null })).toBeNull();
  });

  it("ne donne pas de badge si la confiance est faible", () => {
    expect(badge({ prixVendeur: 10_000, confiance: "faible" })).toBeNull();
  });
});
