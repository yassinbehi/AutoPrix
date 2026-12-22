import { expect, it } from "vitest";
import { formatEcart, formatTND, libelleConfiance, libelleRaison, phraseBadge, type ReglesAffichage } from "./format";

const simple = (texte: string) => texte.replaceAll("\u00a0", " "); // espaces insécables

it("écrit les prix et les écarts à la française", () => {
  expect(simple(formatTND(47_100))).toBe("47 100 TND");
  expect(simple(formatTND(900))).toBe("900 TND");
  expect(simple(formatEcart(12.5))).toBe("+12,5 %");
  expect(simple(formatEcart(-18))).toBe("−18 %");
  expect(simple(formatEcart(0))).toBe("0 %");
});

it("explique chaque badge", () => {
  expect(simple(phraseBadge("BONNE_AFFAIRE", -25.6, 20))).toBe("25,6 % moins cher que notre estimation.");
  expect(simple(phraseBadge("SUREVALUE", 30, 20))).toBe("30 % plus cher que notre estimation.");
  expect(simple(phraseBadge("PRIX_CORRECT", -18, 20))).toBe(
    "18 % moins cher que notre estimation : c’est dans la marge normale de 20 %.",
  );
  expect(phraseBadge("PRIX_CORRECT", 0, 20)).toBe("Au même prix que notre estimation.");
});

const REGLES: ReglesAffichage = {
  bounds: { year: { min: 1970, max: 2027 }, mileage_km: { min: 0, max: 1_000_000 }, fiscal_power: { min: 3, max: 25 } },
  price_range: { min: 15_000, max: 200_000 },
  low_confidence: { min_ads: 5, price_below: 15_000, price_above: 100_000, year_at_most: 2000, year_after: 2026 },
};

it("donne une raison précise pour chaque borne, avec les chiffres de l’API", () => {
  expect(simple(libelleRaison("out_of_range_year", REGLES))).toBe("l’année sort du domaine du modèle (de 1970 à 2027)");
  expect(simple(libelleRaison("out_of_range_mileage", REGLES))).toBe("le kilométrage sort du domaine du modèle (1 000 000 km au maximum)");
  expect(simple(libelleRaison("out_of_range_fiscal_power", REGLES))).toBe("la puissance fiscale sort du domaine du modèle (de 3 à 25 CV)");
  expect(simple(libelleRaison("out_of_range_price", REGLES))).toBe("le prix estimé dépasse le domaine fiable du modèle (200 000 TND au maximum)");
  expect(simple(libelleConfiance("new_car", REGLES))).toBe("voiture plus récente que nos données (2026 au plus)");
});

it("n’invente aucun chiffre quand l’API ne les a pas donnés", () => {
  for (const r of ["out_of_range_year", "out_of_range_mileage", "out_of_range_fiscal_power", "out_of_range_price", "out_of_range"]) {
    expect(libelleRaison(r, null)).not.toMatch(/\d/);
  }
  for (const r of ["low_price", "high_price", "rare_model", "old_car", "new_car"]) {
    expect(libelleConfiance(r, null)).not.toMatch(/\d/);
  }
});
