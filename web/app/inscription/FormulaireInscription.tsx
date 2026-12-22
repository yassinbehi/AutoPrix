"use client";

import { useActionState } from "react";
import { Champ } from "@/components/Champ";
import { inscrire } from "./actions";

export function FormulaireInscription() {
  const [etat, action, enCours] = useActionState(inscrire, { erreurs: {}, nom: "", email: "" });
  return (
    <form action={action} noValidate className="mt-6 space-y-4">
      <Champ name="nom" etiquette="Nom" autoComplete="name" required
        defaultValue={etat.nom} erreur={etat.erreurs.nom?.[0]} />
      <Champ name="email" etiquette="E-mail" type="email" autoComplete="email" required
        defaultValue={etat.email} erreur={etat.erreurs.email?.[0]} />
      <Champ name="motDePasse" etiquette="Mot de passe" type="password" autoComplete="new-password" required
        aide="8 caractères minimum" erreur={etat.erreurs.motDePasse?.[0]} />
      <p role="alert" className="font-medium text-erreur empty:hidden">{etat.message}</p>
      <button type="submit" disabled={enCours} className="bouton w-full">
        {enCours ? "Création…" : "Créer mon compte"}
      </button>
    </form>
  );
}
