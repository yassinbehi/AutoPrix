// Verdicts de prix avec leur nombre d'annonces : le filtre principal du site.
import Link from "next/link";
import type { Badge } from "@/generated/prisma/enums";
import { adresseListe } from "@/lib/adresse";
import { LIBELLES_BADGE } from "@/lib/format";
import type { Comptes, Filtres } from "@/lib/recherche";

const POINTS: Record<Badge, string> = {
  BONNE_AFFAIRE: "bg-affaire",
  PRIX_CORRECT: "bg-correct",
  SUREVALUE: "bg-cher",
};

export function FiltreVerdict({ filtres, comptes }: { filtres: Filtres; comptes: Comptes }) {
  const choix: { badge?: Badge; texte: string; n: number }[] = [
    { texte: "Toutes", n: comptes.total },
    ...(Object.keys(LIBELLES_BADGE) as Badge[]).map((badge) => ({
      badge, texte: LIBELLES_BADGE[badge], n: comptes[badge] ?? 0,
    })),
  ];
  return (
    <nav aria-label="Filtrer par verdict de prix">
      <ul className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        {choix.map(({ badge, texte, n }) => (
          <li key={texte}>
            <Link href={adresseListe(filtres, { badge })} scroll={false}
              aria-current={filtres.badge === badge ? "true" : undefined}
              className={`flex h-full min-h-11 items-center gap-2 rounded-lg border px-3 py-2 font-medium ${
                filtres.badge === badge ? "border-encre bg-encre text-white" : "border-trait bg-white hover:border-encre"
              }`}>
              {badge && <span aria-hidden="true" className={`size-3 shrink-0 rounded-full border-2 border-white ${POINTS[badge]}`} />}
              {texte}
              <span className="ml-auto font-titre text-lg font-semibold">{n}</span>
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
