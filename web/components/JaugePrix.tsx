// Jauge de prix : où se place le prix du vendeur par rapport au prix estimé (au milieu).
// Décorative pour les lecteurs d'écran : l'écart et le verdict sont toujours écrits à côté.
import type { Badge } from "@/generated/prisma/enums";
import { positionJauge } from "@/lib/jauge";

const REPERE: Record<Badge, string> = {
  BONNE_AFFAIRE: "bg-affaire",
  PRIX_CORRECT: "bg-correct",
  SUREVALUE: "bg-cher",
};

const TAILLES = {
  petite: { cadre: "h-4", piste: "h-1.5", repere: "size-4 border-[3px]", rayon: "0.5rem" },
  grande: { cadre: "h-7", piste: "h-3", repere: "size-6 border-4", rayon: "0.75rem" },
};

type Props = { ecart: number; seuil: number | null; badge: Badge | null; taille?: keyof typeof TAILLES };

export function JaugePrix({ ecart, seuil, badge, taille = "petite" }: Props) {
  const t = TAILLES[taille];
  return (
    <div aria-hidden="true" className={`relative ${t.cadre}`}>
      <div className={`absolute inset-x-0 top-1/2 flex -translate-y-1/2 gap-0.5 overflow-hidden rounded-full ${t.piste}`}>
        {/* Sans badge (confiance faible), pas de zones colorées : la jauge ne donne pas de verdict */}
        {badge && seuil !== null ? (
          <>
            <span className="bg-affaire-pale" style={{ width: `${positionJauge(-seuil)}%` }} />
            <span className="flex-1 bg-correct-pale" />
            <span className="bg-cher-pale" style={{ width: `${100 - positionJauge(seuil)}%` }} />
          </>
        ) : (
          <span className="flex-1 bg-trait" />
        )}
      </div>
      {/* Trait du prix estimé */}
      <span className="absolute inset-y-0 left-1/2 w-0.5 -translate-x-1/2 bg-encre/50" />
      {/* Repère du prix vendeur ; clamp l'empêche de dépasser des bords */}
      <span
        className={`absolute top-1/2 -translate-x-1/2 -translate-y-1/2 rounded-full border-white shadow-[0_0_0_1px_rgb(21_25_30/0.3)] ${t.repere} ${badge ? REPERE[badge] : "bg-encre"}`}
        style={{ left: `clamp(${t.rayon}, ${positionJauge(ecart)}%, calc(100% - ${t.rayon}))` }}
      />
    </div>
  );
}
