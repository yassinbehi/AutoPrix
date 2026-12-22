"use client";

import Link from "next/link";
import { useState } from "react";
import { BadgePrix } from "@/components/BadgePrix";
import { JaugePrix } from "@/components/JaugePrix";
import { calculerBadge, calculerEcart } from "@/lib/badge";
import { formatEcart, formatTND, LIBELLES_BADGE } from "@/lib/format";

type Props = { id: number; titre: string; prixVendeur: number; prixEstime: number; seuil: number };

// Le visiteur fait varier le prix demandé : la jauge et le verdict suivent, avec la même règle que sur les annonces.
export function EssaiPrix({ id, titre, prixVendeur, prixEstime, seuil }: Props) {
  const [prix, setPrix] = useState(prixVendeur);
  const ecart = calculerEcart(prix, prixEstime);
  const badge = calculerBadge({ prixVendeur: prix, prixEstime, disponible: true, confiance: "normale", seuilBadgePct: seuil });
  // De −45 % à +45 % : les trois verdicts sont atteints. Le prix réel reste toujours dans la plage.
  const min = Math.min(prixVendeur, Math.round((prixEstime * 0.55) / 100) * 100);
  const max = Math.max(prixVendeur, Math.round((prixEstime * 1.45) / 100) * 100);

  return (
    <div className="p-5">
      <div className="flex items-baseline justify-between gap-3">
        <p className="font-titre text-xl font-semibold wrap-anywhere">
          <Link href={`/annonces/${id}`} className="hover:underline underline-offset-4">{titre}</Link>
        </p>
        <p className="shrink-0 text-sm text-gris">Estimée {formatTND(prixEstime)}</p>
      </div>
      <div className="mt-3 flex items-center justify-between gap-3">
        <p className="font-titre text-3xl leading-none font-bold">{formatTND(prix)}</p>
        {badge && <BadgePrix badge={badge} />}
      </div>
      <div className="mt-4">
        <JaugePrix taille="grande" ecart={ecart} seuil={seuil} badge={badge} />
      </div>
      <label htmlFor="essai-prix" className="mt-4 flex justify-between gap-3 font-medium">
        Et si le vendeur demandait… <span className="font-semibold">{formatEcart(ecart)}</span>
      </label>
      <input id="essai-prix" type="range" min={min} max={max} step={100} value={prix}
        onChange={(e) => setPrix(Number(e.target.value))}
        aria-valuetext={`${formatTND(prix)}${badge ? `, ${LIBELLES_BADGE[badge]}` : ""}`}
        className="mt-1 h-11 w-full cursor-pointer accent-bleu" />
    </div>
  );
}
