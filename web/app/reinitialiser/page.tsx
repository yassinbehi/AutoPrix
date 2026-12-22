import type { Metadata } from "next";
import Link from "next/link";
import { FormulaireReinitialisation } from "./FormulaireReinitialisation";

export const metadata: Metadata = { title: "Nouveau mot de passe" };

export default async function PageReinitialisation({ searchParams }: PageProps<"/reinitialiser">) {
  const { jeton } = await searchParams;
  return (
    <main className="mx-auto w-full max-w-md px-4 py-10">
      <div className="panneau p-6 sm:p-8">
        <h1 className="font-titre text-3xl font-bold">Nouveau mot de passe</h1>
        {typeof jeton === "string" && jeton ? (
          <FormulaireReinitialisation jeton={jeton} />
        ) : (
          <p className="mt-4">
            Ce lien est incomplet. <Link href="/mot-de-passe-oublie" className="lien">Demander un nouveau lien</Link>
          </p>
        )}
      </div>
    </main>
  );
}
