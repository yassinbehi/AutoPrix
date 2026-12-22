// Annonces du vendeur connecté.
import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { CarteAnnonce } from "@/components/CarteAnnonce";
import { utilisateurConnecte } from "@/lib/auth";
import { formatDate } from "@/lib/format";
import { ANNONCES_ACTIVES_MAX, estActive } from "@/lib/limites";
import { annoncesDe } from "@/lib/recherche";
import { BoutonRenouveler } from "./BoutonRenouveler";
import { BoutonSupprimer } from "./BoutonSupprimer";

export const metadata: Metadata = { title: "Mes voitures" };

export default async function PageMesVoitures() {
  const utilisateur = await utilisateurConnecte();
  if (!utilisateur) redirect("/connexion?retour=/mes-voitures");
  const annonces = await annoncesDe(utilisateur.id);
  const avecImage = annonces.some((a) => a.photos.length > 0);
  const actives = annonces.filter((a) => estActive(a)).length;
  return (
    <main className="mx-auto w-full max-w-7xl px-4 py-8 sm:px-6">
      <h1 className="font-titre text-3xl font-bold sm:text-4xl">Mes voitures</h1>
      {annonces.length === 0 ? (
        <div className="panneau mt-6 px-6 py-12 text-center">
          <p>Vous n’avez pas encore d’annonce.</p>
          <Link href="/annonces/nouvelle" className="bouton mt-5">Vendre ma voiture</Link>
        </div>
      ) : (
        <>
          <p role="status" className="mt-2 text-lg text-gris">
            {actives} annonce{actives > 1 ? "s" : ""} en ligne sur {ANNONCES_ACTIVES_MAX} au maximum
            {annonces.length > actives && `, ${annonces.length - actives} expirée${annonces.length - actives > 1 ? "s" : ""}`}
          </p>
          <ul className="mt-6 grid gap-x-4 gap-y-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {annonces.map((annonce) => (
              <li key={annonce.id} className="flex flex-col gap-2">
                <div className="flex-1">
                  <CarteAnnonce annonce={annonce} avecImage={avecImage} />
                </div>
                {annonce.masquee && (
                  <p className="text-sm font-semibold text-erreur">
                    Cachée par la modération{annonce.raisonMasquage ? ` : ${annonce.raisonMasquage}` : ""}
                  </p>
                )}
                <p className={`text-sm ${estActive(annonce) ? "text-gris" : "font-semibold text-erreur"}`}>
                  {estActive(annonce)
                    ? `En ligne jusqu’au ${formatDate(annonce.dateExpiration)}`
                    : `Expirée le ${formatDate(annonce.dateExpiration)} : invisible pour les visiteurs`}
                </p>
                <BoutonRenouveler annonceId={annonce.id} titre={annonce.titre} />
                <div className="grid grid-cols-2 gap-2">
                  <Link href={`/mes-voitures/${annonce.id}`} className="bouton-contour">
                    Modifier<span className="sr-only"> l’annonce {annonce.titre}</span>
                  </Link>
                  <BoutonSupprimer annonceId={annonce.id} titre={annonce.titre} />
                </div>
              </li>
            ))}
          </ul>
        </>
      )}
    </main>
  );
}
