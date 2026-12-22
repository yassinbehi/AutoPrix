// Filtres en cours, chacun avec un lien pour le retirer.
import Link from "next/link";
import { adresseListe } from "@/lib/adresse";
import { formatKm, formatTND, libelleBoite, libelleCarburant } from "@/lib/format";
import type { Filtres } from "@/lib/recherche";

export function FiltresActifs({ filtres: f }: { filtres: Filtres }) {
  // [texte affiché, changement qui retire le filtre]
  const actifs: [string, Partial<Filtres>][] = [];
  if (f.q) actifs.push([`« ${f.q} »`, { q: undefined }]);
  if (f.gouvernorat) actifs.push([f.gouvernorat, { gouvernorat: undefined }]);
  if (f.marque) actifs.push([f.marque, { marque: undefined, modele: undefined }]);
  if (f.marque && f.modele) actifs.push([f.modele, { modele: undefined }]);
  if (f.prixMin !== undefined) actifs.push([`Dès ${formatTND(f.prixMin)}`, { prixMin: undefined }]);
  if (f.prixMax !== undefined) actifs.push([`Jusqu’à ${formatTND(f.prixMax)}`, { prixMax: undefined }]);
  if (f.anneeMin !== undefined) actifs.push([`Dès ${f.anneeMin}`, { anneeMin: undefined }]);
  if (f.anneeMax !== undefined) actifs.push([`Jusqu’à ${f.anneeMax}`, { anneeMax: undefined }]);
  if (f.kmMax !== undefined) actifs.push([`Jusqu’à ${formatKm(f.kmMax)}`, { kmMax: undefined }]);
  if (f.carburant) actifs.push([libelleCarburant(f.carburant), { carburant: undefined }]);
  if (f.boite) actifs.push([libelleBoite(f.boite), { boite: undefined }]);
  if (actifs.length === 0) return null;
  return (
    <ul aria-label="Filtres en cours" className="mt-4 flex flex-wrap items-center gap-2">
      {actifs.map(([texte, retrait]) => (
        <li key={texte}>
          <Link href={adresseListe(f, retrait)} scroll={false}
            className="inline-flex min-h-9 items-center gap-2 rounded-md border border-transparent bg-bleu-pale px-3 font-medium text-bleu-fonce hover:border-bleu">
            <span className="sr-only">Retirer le filtre </span>
            {texte}
            <svg aria-hidden="true" viewBox="0 0 12 12" className="size-3 stroke-current stroke-2">
              <path d="M2 2l8 8M10 2l-8 8" />
            </svg>
          </Link>
        </li>
      ))}
      <li>
        <Link href={adresseListe({ tri: f.tri, page: 1 })} scroll={false} className="lien inline-flex min-h-9 items-center px-1">
          Tout effacer
        </Link>
      </li>
    </ul>
  );
}
