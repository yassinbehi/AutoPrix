import Image from "next/image";
import Link from "next/link";
import { BadgePrix } from "@/components/BadgePrix";
import { JaugePrix } from "@/components/JaugePrix";
import { calculerBadge, calculerEcart } from "@/lib/badge";
import { formatEcart, formatKm, formatTND, libelleBoite, libelleCarburant } from "@/lib/format";
import type { AnnonceListe } from "@/lib/recherche";

// avecImage : réserve la place de l'image, pour aligner la carte avec ses voisines qui ont une photo
export function CarteAnnonce({ annonce, avecImage }: { annonce: AnnonceListe; avecImage: boolean }) {
  const { vehicule: v, estimation: e } = annonce;
  const badge = e && calculerBadge({ prixVendeur: annonce.prixVendeur, ...e });
  const prixEstime = e?.disponible ? e.prixEstime : null;
  // Le nom de la voiture n'est ajouté que si le vendeur ne l'a pas mis dans son titre
  const nom = v ? `${v.marque} ${v.modele}` : "";
  const nomUtile = !annonce.titre.toLowerCase().includes(nom.toLowerCase());

  const photo = annonce.photos.at(0);
  const nbPhotos = annonce._count.photos;

  return (
    <article className="panneau relative flex h-full flex-col p-4 transition-colors focus-within:border-bleu hover:border-bleu">
      {avecImage && (
        <div className="relative -mx-4 -mt-4 mb-4 grid aspect-3/2 place-items-center overflow-hidden rounded-t-[7px] bg-fond">
          {photo ? (
            <>
              {/* alt vide : le titre, juste après, dit déjà de quelle voiture il s'agit */}
              <Image src={`/photos/${photo.id}`} alt="" fill className="object-cover"
                sizes="(min-width: 1280px) 300px, (min-width: 640px) 50vw, 100vw" />
              <span className="absolute right-2 bottom-2 rounded-sm bg-encre/85 px-2 py-0.5 text-sm font-medium text-white">
                {nbPhotos} photo{nbPhotos > 1 ? "s" : ""}
              </span>
            </>
          ) : (
            <span className="text-sm text-gris">Pas de photo</span>
          )}
        </div>
      )}
      <div className="flex items-start justify-between gap-3">
        <h2 className="font-titre text-xl leading-tight font-semibold wrap-anywhere">
          {/* Le lien couvre toute la carte, mais son texte reste le titre */}
          <Link href={`/annonces/${annonce.id}`} className="after:absolute after:inset-0 after:rounded-lg">
            {annonce.titre}
          </Link>
        </h2>
        {annonce.estDemo && (
          <span className="shrink-0 text-sm text-gris">
            Démo<span className="sr-only">nstration</span>
          </span>
        )}
      </div>
      {nomUtile && <p className="text-gris">{nom}</p>}
      {annonce.gouvernorat && <p className="text-sm text-gris">{annonce.gouvernorat}</p>}
      {v && (
        <ul className="mt-2 grid grid-cols-2 gap-x-4 gap-y-0.5 text-[0.9375rem] text-gris">
          <li>{v.annee}</li>
          <li>{formatKm(v.kilometrage)}</li>
          <li>{libelleCarburant(v.carburant)}</li>
          <li>{libelleBoite(v.boite)}</li>
        </ul>
      )}

      <div className="mt-auto pt-5">
        <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
          <p className="font-titre text-[1.625rem] leading-none font-bold">{formatTND(annonce.prixVendeur)}</p>
          {badge && <BadgePrix badge={badge} />}
        </div>
        {e && prixEstime !== null ? (
          <Comparaison ecart={calculerEcart(annonce.prixVendeur, prixEstime)} prixEstime={prixEstime}
            seuil={e.seuilBadgePct} badge={badge} indicatif={e.confiance === "faible"} />
        ) : (
          <p className="mt-3 text-sm text-gris">Estimation indisponible</p>
        )}
      </div>
    </article>
  );
}

type PropsComparaison = {
  ecart: number;
  prixEstime: number;
  seuil: number | null;
  badge: ReturnType<typeof calculerBadge>;
  indicatif: boolean;
};

function Comparaison({ ecart, prixEstime, seuil, badge, indicatif }: PropsComparaison) {
  return (
    <div className="mt-3">
      <JaugePrix ecart={ecart} seuil={seuil} badge={badge} />
      <p className="mt-1.5 flex flex-wrap justify-between gap-x-3 text-sm">
        <span className="text-gris">
          Estimé {formatTND(prixEstime)}
          {indicatif && " (indicatif)"}
        </span>
        <span className="font-semibold">
          <span className="sr-only">Écart : </span>
          {formatEcart(ecart)}
        </span>
      </p>
    </div>
  );
}
