import type { Metadata } from "next";
import { redirect } from "next/navigation";
import Link from "next/link";
import { after } from "next/server";
import { lireSante } from "@/lib/api";
import { utilisateurConnecte } from "@/lib/auth";
import { chargerListes } from "@/lib/estimation";
import { ANNONCES_ACTIVES_MAX } from "@/lib/limites";
import { prisma } from "@/lib/prisma";
import { FormulaireAnnonce } from "./FormulaireAnnonce";

export const metadata: Metadata = { title: "Nouvelle annonce" };

export default async function PageNouvelleAnnonce() {
  // Vérifié côté serveur : un visiteur ne reçoit jamais le contenu de la page
  const utilisateur = await utilisateurConnecte();
  if (!utilisateur) redirect("/connexion?retour=/annonces/nouvelle");
  const actives = await prisma.annonce.count({
    where: { utilisateurId: utilisateur.id, dateExpiration: { gt: new Date() } },
  });
  const blocage = !utilisateur.emailVerifie ? (
    <>
      Confirmez d’abord votre adresse e-mail avec le lien reçu à l’inscription.{" "}
      <Link href="/compte" className="lien">Renvoyer le lien</Link>
    </>
  ) : actives >= ANNONCES_ACTIVES_MAX ? (
    <>
      Vous avez déjà {ANNONCES_ACTIVES_MAX} annonces en ligne, le maximum. Supprimez-en une dans{" "}
      <Link href="/mes-voitures" className="lien">Mes voitures</Link> pour en publier une nouvelle.
    </>
  ) : null;
  if (blocage) {
    return (
      <main className="mx-auto w-full max-w-2xl px-4 py-8 sm:px-6">
        <h1 className="font-titre text-3xl font-bold sm:text-4xl">Vendre ma voiture</h1>
        <p role="status" className="panneau mt-6 p-5">{blocage}</p>
      </main>
    );
  }
  // Un hébergement gratuit endort l'API : on la réveille pendant que le vendeur remplit le formulaire.
  // Les listes, gardées en cache, ne suffisent pas à la réveiller.
  after(() => lireSante().catch(() => {}));
  return (
    <main className="mx-auto w-full max-w-6xl px-4 py-8 sm:px-6">
      <h1 className="font-titre text-3xl font-bold sm:text-4xl">Vendre ma voiture</h1>
      <p className="mt-2 max-w-2xl text-lg text-gris">
        Décrivez la voiture, estimez son prix, puis publiez. L’estimation est gratuite et n’oblige à rien.
      </p>
      <FormulaireAnnonce listes={await chargerListes()} />
    </main>
  );
}
