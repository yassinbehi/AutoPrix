// Compte de l'utilisateur connecté : adresse, sessions, suppression.
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { utilisateurConnecte } from "@/lib/auth";
import { DeconnecterPartout, RenvoyerVerification, SupprimerCompte } from "./ActionsCompte";

export const metadata: Metadata = { title: "Mon compte" };

export default async function PageCompte() {
  const u = await utilisateurConnecte();
  if (!u) redirect("/connexion?retour=/compte");
  return (
    <main className="mx-auto w-full max-w-2xl space-y-6 px-4 py-8 sm:px-6">
      <h1 className="font-titre text-3xl font-bold sm:text-4xl">Mon compte</h1>

      <section className="panneau p-5 sm:p-6">
        <h2 className="font-titre text-2xl font-semibold">Adresse e-mail</h2>
        <p className="mt-2 wrap-anywhere">
          {u.email} :{" "}
          {u.emailVerifie ? "confirmée." : <strong>pas encore confirmée. Elle doit l’être pour publier.</strong>}
        </p>
        {!u.emailVerifie && <RenvoyerVerification />}
      </section>

      <section className="panneau p-5 sm:p-6">
        <h2 className="font-titre text-2xl font-semibold">Sessions</h2>
        <p className="mt-2 text-gris">
          Vous avez oublié de vous déconnecter sur un autre appareil ? Fermez toutes vos sessions, y compris celle-ci.
        </p>
        <DeconnecterPartout />
      </section>

      <section className="panneau p-5 sm:p-6">
        <h2 className="font-titre text-2xl font-semibold">Supprimer mon compte</h2>
        <p className="mt-2 text-gris">Votre compte, vos annonces, leurs photos et vos numéros sont effacés. C’est définitif.</p>
        <SupprimerCompte />
      </section>
    </main>
  );
}
