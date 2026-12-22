"use client";

import Link from "next/link";
import { useActionState } from "react";
import { Champ, ChampListe, ChampTexteLong } from "@/components/Champ";
import { formatTND } from "@/lib/format";
import { GOUVERNORATS } from "@/lib/gouvernorats";
import { modifierAnnonce } from "./actions";

type Annonce = {
  id: number;
  titre: string;
  description: string;
  prixVendeur: number;
  telephone: string | null;
  gouvernorat: string | null;
  estDemo: boolean;
  estimation: { prixEstime: number | null } | null;
};

export function FormulaireModification({ annonce: a }: { annonce: Annonce }) {
  const [etat, action, enCours] = useActionState(modifierAnnonce.bind(null, a.id), {
    erreurs: {},
    saisie: {
      titre: a.titre, description: a.description, prixVendeur: String(a.prixVendeur),
      gouvernorat: a.gouvernorat ?? "", telephone: a.telephone ?? "",
    },
  });
  const { erreurs, saisie } = etat;
  const estime = a.estimation?.prixEstime;
  return (
    <form action={action} noValidate className="panneau mt-6 space-y-4 p-5 sm:p-6">
      <Champ name="titre" etiquette="Titre" maxLength={100} defaultValue={saisie.titre} erreur={erreurs.titre?.[0]} />
      <ChampTexteLong name="description" etiquette="Description" rows={6} maxLength={2000}
        defaultValue={saisie.description} erreur={erreurs.description?.[0]} />
      <Champ name="prixVendeur" etiquette="Votre prix (TND)" type="number" inputMode="numeric" min={500}
        aide={estime ? `Prix estimé : ${formatTND(estime)}` : undefined}
        defaultValue={saisie.prixVendeur} erreur={erreurs.prixVendeur?.[0]} />
      <ChampListe name="gouvernorat" etiquette="Gouvernorat" vide={a.estDemo ? "Non précisé" : "Choisir un gouvernorat"}
        options={GOUVERNORATS.map((g): [string, string] => [g, g])} defaultValue={saisie.gouvernorat}
        erreur={erreurs.gouvernorat?.[0]} />
      {!a.estDemo && (
        <Champ name="telephone" etiquette="Votre téléphone" type="tel" autoComplete="tel" maxLength={25}
          defaultValue={saisie.telephone} erreur={erreurs.telephone?.[0]} />
      )}
      <p role="alert" className="font-medium text-erreur empty:hidden">{etat.message}</p>
      <div className="flex flex-wrap gap-3">
        <button type="submit" disabled={enCours} className="bouton">
          {enCours ? "Enregistrement…" : "Enregistrer"}
        </button>
        <Link href="/mes-voitures" className="bouton-contour">Annuler</Link>
      </div>
    </form>
  );
}
