"use client";

import { useState, useTransition } from "react";
import { supprimerAnnonce } from "./actions";

export function BoutonSupprimer({ annonceId, titre }: { annonceId: number; titre: string }) {
  const [message, setMessage] = useState<string | null>(null);
  const [enCours, demarrer] = useTransition();

  function supprimer() {
    if (!window.confirm(`Supprimer définitivement l’annonce « ${titre} » ?`)) return;
    setMessage(null);
    demarrer(async () => {
      setMessage(await supprimerAnnonce(annonceId).catch(() => "La suppression a échoué. Réessayez."));
    });
  }

  return (
    <>
      <button type="button" onClick={supprimer} disabled={enCours} className="bouton-contour w-full text-erreur">
        {enCours ? "Suppression…" : "Supprimer"}
        <span className="sr-only"> l’annonce {titre}</span>
      </button>
      <p role="alert" className="col-span-2 text-sm font-medium text-erreur empty:hidden">{message}</p>
    </>
  );
}
