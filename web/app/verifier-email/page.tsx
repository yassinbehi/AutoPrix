// Lien reçu par e-mail après l'inscription. Ouvrir le lien suffit à confirmer l'adresse.
import type { Metadata } from "next";
import Link from "next/link";
import { consommerJeton } from "@/lib/jetons";
import { prisma } from "@/lib/prisma";

export const metadata: Metadata = { title: "Vérification de l’e-mail" };

export default async function PageVerification({ searchParams }: PageProps<"/verifier-email">) {
  const { jeton } = await searchParams;
  const utilisateurId = await consommerJeton(jeton, "verification");
  if (utilisateurId !== null) {
    await prisma.utilisateur.updateMany({
      where: { id: utilisateurId, emailVerifie: null },
      data: { emailVerifie: new Date() },
    });
  }
  return (
    <main className="mx-auto w-full max-w-md px-4 py-10">
      <div className="panneau p-6 sm:p-8">
        <h1 className="font-titre text-3xl font-bold">
          {utilisateurId !== null ? "Adresse confirmée" : "Lien non valable"}
        </h1>
        <p className="mt-4">
          {utilisateurId !== null
            ? "Merci ! Vous pouvez maintenant publier des annonces."
            : "Ce lien a expiré ou a déjà servi. Connectez-vous, puis demandez un nouveau lien dans « Mon compte »."}
        </p>
        <Link href={utilisateurId !== null ? "/annonces/nouvelle" : "/compte"} className="bouton mt-6">
          {utilisateurId !== null ? "Vendre ma voiture" : "Mon compte"}
        </Link>
      </div>
    </main>
  );
}
