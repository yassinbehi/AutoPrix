"use client";

import { signOut } from "next-auth/react";
import { useActionState, useEffect, useState, useTransition } from "react";
import { Champ } from "@/components/Champ";
import { deconnecterPartout, renvoyerVerification, supprimerCompte } from "./actions";

export function RenvoyerVerification() {
  const [message, setMessage] = useState("");
  const [enCours, demarrer] = useTransition();
  return (
    <div className="mt-3">
      <button type="button" disabled={enCours} className="bouton-contour"
        onClick={() => demarrer(async () => setMessage(await renvoyerVerification().catch(() => "Envoi impossible. Réessayez.")))}>
        {enCours ? "Envoi…" : "Renvoyer le lien de confirmation"}
      </button>
      <p role="status" className="mt-2 empty:hidden">{message}</p>
    </div>
  );
}

export function DeconnecterPartout() {
  const [enCours, demarrer] = useTransition();
  const [echec, setEchec] = useState(false);
  return (
    <div className="mt-3">
      <button type="button" disabled={enCours} className="bouton-contour"
        onClick={() =>
          demarrer(async () => {
            try {
              await deconnecterPartout();
              await signOut({ callbackUrl: "/connexion" });
            } catch {
              setEchec(true);
            }
          })
        }>
        {enCours ? "Déconnexion…" : "Me déconnecter de tous les appareils"}
      </button>
      {echec && <p role="alert" className="mt-2 font-medium text-erreur">La déconnexion a échoué. Réessayez.</p>}
    </div>
  );
}

export function SupprimerCompte() {
  const [etat, action, enCours] = useActionState(supprimerCompte, {});
  // Le compte n'existe plus : on efface aussi le cookie de session de ce navigateur
  useEffect(() => {
    if (etat.supprime) signOut({ callbackUrl: "/" });
  }, [etat.supprime]);
  if (etat.supprime) return <p role="status" className="mt-3">Votre compte est supprimé. Au revoir !</p>;
  return (
    <form action={action} noValidate className="mt-3 space-y-3">
      <Champ name="motDePasse" etiquette="Votre mot de passe" type="password" autoComplete="current-password" required />
      <label className="flex items-start gap-2">
        <input type="checkbox" name="confirmation" className="mt-1 size-5" />
        <span>Je comprends que mon compte, toutes mes annonces et leurs photos seront effacés définitivement.</span>
      </label>
      <p role="alert" className="font-medium text-erreur empty:hidden">{etat.erreur}</p>
      <button type="submit" disabled={enCours} className="bouton-contour text-erreur">
        {enCours ? "Suppression…" : "Supprimer mon compte"}
      </button>
    </form>
  );
}
