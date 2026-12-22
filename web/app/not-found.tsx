import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = { title: "Page introuvable" };

export default function PageIntrouvable() {
  return (
    <main className="mx-auto w-full max-w-md px-4 py-16 text-center">
      <h1 className="font-titre text-3xl font-bold">Page introuvable</h1>
      <p className="mt-3 text-gris">Cette annonce ou cette page n’existe pas, ou n’existe plus.</p>
      <Link href="/" className="bouton mt-6">Voir les annonces</Link>
    </main>
  );
}
