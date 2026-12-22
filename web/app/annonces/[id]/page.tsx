// Fiche détail d'une annonce.
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { cache } from "react";
import { CarteAnnonce } from "@/components/CarteAnnonce";
import { utilisateurConnecte } from "@/lib/auth";
import { chargerRegles } from "@/lib/estimation";
import {
  formatDate, formatKm, formatTND, libelleBoite, libelleCarburant,
} from "@/lib/format";
import { estActive } from "@/lib/limites";
import { estPublique } from "@/lib/visibilite";
import { prisma } from "@/lib/prisma";
import { annoncesSimilaires } from "@/lib/recherche";
import { BoutonRenouveler } from "@/app/mes-voitures/BoutonRenouveler";
import { Contact } from "./Contact";
import { DoublePrix } from "./DoublePrix";
import { Galerie } from "./Galerie";

// cache : une seule lecture en base pour le titre de l'onglet et la page
const lireAnnonce = cache(async (id: string) => {
  if (!/^\d{1,9}$/.test(id)) notFound();
  const annonce = await prisma.annonce.findUnique({
    where: { id: Number(id) },
    include: {
      vehicule: true,
      estimation: { include: { modeleML: true } },
      photos: { select: { id: true, credit: true, source: true }, orderBy: { ordre: "asc" } },
      utilisateur: { select: { nom: true, suspendu: true } }, // jamais l'e-mail ni le mot de passe haché
    },
  });
  return annonce ?? notFound();
});

// Une annonce expirée, cachée par la modération ou d'un vendeur suspendu n'est visible que du vendeur et des
// administrateurs
const lireAnnonceVisible = cache(async (id: string) => {
  const [annonce, utilisateur] = await Promise.all([lireAnnonce(id), utilisateurConnecte()]);
  const proprietaire = utilisateur?.id === annonce.utilisateurId;
  if (!estPublique(annonce) && !proprietaire && !utilisateur?.estAdmin) notFound();
  return { annonce, utilisateur, proprietaire };
});

export async function generateMetadata({ params }: PageProps<"/annonces/[id]">): Promise<Metadata> {
  return { title: (await lireAnnonceVisible((await params).id)).annonce.titre };
}

export default async function PageAnnonce({ params }: PageProps<"/annonces/[id]">) {
  const { annonce, utilisateur, proprietaire } = await lireAnnonceVisible((await params).id);
  const { vehicule: v, estimation } = annonce;
  const [regles, similaires] = await Promise.all([
    chargerRegles(),
    v ? annoncesSimilaires({ id: annonce.id, prixVendeur: annonce.prixVendeur, marque: v.marque, modele: v.modele, annee: v.annee }) : [],
  ]);
  const modele = estimation?.disponible ? estimation.modeleML : null;
  const active = estActive(annonce);
  const publique = estPublique(annonce);

  const caracteristiques = v && [
    ["Marque", v.marque],
    ["Modèle", v.modele],
    ["Année", String(v.annee)],
    ["Kilométrage", formatKm(v.kilometrage)],
    ["Carburant", libelleCarburant(v.carburant)],
    ["Boîte de vitesses", libelleBoite(v.boite)],
    ["Puissance fiscale", `${v.puissanceFiscale}\u00a0CV`],
  ];

  return (
    <main className="mx-auto w-full max-w-6xl px-4 py-6 sm:px-6">
      <Link href="/" className="lien inline-flex min-h-11 items-center">
        Toutes les annonces
      </Link>
      <h1 className="mt-1 font-titre text-3xl font-bold wrap-anywhere sm:text-4xl">{annonce.titre}</h1>
      <p className="mt-2 text-gris">
        {annonce.estDemo && "Annonce de démonstration. "}
        Publiée le {formatDate(annonce.dateCreation)} par {annonce.utilisateur.nom}
        {annonce.gouvernorat && <>, gouvernorat de {annonce.gouvernorat}</>}.
        {proprietaire && (
          <>
            {" "}
            <Link href={`/mes-voitures/${annonce.id}`} className="lien font-medium">Modifier mon annonce</Link>
          </>
        )}
      </p>

      {annonce.masquee && (
        <p role="status" className="mt-4 rounded-lg border-2 border-erreur bg-white p-4">
          <strong>Annonce cachée par la modération</strong>
          {annonce.raisonMasquage && <> : {annonce.raisonMasquage}</>}. Les visiteurs ne la voient pas.
        </p>
      )}
      {annonce.utilisateur.suspendu && (
        <p role="status" className="mt-4 rounded-lg border-2 border-erreur bg-white p-4">
          <strong>Compte du vendeur suspendu</strong> : ses annonces ne sont plus visibles.
        </p>
      )}
      {utilisateur?.estAdmin && (
        <p className="mt-2">
          <Link href={`/admin/annonces?q=${annonce.id}`} className="lien">Modérer cette annonce</Link>
        </p>
      )}
      {proprietaire && (
        <div role="status" className="panneau mt-4 flex flex-wrap items-center justify-between gap-3 p-4">
          <p>
            {active
              ? <>Votre annonce est en ligne jusqu’au {formatDate(annonce.dateExpiration)}.</>
              : <strong>Votre annonce a expiré le {formatDate(annonce.dateExpiration)} : elle n’est plus visible.</strong>}
          </p>
          <BoutonRenouveler annonceId={annonce.id} titre={annonce.titre} />
        </div>
      )}

      {/* Mobile : photos, prix, puis le reste. Grand écran : le prix et le contact restent visibles à droite */}
      <div className="mt-6 grid items-start gap-6 lg:grid-cols-[1fr_23rem]">
        {annonce.photos.length > 0 && <Galerie photos={annonce.photos} titre={annonce.titre} />}

        <div className="space-y-6 lg:sticky lg:top-6 lg:col-start-2 lg:row-span-2 lg:row-start-1">
          <DoublePrix prixVendeur={annonce.prixVendeur} estimation={estimation} regles={regles} />
          {/* Le numéro n'est pas envoyé dans la page : seulement après un clic, à un visiteur connecté */}
          {annonce.telephone && publique && (
            <Contact annonceId={annonce.id} vendeur={annonce.utilisateur.nom} connecte={utilisateur !== null} />
          )}
        </div>

        <div className="min-w-0 space-y-6 lg:col-start-1">
          {caracteristiques && (
            <section className="panneau p-5 sm:p-6">
              <h2 className="font-titre text-2xl font-semibold">Caractéristiques</h2>
              <dl className="mt-4 grid grid-cols-2 gap-x-6 gap-y-4 sm:grid-cols-3">
                {caracteristiques.map(([nom, valeur]) => (
                  <div key={nom}>
                    <dt className="text-sm text-gris">{nom}</dt>
                    <dd className="text-lg font-semibold wrap-anywhere">{valeur}</dd>
                  </div>
                ))}
              </dl>
            </section>
          )}

          <section className="panneau p-5 sm:p-6">
            <h2 className="font-titre text-2xl font-semibold">Description</h2>
            <p className="mt-3 max-w-[65ch] whitespace-pre-line wrap-anywhere">{annonce.description}</p>
          </section>

          {modele && estimation && (
            <section className="panneau p-5 sm:p-6">
              <h2 className="font-titre text-2xl font-semibold">Comment est calculé ce prix ?</h2>
              <div className="mt-3 max-w-[65ch] space-y-3">
                <p>
                  Prix estimé par un modèle entraîné sur des annonces tunisiennes (version {modele.version}). Sur des
                  annonces qu’il n’avait pas vues, il s’est trompé en moyenne de {formatTND(Math.round(modele.mae / 100) * 100)}
                  {modele.erreurMedianePct !== null && (
                    <>, et de moins de {String(modele.erreurMedianePct).replace(".", ",")}&nbsp;% pour la moitié d’entre elles</>
                  )}.
                </p>
                <p>L’état de la voiture, ses options et ses accidents ne sont pas pris en compte.</p>
              </div>
            </section>
          )}
        </div>
      </div>

      {similaires.length > 0 && (
        <section aria-labelledby="titre-similaires" className="mt-12">
          <h2 id="titre-similaires" className="font-titre text-2xl font-semibold">À comparer avec</h2>
          <ul className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {similaires.map((a) => (
              <li key={a.id}>
                <CarteAnnonce annonce={a} avecImage={similaires.some((s) => s.photos.length > 0)} />
              </li>
            ))}
          </ul>
        </section>
      )}
    </main>
  );
}
