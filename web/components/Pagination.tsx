import Link from "next/link";
import { adresseListe } from "@/lib/adresse";
import type { Filtres } from "@/lib/recherche";

// Liens « précédent / suivant » qui gardent les filtres en cours.
export function Pagination({ filtres, page, pages }: { filtres: Filtres; page: number; pages: number }) {
  if (pages <= 1) return null;
  return (
    <nav aria-label="Pagination" className="mt-8 grid grid-cols-[1fr_auto_1fr] items-center gap-4">
      <span>
        {page > 1 && <Link href={adresseListe(filtres, { page: page - 1 })} className="bouton-contour">Précédent</Link>}
      </span>
      <span className="text-gris">Page {page} sur {pages}</span>
      <span className="text-right">
        {page < pages && <Link href={adresseListe(filtres, { page: page + 1 })} className="bouton-contour">Suivant</Link>}
      </span>
    </nav>
  );
}
