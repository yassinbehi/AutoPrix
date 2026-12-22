import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { utilisateurConnecte } from "@/lib/auth";
import { FormulaireConnexion } from "./FormulaireConnexion";

export const metadata: Metadata = { title: "Connexion" };

// Seules ces pages sont acceptées après la connexion : un lien piégé ne peut pas mener vers un autre site.
const RETOURS_PERMIS: Record<string, string> = {
  "/annonces/nouvelle": "Connectez-vous pour publier une annonce.",
  "/mes-voitures": "Connectez-vous pour voir vos voitures.",
  "/compte": "Connectez-vous pour gérer votre compte.",
};
// Fiche d'une annonce : on y revient pour afficher le numéro du vendeur
const FICHE = /^\/annonces\/[1-9]\d{0,8}$/;

function destinationSure(retour: unknown): string {
  if (typeof retour !== "string") return "/";
  if (FICHE.test(retour)) return retour;
  return Object.keys(RETOURS_PERMIS).find((page) => page === retour) ?? "/";
}

export default async function PageConnexion({ searchParams }: PageProps<"/connexion">) {
  const { retour, inscrit, reinitialise } = await searchParams;
  const destination = destinationSure(retour);
  const consigne = FICHE.test(destination) ? "Connectez-vous pour voir le numéro du vendeur." : RETOURS_PERMIS[destination];
  if (await utilisateurConnecte()) redirect(destination);
  return (
    <main className="mx-auto w-full max-w-md px-4 py-10">
      <div className="panneau p-6 sm:p-8">
      <h1 className="font-titre text-3xl font-bold">Se connecter</h1>
      {inscrit && (
        <p role="status" className="mt-4 rounded-md bg-bleu-pale p-3 text-bleu-fonce">
          Votre compte est créé. Un lien de vérification vous a été envoyé par e-mail : ouvrez-le avant de publier
          une annonce. Vous pouvez déjà vous connecter.
        </p>
      )}
      {reinitialise && (
        <p role="status" className="mt-4 rounded-md bg-bleu-pale p-3 text-bleu-fonce">
          Votre mot de passe est changé, et toutes vos sessions ont été fermées. Connectez-vous avec le nouveau.
        </p>
      )}
      {consigne && <p className="mt-4 rounded-md bg-fond p-3">{consigne}</p>}
      <FormulaireConnexion retour={destination} />
      <p className="mt-6">
        Pas encore de compte ?{" "}
        <Link href="/inscription" className="lien">
          Créer un compte
        </Link>
      </p>
      </div>
    </main>
  );
}
