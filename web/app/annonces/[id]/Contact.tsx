"use client";

import Link from "next/link";
import { useState, useTransition } from "react";
import { formatTelephone } from "@/lib/format";
import { REVELATIONS_PAR_HEURE } from "@/lib/limites";
import { lireTelephone } from "./actions";

const MESSAGES = {
  connexion: "Votre session a expiré. Reconnectez-vous pour voir le numéro.",
  limite: `Vous avez affiché ${REVELATIONS_PAR_HEURE} numéros dans l’heure. Réessayez un peu plus tard.`,
  introuvable: "Cette annonce n’est plus en ligne.",
  panne: "Le numéro n’a pas pu être chargé. Réessayez.",
};

type Props = { annonceId: number; vendeur: string; connecte: boolean };

export function Contact({ annonceId, vendeur, connecte }: Props) {
  const [telephone, setTelephone] = useState<string | null>(null);
  const [echec, setEchec] = useState<keyof typeof MESSAGES | null>(null);
  const [enCours, demarrer] = useTransition();

  function afficher() {
    setEchec(null);
    demarrer(async () => {
      const reponse = await lireTelephone(annonceId).catch(() => ({ erreur: "panne" as const }));
      if ("telephone" in reponse) setTelephone(reponse.telephone);
      else setEchec(reponse.erreur);
    });
  }

  return (
    <section aria-labelledby="titre-contact" className="panneau p-5 sm:p-6">
      <h2 id="titre-contact" className="font-titre text-2xl font-semibold wrap-anywhere">Contacter {vendeur}</h2>
      <div aria-live="polite" className="mt-4 space-y-2">
        {!connecte ? (
          <>
            <Link href={`/connexion?retour=/annonces/${annonceId}`} className="bouton w-full">
              Se connecter pour voir le numéro
            </Link>
            <p className="text-sm text-gris">Le numéro des vendeurs n’est montré qu’aux membres connectés.</p>
          </>
        ) : telephone ? (
          <>
            <a href={`tel:+216${telephone}`} className="bouton w-full">
              Appeler le {formatTelephone(telephone)}
            </a>
            {/* WhatsApp : seulement pour les mobiles, pas pour les fixes (3 et 7) */}
            {/^[2459]/.test(telephone) && (
              <a href={`https://wa.me/216${telephone}`} target="_blank" rel="noopener noreferrer" className="bouton-contour w-full">
                Écrire sur WhatsApp
              </a>
            )}
            <p className="pt-1 text-sm text-gris">Ne versez jamais d’avance avant d’avoir vu la voiture et ses papiers.</p>
          </>
        ) : (
          <button type="button" onClick={afficher} disabled={enCours} className="bouton w-full">
            {enCours ? "Chargement…" : "Afficher le numéro"}
          </button>
        )}
        {echec && <p className="font-medium text-erreur">{MESSAGES[echec]}</p>}
      </div>
    </section>
  );
}
