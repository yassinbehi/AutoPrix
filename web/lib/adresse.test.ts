import { describe, expect, it } from "vitest";
import { adresseListe } from "./adresse";

describe("adresseListe", () => {
  it("retire les valeurs par défaut", () => {
    expect(adresseListe({ tri: "recentes", page: 1 })).toBe("/");
  });
  it("revient à la page 1 quand un filtre change", () => {
    expect(adresseListe({ marque: "Kia", tri: "recentes", page: 3 }, { badge: "BONNE_AFFAIRE" })).toBe(
      "/?marque=Kia&badge=BONNE_AFFAIRE",
    );
  });
  it("garde les filtres quand la page change", () => {
    expect(adresseListe({ marque: "Kia", tri: "prix-asc", page: 1 }, { page: 2 })).toBe(
      "/?marque=Kia&tri=prix-asc&page=2",
    );
  });
  it("retire un filtre et garde une valeur à zéro", () => {
    expect(adresseListe({ marque: "Kia", prixMin: 0, tri: "recentes", page: 1 }, { marque: undefined })).toBe(
      "/?prixMin=0",
    );
  });
});
