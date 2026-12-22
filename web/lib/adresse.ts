// Adresse de la liste pour des filtres donnés. Les valeurs vides ou par défaut sont retirées : l'adresse reste courte.
import type { Filtres } from "@/lib/recherche";

export function adresseListe(filtres: Filtres, changements: Partial<Filtres> = {}): string {
  const url = new URLSearchParams();
  // Tout changement ramène à la page 1, sauf si une page est demandée
  for (const [nom, valeur] of Object.entries({ ...filtres, page: 1, ...changements })) {
    const parDefaut = (nom === "tri" && valeur === "recentes") || (nom === "page" && valeur === 1);
    if (valeur !== undefined && !parDefaut) url.set(nom, String(valeur));
  }
  return url.size ? `/?${url}` : "/";
}
