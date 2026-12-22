import type { Badge } from "@/generated/prisma/enums";
import { LIBELLES_BADGE } from "@/lib/format";

const COULEURS: Record<Badge, string> = {
  BONNE_AFFAIRE: "bg-affaire text-white",
  PRIX_CORRECT: "bg-correct-pale text-encre",
  SUREVALUE: "bg-cher text-white",
};

export function BadgePrix({ badge }: { badge: Badge }) {
  return (
    <span className={`inline-block shrink-0 rounded-sm px-2 py-0.5 text-sm font-semibold ${COULEURS[badge]}`}>
      {LIBELLES_BADGE[badge]}
    </span>
  );
}
