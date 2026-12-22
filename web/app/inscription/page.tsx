import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { utilisateurConnecte } from "@/lib/auth";
import { FormulaireInscription } from "./FormulaireInscription";

export const metadata: Metadata = { title: "Inscription" };

export default async function PageInscription() {
  if (await utilisateurConnecte()) redirect("/");
  return (
    <main className="mx-auto w-full max-w-md px-4 py-10">
      <div className="panneau p-6 sm:p-8">
      <h1 className="font-titre text-3xl font-bold">Créer un compte</h1>
      <FormulaireInscription />
      <p className="mt-6">
        Déjà inscrit ?{" "}
        <Link href="/connexion" className="lien">
          Se connecter
        </Link>
      </p>
      </div>
    </main>
  );
}
