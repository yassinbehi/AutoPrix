"use client";

import { useFormStatus } from "react-dom";

// Bouton d'envoi qui demande confirmation avant une action définitive, et se bloque pendant l'envoi.
export function BoutonConfirme({ texte, confirmation, danger = false }: { texte: string; confirmation?: string; danger?: boolean }) {
  const { pending } = useFormStatus();
  return (
    <button type="submit" disabled={pending}
      onClick={(e) => {
        if (confirmation && !window.confirm(confirmation)) e.preventDefault();
      }}
      className={`inline-flex min-h-9 items-center rounded-md border px-3 text-sm font-semibold disabled:opacity-60 ${
        danger ? "border-erreur text-erreur hover:bg-erreur hover:text-white" : "border-contour bg-white hover:border-encre"
      }`}>
      {pending ? "…" : texte}
    </button>
  );
}
