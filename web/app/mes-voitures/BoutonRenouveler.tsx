"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { DUREE_ANNONCE_JOURS } from "@/lib/limites";
import { renouvelerAnnonce } from "./actions";

export function BoutonRenouveler({ annonceId, titre }: { annonceId: number; titre: string }) {
  const router = useRouter();
  const [message, setMessage] = useState<string | null>(null);
  const [enCours, demarrer] = useTransition();

  function renouveler() {
    setMessage(null);
    demarrer(async () => {
      const echec = await renouvelerAnnonce(annonceId).catch(() => "Le renouvellement a échoué. Réessayez.");
      setMessage(echec);
      if (!echec) router.refresh();
    });
  }

  return (
    <div>
      <button type="button" onClick={renouveler} disabled={enCours} className="bouton-contour w-full">
        {enCours ? "Renouvellement…" : `Renouveler ${DUREE_ANNONCE_JOURS} jours`}
        <span className="sr-only"> l’annonce {titre}</span>
      </button>
      <p role="alert" className="mt-1 text-sm font-medium text-erreur empty:hidden">{message}</p>
    </div>
  );
}
