// Modification d'une annonce par son vendeur.
import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { utilisateurConnecte } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { FormulaireModification } from "./FormulaireModification";

export const metadata: Metadata = { title: "Modifier mon annonce" };

export default async function PageModification({ params }: PageProps<"/mes-voitures/[id]">) {
  const utilisateur = await utilisateurConnecte();
  if (!utilisateur) redirect("/connexion?retour=/mes-voitures");
  const { id } = await params;
  if (!/^\d{1,9}$/.test(id)) notFound();
  // L'annonce d'un autre vendeur est « introuvable », comme si elle n'existait pas
  const annonce = await prisma.annonce.findFirst({
    where: { id: Number(id), utilisateurId: utilisateur.id },
    select: {
      id: true, titre: true, description: true, prixVendeur: true, telephone: true, estDemo: true, gouvernorat: true,
      estimation: { select: { prixEstime: true } },
    },
  });
  if (!annonce) notFound();
  return (
    <main className="mx-auto w-full max-w-2xl px-4 py-8 sm:px-6">
      <Link href="/mes-voitures" className="lien inline-flex min-h-11 items-center">Mes voitures</Link>
      <h1 className="mt-1 font-titre text-3xl font-bold sm:text-4xl">Modifier mon annonce</h1>
      <p className="mt-2 text-gris">
        La voiture et ses photos ne changent pas. Pour les corriger, supprimez l’annonce et publiez-en une nouvelle.
      </p>
      <FormulaireModification annonce={annonce} />
    </main>
  );
}
