// Textes et formats affichés. La base garde les valeurs de l'API (Petrol, Manual...).
import type { Badge } from "@/generated/prisma/enums";
import type { Metadata } from "@/lib/api";

export const milliers = (n: number) => String(n).replace(/\B(?=(\d{3})+$)/g, "\u00a0"); // espace insécable

export const formatTND = (prix: number) => `${milliers(prix)}\u00a0TND`;
export const formatKm = (km: number) => `${milliers(km)}\u00a0km`;
export const formatTelephone = (t: string) => t.replace(/^(\d{2})(\d{3})(\d{3})$/, "$1\u00a0$2\u00a0$3");
export const formatEcart = (ecart: number) =>
  `${ecart > 0 ? "+" : ecart < 0 ? "−" : ""}${String(Math.abs(ecart)).replace(".", ",")}\u00a0%`;

export const CARBURANTS: Record<string, string> = {
  Petrol: "Essence",
  Diesel: "Diesel",
  Hybrid: "Hybride",
  Electric: "Électrique",
};
export const BOITES: Record<string, string> = { Manual: "Manuelle", Automatic: "Automatique" };
export const libelleCarburant = (c: string) => CARBURANTS[c] ?? c;
export const libelleBoite = (b: string) => BOITES[b] ?? b;

export const LIBELLES_BADGE: Record<Badge, string> = {
  BONNE_AFFAIRE: "Bonne affaire",
  PRIX_CORRECT: "Prix correct",
  SUREVALUE: "Surévalué",
};

// Chiffres des règles de l'API (/metadata). Sans eux (API en panne), les textes sont écrits sans chiffres.
export type ReglesAffichage = Pick<Metadata, "bounds" | "price_range" | "low_confidence">;

// Pourquoi aucun prix n'est donné. "api_unavailable" vient du site, le reste vient de l'API.
// "out_of_range" : ancien code, gardé pour les annonces estimées avant sa séparation en quatre.
export function libelleRaison(r: string | null, regles: ReglesAffichage | null): string {
  const b = regles?.bounds;
  switch (r) {
    case "unsupported_fuel": return "les voitures électriques ne sont pas encore estimées";
    case "unknown_brand": return "cette marque est absente de nos données";
    case "unknown_model": return "ce modèle est absent de nos données";
    case "unsupported_transmission": return "ce type de boîte n’est pas estimé";
    case "out_of_range_year":
      return `l’année sort du domaine du modèle${b ? ` (de ${b.year.min} à ${b.year.max})` : ""}`;
    case "out_of_range_mileage":
      return `le kilométrage sort du domaine du modèle${b ? ` (${formatKm(b.mileage_km.max)} au maximum)` : ""}`;
    case "out_of_range_fiscal_power":
      return `la puissance fiscale sort du domaine du modèle${b ? ` (de ${b.fiscal_power.min} à ${b.fiscal_power.max}\u00a0CV)` : ""}`;
    case "out_of_range_price":
      return `le prix estimé dépasse le domaine fiable du modèle${regles ? ` (${formatTND(regles.price_range.max)} au maximum)` : ""}`;
    case "out_of_range": return "cette voiture sort du domaine fiable du modèle";
    case "api_unavailable": return "le service d’estimation ne répondait pas";
    default: return "raison inconnue";
  }
}

export function libelleConfiance(r: string | null, regles: ReglesAffichage | null): string {
  const c = regles?.low_confidence;
  switch (r) {
    case "low_price": return c ? `voiture estimée à moins de ${formatTND(c.price_below)}` : "voiture estimée à un prix bas";
    case "high_price": return c ? `voiture estimée à plus de ${formatTND(c.price_above)}` : "voiture estimée à un prix élevé";
    case "rare_model": return c ? `modèle rare, moins de ${c.min_ads} annonces connues` : "modèle rare dans nos données";
    case "old_car": return c ? `voiture de ${c.year_at_most} ou plus ancienne` : "voiture ancienne";
    case "new_car":
      return c ? `voiture plus récente que nos données (${c.year_after} au plus)` : "voiture plus récente que nos données";
    default: return "peu de données comparables";
  }
}

// Date au fuseau de la Tunisie, quel que soit celui du serveur
export const formatDate = (date: Date) =>
  date.toLocaleDateString("fr-FR", { dateStyle: "long", timeZone: "Africa/Tunis" });

// Phrase qui explique le badge au visiteur : l'écart est mesuré par rapport à notre estimation, pas à d'autres annonces
export function phraseBadge(badge: Badge, ecart: number, seuil: number): string {
  if (ecart === 0) return "Au même prix que notre estimation.";
  const taille = formatEcart(Math.abs(ecart)).replace("+", "");
  const phrase = `${taille} ${ecart < 0 ? "moins" : "plus"} cher que notre estimation`;
  return badge === "PRIX_CORRECT"
    ? `${phrase} : c’est dans la marge normale de ${String(seuil).replace(".", ",")}\u00a0%.`
    : `${phrase}.`;
}
