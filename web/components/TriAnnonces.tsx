"use client";

import { useRouter } from "next/navigation";
import { adresseListe } from "@/lib/adresse";
import type { Filtres } from "@/lib/recherche";

// Le tri s'applique dès qu'on le choisit.
export function TriAnnonces({ filtres }: { filtres: Filtres }) {
  const router = useRouter();
  return (
    <label className="flex items-center gap-2">
      <span className="text-gris">Trier par</span>
      <select defaultValue={filtres.tri}
        onChange={(e) => router.push(adresseListe(filtres, { tri: e.target.value as Filtres["tri"] }), { scroll: false })}
        className="min-h-11 rounded-md border border-contour bg-white px-3 font-medium hover:border-encre">
        <option value="recentes">Plus récentes</option>
        <option value="prix-asc">Prix croissant</option>
        <option value="prix-desc">Prix décroissant</option>
      </select>
    </label>
  );
}
