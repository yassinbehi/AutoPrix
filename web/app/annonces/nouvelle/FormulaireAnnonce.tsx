"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import { Champ, ChampListe, ChampTexteLong } from "@/components/Champ";
import type { EstimationApi } from "@/lib/api";
import type { Listes } from "@/lib/estimation";
import { libelleBoite, libelleCarburant } from "@/lib/format";
import { GOUVERNORATS } from "@/lib/gouvernorats";
import { estimerPrix, publierAnnonce, type Erreurs } from "./actions";
import { BlocEstimation } from "./BlocEstimation";
import { ChoixPhotos } from "./ChoixPhotos";

const enOptions = (valeurs: string[], texte = (v: string) => v) =>
  valeurs.map((v): [string, string] => [v, texte(v)]);

export function FormulaireAnnonce({ listes }: { listes: Listes }) {
  const formulaire = useRef<HTMLFormElement>(null);
  const [marque, setMarque] = useState("");
  const [prix, setPrix] = useState("");
  const [estimation, setEstimation] = useState<EstimationApi | null>(null);
  const [erreurs, setErreurs] = useState<Erreurs>({});
  const [message, setMessage] = useState("");
  const [photos, setPhotos] = useState<File[]>([]);
  const [messageEstimation, setMessageEstimation] = useState("");
  const [estimationEnCours, demarrerEstimation] = useTransition();
  const [publicationEnCours, demarrerPublication] = useTransition();
  const occupe = estimationEnCours || publicationEnCours;

  // Après un refus, le curseur va au premier champ à corriger (les champs sont bloqués pendant l'envoi)
  useEffect(() => {
    if (!occupe && Object.keys(erreurs).length > 0) {
      formulaire.current?.querySelector<HTMLElement>("[aria-invalid]:not(:disabled)")?.focus();
    }
  }, [erreurs, occupe]);

  const { bounds } = listes;
  const sansListes = Object.keys(listes.brands).length === 0;
  const lireSaisie = () => Object.fromEntries(new FormData(formulaire.current!));
  const erreur = (champ: string) => erreurs[champ]?.[0];

  function estimer() {
    const saisie = lireSaisie();
    setMessage("");
    setMessageEstimation("");
    demarrerEstimation(async () => {
      const reponse = await estimerPrix(saisie);
      setErreurs(reponse.erreurs ?? {});
      setEstimation(reponse.estimation ?? null);
      if (reponse.erreurs) setMessageEstimation("Complétez les caractéristiques de la voiture pour l’estimer.");
      if (reponse.message) setMessageEstimation(reponse.message);
      if (reponse.panne) {
        setMessageEstimation("Le service d’estimation ne répond pas. Vous pouvez quand même publier votre annonce.");
      }
    });
  }

  function publier(evenement: React.SubmitEvent<HTMLFormElement>) {
    evenement.preventDefault();
    const saisie = new FormData(formulaire.current!);
    for (const photo of photos) saisie.append("photos", photo);
    setMessage("");
    setMessageEstimation("");
    demarrerPublication(async () => {
      // En cas de succès, l'action redirige vers l'annonce : la suite ne sert qu'aux erreurs
      const reponse = await publierAnnonce(saisie);
      setErreurs(reponse?.erreurs ?? {});
      setMessage(reponse?.erreurs ? "Certains champs sont à corriger." : (reponse?.message ?? ""));
    });
  }

  return (
    <form ref={formulaire} method="post" onSubmit={publier} noValidate className="mt-6">
      <fieldset disabled={occupe} className="grid min-w-0 items-start gap-6 lg:grid-cols-[1fr_23rem]">
        {/* Si la voiture change, l'estimation affichée n'est plus valable : on l'efface */}
        <fieldset onChange={() => setEstimation(null)} className="panneau grid min-w-0 gap-4 p-5 sm:grid-cols-2 sm:p-6">
          <legend className="float-left w-full font-titre text-2xl font-semibold sm:col-span-2">La voiture</legend>
          {sansListes ? (
            <>
              <Champ name="marque" etiquette="Marque" erreur={erreur("marque")} />
              <Champ name="modele" etiquette="Modèle" erreur={erreur("modele")} />
            </>
          ) : (
            <>
              <ChampListe name="marque" etiquette="Marque" vide="Choisir une marque"
                options={enOptions(Object.keys(listes.brands))} erreur={erreur("marque")}
                value={marque} onChange={(e) => setMarque(e.target.value)} />
              {/* key : changer de marque remet le choix du modèle à zéro */}
              <ChampListe key={marque} name="modele" etiquette="Modèle"
                vide={marque ? "Choisir un modèle" : "Choisissez d’abord la marque"} disabled={!marque}
                options={enOptions(listes.brands[marque] ?? [])} erreur={erreur("modele")} />
            </>
          )}
          <Champ name="annee" etiquette="Année" type="number" inputMode="numeric"
            min={bounds.year.min} max={bounds.year.max} erreur={erreur("annee")} />
          <Champ name="kilometrage" etiquette="Kilométrage (km)" type="number" inputMode="numeric"
            min={bounds.mileage_km.min} max={bounds.mileage_km.max} erreur={erreur("kilometrage")} />
          <ChampListe name="carburant" etiquette="Carburant" vide="Choisir un carburant"
            options={enOptions([...listes.fuels, ...listes.unsupported_fuels], libelleCarburant)}
            erreur={erreur("carburant")} />
          <ChampListe name="boite" etiquette="Boîte de vitesses" vide="Choisir une boîte"
            options={enOptions(listes.transmissions, libelleBoite)} erreur={erreur("boite")} />
          <Champ name="puissanceFiscale" etiquette="Puissance fiscale (CV)" type="number" inputMode="numeric"
            aide="Indiquée sur la carte grise" min={bounds.fiscal_power.min} max={bounds.fiscal_power.max}
            erreur={erreur("puissanceFiscale")} />
        </fieldset>

        {/* Sur grand écran, l'estimation reste visible à droite pendant la saisie du prix */}
        <section aria-labelledby="titre-estimation"
          className="panneau p-5 sm:p-6 lg:sticky lg:top-6 lg:col-start-2 lg:row-span-4 lg:row-start-1">
          <h2 id="titre-estimation" className="font-titre text-2xl font-semibold">Estimation</h2>
          <div aria-live="polite" className="my-4">
            {estimation ? (
              <BlocEstimation estimation={estimation} prixVendeur={/^\d+$/.test(prix) ? Number(prix) : 0}
                regles={listes.regles} />
            ) : messageEstimation ? (
              <p className="font-medium text-erreur">{messageEstimation}</p>
            ) : (
              <p className="text-gris">
                Remplissez les caractéristiques de la voiture pour connaître son prix estimé.
              </p>
            )}
          </div>
          <button type="button" onClick={estimer} className="bouton-contour w-full">
            {estimationEnCours ? "Estimation…" : "Estimer le prix"}
          </button>
        </section>

        <ChoixPhotos photos={photos} onChange={setPhotos} erreur={erreur("photos")} />

        <fieldset className="panneau grid min-w-0 gap-4 p-5 sm:p-6">
          <legend className="float-left w-full font-titre text-2xl font-semibold">Votre annonce</legend>
          <Champ name="titre" etiquette="Titre" maxLength={100} erreur={erreur("titre")} />
          <ChampTexteLong name="description" etiquette="Description" rows={5} maxLength={2000}
            aide="État, entretien, options…" erreur={erreur("description")} />
          <Champ name="prixVendeur" etiquette="Votre prix (TND)" type="number" inputMode="numeric" min={500}
            value={prix} onChange={(e) => setPrix(e.target.value)} erreur={erreur("prixVendeur")} />
          <ChampListe name="gouvernorat" etiquette="Gouvernorat" vide="Choisir un gouvernorat"
            options={enOptions([...GOUVERNORATS])} aide="Où la voiture peut être vue" erreur={erreur("gouvernorat")} />
          <Champ name="telephone" etiquette="Votre téléphone" type="tel" autoComplete="tel" maxLength={25}
            aide="Visible sur l’annonce, par tous les visiteurs qui cliquent sur « Afficher le numéro »"
            erreur={erreur("telephone")} />
        </fieldset>

        <div>
          <p role="alert" className="mb-3 font-medium text-erreur empty:hidden">
            {message}
          </p>
          <button type="submit" className="bouton w-full sm:w-auto">
            {publicationEnCours ? "Publication…" : "Publier l’annonce"}
          </button>
        </div>
      </fieldset>
    </form>
  );
}
