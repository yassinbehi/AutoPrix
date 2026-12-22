// Écart et badge : fonctions pures, utilisées par le serveur et par le navigateur.
// Le badge n'est jamais stocké : il se recalcule à partir des valeurs enregistrées.
import type { Badge } from "@/generated/prisma/enums";

export type DonneesBadge = {
  prixVendeur: number;
  disponible: boolean;
  prixEstime: number | null;
  confiance: string | null;
  seuilBadgePct: number | null;
};

// Écart en %, arrondi à 1 décimale. Positif : le vendeur demande plus que l'estimation.
// Les prix sont entiers : on divise une seule fois, pour éviter les erreurs d'arrondi.
export function calculerEcart(prixVendeur: number, prixEstime: number): number {
  const difference = prixVendeur - prixEstime;
  const ecart = Math.round((Math.abs(difference) * 1000) / prixEstime) / 10;
  return difference < 0 && ecart > 0 ? -ecart : ecart;
}

// null : pas de badge. Un écart exactement égal au seuil donne « prix correct ».
export function calculerBadge(d: DonneesBadge): Badge | null {
  if (!d.disponible || d.prixEstime === null || d.seuilBadgePct === null) return null;
  if (d.confiance !== "normale") return null;
  const ecart = calculerEcart(d.prixVendeur, d.prixEstime);
  if (ecart < -d.seuilBadgePct) return "BONNE_AFFAIRE";
  if (ecart > d.seuilBadgePct) return "SUREVALUE";
  return "PRIX_CORRECT";
}
