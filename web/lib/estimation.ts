// Lien entre le site (noms français) et l'API d'estimation.
import "server-only";
import { lireMetadata, predire, type Metadata } from "@/lib/api";
import type { ReglesAffichage } from "@/lib/format";
import { prisma } from "@/lib/prisma";

export type VehiculeSaisi = {
  marque: string;
  modele: string;
  annee: number;
  kilometrage: number;
  carburant: string;
  boite: string;
  puissanceFiscale: number;
};

export type Listes = Pick<Metadata, "brands" | "fuels" | "unsupported_fuels" | "transmissions" | "bounds"> & {
  regles: ReglesAffichage | null; // null si l'API est en panne : les textes s'affichent alors sans chiffres
};

// Utilisé seulement si l'API est en panne et que rien n'est en cache :
// marque et modèle deviennent des champs libres, la publication reste possible.
// Même maximum que l'API : l'année en cours + 1 (ia/src/predict.py, annee_max).
const listesSecours = (): Listes => ({
  brands: {},
  fuels: ["Petrol", "Diesel", "Hybrid"],
  unsupported_fuels: ["Electric"],
  transmissions: ["Manual", "Automatic"],
  bounds: {
    year: { min: 1970, max: new Date().getFullYear() + 1 },
    mileage_km: { min: 0, max: 1_000_000 },
    fiscal_power: { min: 3, max: 25 },
  },
  regles: null,
});

export async function chargerListes(): Promise<Listes> {
  try {
    const { brands, fuels, unsupported_fuels, transmissions, bounds, price_range, low_confidence } = await lireMetadata();
    return { brands, fuels, unsupported_fuels, transmissions, bounds, regles: { bounds, price_range, low_confidence } };
  } catch (erreur) {
    console.error("Listes de l'API indisponibles :", erreur);
    return listesSecours();
  }
}

// Seulement les règles, pour les textes des fiches et des cartes
export async function chargerRegles(): Promise<ReglesAffichage | null> {
  return (await chargerListes()).regles;
}

export function estimerVehicule(v: VehiculeSaisi) {
  return predire({
    brand: v.marque,
    model: v.modele,
    year: v.annee,
    mileage_km: v.kilometrage,
    fuel: v.carburant,
    transmission: v.boite,
    fiscal_power: v.puissanceFiscale,
  });
}

// Id du modèle ML en base. Sa fiche est créée depuis /metadata à la première utilisation d'une version.
async function idModeleML(version: string): Promise<number> {
  const connu = await prisma.modeleML.findUnique({ where: { version } });
  if (connu && connu.erreurMedianePct !== null) return connu.id;
  const { model } = await lireMetadata({ sansCache: true });
  if (model.version !== version) throw new Error("La version du modèle a changé pendant l'estimation");
  // Fiche créée avant que l'API publie l'erreur médiane : complétée avec la même version
  if (connu) {
    await prisma.modeleML.update({ where: { id: connu.id }, data: { erreurMedianePct: model.median_error_pct } });
    return connu.id;
  }
  const cree = await prisma.modeleML.upsert({
    where: { version },
    update: {},
    create: {
      version,
      algorithme: model.algorithm,
      mae: model.mae,
      rmse: model.rmse,
      r2: model.r2,
      erreurMedianePct: model.median_error_pct,
      dateEntrainement: new Date(model.trained_at),
    },
  });
  return cree.id;
}

// Valeurs à enregistrer avec l'annonce. Ne lève jamais d'erreur : sans API, estimation indisponible.
export async function estimationAEnregistrer(v: VehiculeSaisi) {
  try {
    const e = await estimerVehicule(v);
    return {
      disponible: e.available,
      prixEstime: e.estimated_price,
      raison: e.reason,
      confiance: e.confidence,
      raisonConfiance: e.confidence_reason,
      seuilBadgePct: e.badge_threshold_pct,
      modeleMLId: await idModeleML(e.model_version),
    };
  } catch (erreur) {
    console.error("Estimation impossible :", erreur);
    return { disponible: false, raison: "api_unavailable" };
  }
}
