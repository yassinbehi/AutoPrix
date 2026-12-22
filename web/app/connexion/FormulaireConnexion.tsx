"use client";

import { signIn } from "next-auth/react";
import { useState } from "react";
import { Champ } from "@/components/Champ";

export function FormulaireConnexion({ retour }: { retour: string }) {
  const [erreur, setErreur] = useState("");
  const [enCours, setEnCours] = useState(false);

  async function connecter(evenement: React.SubmitEvent<HTMLFormElement>) {
    evenement.preventDefault();
    setErreur("");
    setEnCours(true);
    const saisie = new FormData(evenement.currentTarget);
    try {
      const reponse = await signIn("credentials", {
        email: saisie.get("email"),
        motDePasse: saisie.get("motDePasse"),
        redirect: false,
      });
      if (reponse?.ok) {
        window.location.assign(retour); // rechargement complet : l'en-tête affiche le nom
        return;
      }
      // Même message dans les deux cas : on ne dit pas si l'e-mail existe
      setErreur(
        reponse?.error === "CredentialsSignin"
          ? "E-mail ou mot de passe incorrect."
          : reponse?.error === "suspendu"
            ? "Ce compte a été suspendu par la modération."
            : reponse?.error === "ralenti"
            ? "Trop d’essais. Patientez quelques minutes avant de réessayer, ou réinitialisez votre mot de passe."
            : "Connexion impossible pour le moment. Réessayez.",
      );
    } catch {
      setErreur("Connexion impossible pour le moment. Réessayez.");
    }
    setEnCours(false);
  }

  return (
    // method="post" : même sans JavaScript, le mot de passe ne passe jamais dans l'URL
    <form method="post" onSubmit={connecter} className="mt-6 space-y-4">
      <Champ name="email" etiquette="E-mail" type="email" autoComplete="email" required />
      <Champ name="motDePasse" etiquette="Mot de passe" type="password" autoComplete="current-password" required />
      <p role="alert" className="font-medium text-erreur empty:hidden">
        {erreur}
      </p>
      <button type="submit" disabled={enCours} className="bouton w-full">
        {enCours ? "Connexion…" : "Se connecter"}
      </button>
      <p>
        <a href="/mot-de-passe-oublie" className="lien">Mot de passe oublié ?</a>
      </p>
    </form>
  );
}
