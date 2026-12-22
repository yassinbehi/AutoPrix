// Accueil : liste des annonces, filtres, tri et pagination.
import Link from "next/link";
import { CarteAnnonce } from "@/components/CarteAnnonce";
import { BandeauAccueil } from "@/components/BandeauAccueil";
import { FiltresActifs } from "@/components/FiltresActifs";
import { FiltresAnnonces } from "@/components/FiltresAnnonces";
import { FiltreVerdict } from "@/components/FiltreVerdict";
import { Pagination } from "@/components/Pagination";
import { TriAnnonces } from "@/components/TriAnnonces";
import { adresseListe } from "@/lib/adresse";
import { annonceVedette, chercherAnnonces, compterVerdicts, lireFiltres, marquesEnVente } from "@/lib/recherche";

export default async function PageAnnonces({ searchParams }: PageProps<"/">) {
  const filtres = lireFiltres(await searchParams);
  // Le bandeau n'apparaît qu'à l'arrivée : après un filtre ou un changement de page, on voit tout de suite les résultats
  const arrivee = adresseListe(filtres, { page: filtres.page }) === "/";
  const [{ annonces, total, page, pages }, comptes, marques, vedette] = await Promise.all([
    chercherAnnonces(filtres),
    compterVerdicts(filtres),
    marquesEnVente(),
    arrivee ? annonceVedette() : null,
  ]);
  const avecImage = annonces.some((a) => a.photos.length > 0);
  return (
    <main>
      {arrivee && <BandeauAccueil vedette={vedette} />}
      <div className="mx-auto w-full max-w-7xl px-4 py-8 sm:px-6">
      {!arrivee && <h1 className="font-titre text-3xl font-bold sm:text-4xl">Voitures d’occasion en Tunisie</h1>}
      <div id="annonces" className="mt-6 grid scroll-mt-4 items-start gap-6 lg:grid-cols-[17rem_1fr]">
        {/* key : les champs reprennent les valeurs de l'URL (bouton Retour, réinitialisation) */}
        <FiltresAnnonces key={JSON.stringify(filtres)} filtres={filtres} marques={marques} />
        <section aria-label="Résultats" className="min-w-0">
          <FiltreVerdict filtres={filtres} comptes={comptes} />
          <FiltresActifs filtres={filtres} />
          <div className="my-4 flex min-h-11 flex-wrap items-center justify-between gap-x-4 gap-y-2">
            <p role="status" className="font-semibold">
              {total === 0 ? "Aucune annonce trouvée" : `${total} annonce${total > 1 ? "s" : ""}`}
            </p>
            {total > 1 && <TriAnnonces key={filtres.tri} filtres={filtres} />}
          </div>
          {total === 0 ? (
            <div className="panneau px-6 py-12 text-center">
              <p>Aucune voiture ne réunit tous ces critères. Retirez un filtre ou élargissez le prix.</p>
              <Link href="/" className="bouton mt-5">Voir toutes les annonces</Link>
            </div>
          ) : (
            <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
              {annonces.map((annonce) => (
                <li key={annonce.id}>
                  <CarteAnnonce annonce={annonce} avecImage={avecImage} />
                </li>
              ))}
            </ul>
          )}
          <Pagination filtres={filtres} page={page} pages={pages} />
        </section>
      </div>
      </div>
    </main>
  );
}
