"use client";

import { useActionState } from "react";
import { Champ } from "@/components/Champ";
import { demanderReinitialisation } from "./actions";

export function FormulaireOubli() {
  const [etat, action, enCours] = useActionState(demanderReinitialisation, { erreurs: {}, envoye: false, email: "" });
  if (etat.envoye) {
    return (
      <p role="status" className="mt-6 rounded-md bg-bleu-pale p-3 text-bleu-fonce">
        Si un compte existe avec l’adresse {etat.email}, un lien pour choisir un nouveau mot de passe vient d’y être
        envoyé. Il est valable une heure.
      </p>
    );
  }
  return (
    <form action={action} noValidate className="mt-6 space-y-4">
      <Champ name="email" etiquette="E-mail du compte" type="email" autoComplete="email" required
        defaultValue={etat.email} erreur={etat.erreurs.email?.[0]} />
      <p role="alert" className="font-medium text-erreur empty:hidden">{etat.message}</p>
      <button type="submit" disabled={enCours} className="bouton w-full">
        {enCours ? "Envoi…" : "Recevoir un lien"}
      </button>
    </form>
  );
}
