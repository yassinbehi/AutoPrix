// Bloc central de la fiche : prix du vendeur, jauge, prix estimé, écart et verdict.
import { BadgePrix } from "@/components/BadgePrix";
import { JaugePrix } from "@/components/JaugePrix";
import type { EstimationModel } from "@/generated/prisma/models";
import { calculerBadge, calculerEcart } from "@/lib/badge";
import {
  formatEcart, formatTND, libelleConfiance, libelleRaison, phraseBadge, type ReglesAffichage,
} from "@/lib/format";

type Props = { prixVendeur: number; estimation: EstimationModel | null; regles: ReglesAffichage | null };

export function DoublePrix({ prixVendeur, estimation: e, regles }: Props) {
  const prixEstime = e?.disponible ? e.prixEstime : null;
  const ecart = prixEstime === null ? null : calculerEcart(prixVendeur, prixEstime);
  const badge = e && calculerBadge({ prixVendeur, ...e });

  return (
    <section aria-label="Prix" className="panneau p-5 sm:p-6">
      <dl>
        <div>
          <dt className="text-gris">Prix du vendeur</dt>
          <dd className="font-titre text-4xl font-bold">{formatTND(prixVendeur)}</dd>
        </div>
        {ecart !== null && (
          <div className="mt-5 mb-2">
            <JaugePrix taille="grande" ecart={ecart} seuil={e!.seuilBadgePct} badge={badge} />
          </div>
        )}
        <div className={ecart === null ? "mt-4" : "text-center"}>
          <dt className="text-gris">Prix estimé</dt>
          <dd className="font-titre text-xl font-semibold">
            {prixEstime === null ? "Estimation indisponible" : formatTND(prixEstime)}
          </dd>
        </div>
      </dl>

      <div className="mt-5 space-y-2 border-t border-trait pt-4">
        {ecart === null ? (
          <p>Pourquoi : {libelleRaison(e?.raison ?? null, regles)}.</p>
        ) : (
          <p className="flex flex-wrap items-center gap-x-3 gap-y-1">
            {badge && <BadgePrix badge={badge} />}
            <span>
              Écart : <strong className="font-titre text-xl">{formatEcart(ecart)}</strong>
            </span>
          </p>
        )}
        {badge && ecart !== null && <p>{phraseBadge(badge, ecart, e.seuilBadgePct ?? 0)}</p>}
        {badge === "BONNE_AFFAIRE" && (
          <p className="text-gris">
            Un prix très bas peut aussi cacher un défaut&nbsp;: le modèle ne connaît pas l’état de la voiture. Faites-la
            contrôler avant d’acheter.
          </p>
        )}
        {ecart !== null && e?.confiance === "faible" && (
          <p>
            <strong>Estimation indicative</strong> : {libelleConfiance(e.raisonConfiance, regles)}. Le modèle se trompe plus
            souvent dans ce cas, donc aucun verdict n’est donné.
          </p>
        )}
      </div>
    </section>
  );
}
