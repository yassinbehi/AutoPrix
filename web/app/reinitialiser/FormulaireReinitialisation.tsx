"use client";

import Link from "next/link";
import { useActionState } from "react";
import { Champ } from "@/components/Champ";
import { reinitialiser } from "./actions";

export function FormulaireReinitialisation({ jeton }: { jeton: string }) {
  const [etat, action, enCours] = useActionState(reinitialiser.bind(null, jeton), { erreurs: {} });
  return (
    <form action={action} noValidate className="mt-6 space-y-4">
      <Champ name="motDePasse" etiquette="Nouveau mot de passe" type="password" autoComplete="new-password" required
        aide="8 caractères minimum" erreur={etat.erreurs.motDePasse?.[0]} />
      <Champ name="confirmation" etiquette="Confirmer le mot de passe" type="password" autoComplete="new-password"
        required erreur={etat.erreurs.confirmation?.[0]} />
      {etat.message && (
        <p role="alert" className="font-medium text-erreur">
          {etat.message} <Link href="/mot-de-passe-oublie" className="lien">Nouveau lien</Link>
        </p>
      )}
      <button type="submit" disabled={enCours} className="bouton w-full">
        {enCours ? "Enregistrement…" : "Changer le mot de passe"}
      </button>
    </form>
  );
}
