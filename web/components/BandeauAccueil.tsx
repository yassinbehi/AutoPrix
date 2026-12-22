import Image from "next/image";
import Link from "next/link";
import { EssaiPrix } from "@/components/EssaiPrix";
import type { AnnonceListe } from "@/lib/recherche";

// Ouverture de l'accueil. À droite, une vraie annonce dont on peut faire varier le prix.
export function BandeauAccueil({ vedette }: { vedette: AnnonceListe | null }) {
  const e = vedette?.estimation;
  const photo = vedette?.photos.at(0);
  return (
    <section aria-labelledby="titre-accueil" className="bandeau bg-encre text-white">
      <div className="mx-auto grid w-full max-w-7xl items-center gap-8 px-4 py-10 sm:px-6 lg:grid-cols-[1fr_27rem] lg:gap-14 lg:py-14">
        <div>
          <h1 id="titre-accueil" className="font-titre text-4xl leading-[1.05] font-bold sm:text-5xl lg:text-6xl">
            Cette voiture <span className="whitespace-nowrap">vaut-elle</span> vraiment son prix ?
          </h1>
          <p className="mt-5 max-w-xl text-lg text-white/80">
            Des voitures d’occasion en Tunisie, avec une estimation sur chaque annonce. Vous voyez tout de suite si le
            prix est bas, correct ou trop élevé.
          </p>
          <div className="mt-7 flex flex-wrap gap-3">
            <a href="#annonces" className="bouton">Voir les annonces</a>
            <Link href="/annonces/nouvelle"
              className="inline-flex min-h-11 items-center rounded-md border border-white/50 px-5 font-semibold hover:border-white hover:bg-white/10">
              Estimer ma voiture
            </Link>
          </div>
        </div>
        {vedette && photo && e?.prixEstime && e.seuilBadgePct !== null && (
          <div className="overflow-hidden rounded-lg bg-white text-encre">
            <div className="relative aspect-5/3 bg-fond">
              <Image src={`/photos/${photo.id}`} alt={vedette.titre} fill preload className="object-cover"
                sizes="(min-width: 1024px) 432px, 100vw" />
            </div>
            <EssaiPrix id={vedette.id} titre={vedette.titre} prixVendeur={vedette.prixVendeur}
              prixEstime={e.prixEstime} seuil={e.seuilBadgePct} />
          </div>
        )}
      </div>
    </section>
  );
}
