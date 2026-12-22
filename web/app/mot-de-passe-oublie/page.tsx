import type { Metadata } from "next";
import Link from "next/link";
import { FormulaireOubli } from "./FormulaireOubli";

export const metadata: Metadata = { title: "Mot de passe oublié" };

export default function PageOubli() {
  return (
    <main className="mx-auto w-full max-w-md px-4 py-10">
      <div className="panneau p-6 sm:p-8">
        <h1 className="font-titre text-3xl font-bold">Mot de passe oublié</h1>
        <p className="mt-3 text-gris">Entrez votre e-mail : vous recevrez un lien pour choisir un nouveau mot de passe.</p>
        <FormulaireOubli />
        <p className="mt-6">
          <Link href="/connexion" className="lien">Retour à la connexion</Link>
        </p>
      </div>
    </main>
  );
}
