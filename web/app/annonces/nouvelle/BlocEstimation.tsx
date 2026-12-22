"use client";

import { BadgePrix } from "@/components/BadgePrix";
import { JaugePrix } from "@/components/JaugePrix";
import type { EstimationApi } from "@/lib/api";
import { calculerBadge, calculerEcart } from "@/lib/badge";
import { formatEcart, formatTND, libelleConfiance, libelleRaison, type ReglesAffichage } from "@/lib/format";

// L'écart et le badge sont recalculés ici à chaque frappe, sans rappeler l'API.
type Props = { estimation: EstimationApi; prixVendeur: number; regles: ReglesAffichage | null };

export function BlocEstimation({ estimation: e, prixVendeur, regles }: Props) {
  if (!e.available || e.estimated_price === null) {
    return (
      <p>
        <strong>Estimation indisponible</strong> : {libelleRaison(e.reason, regles)}. Vous pouvez quand même publier.
      </p>
    );
  }
  const badge = calculerBadge({
    prixVendeur,
    disponible: e.available,
    prixEstime: e.estimated_price,
    confiance: e.confidence,
    seuilBadgePct: e.badge_threshold_pct,
  });
  const ecart = prixVendeur > 0 ? calculerEcart(prixVendeur, e.estimated_price) : null;
  return (
    <>
      <p className="text-gris">Prix estimé</p>
      <p className="font-titre text-4xl font-bold">{formatTND(e.estimated_price)}</p>
      {e.confidence === "faible" && (
        <p className="mt-1">Estimation indicative : {libelleConfiance(e.confidence_reason, regles)}.</p>
      )}
      {ecart === null ? (
        <p className="mt-3">Entrez votre prix pour voir l’écart.</p>
      ) : (
        <>
          <div className="mt-4">
            <JaugePrix taille="grande" ecart={ecart} seuil={e.badge_threshold_pct} badge={badge} />
          </div>
          <p className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1">
            {badge && <BadgePrix badge={badge} />}
            <span>
              Écart de votre prix : <strong className="font-titre text-xl">{formatEcart(ecart)}</strong>
            </span>
          </p>
        </>
      )}
    </>
  );
}
