"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { Champ, ChampListe } from "@/components/Champ";
import { BOITES, CARBURANTS } from "@/lib/format";
import { GOUVERNORATS } from "@/lib/gouvernorats";
import type { Filtres } from "@/lib/recherche";

const enOptions = (valeurs: string[]) => valeurs.map((v): [string, string] => [v, v]);

// Les filtres sont envoyés dans l'URL ; c'est la base qui les applique.
export function FiltresAnnonces({ filtres: f, marques }: { filtres: Filtres; marques: Record<string, string[]> }) {
  const router = useRouter();
  const [marque, setMarque] = useState(f.marque ?? "");
  const [ouvert, setOuvert] = useState(false); // sur mobile, les filtres sont repliés
  const [enCours, demarrer] = useTransition();

  function appliquer(evenement: React.SubmitEvent<HTMLFormElement>) {
    evenement.preventDefault();
    const url = new URLSearchParams();
    // Champs vides et tri par défaut retirés : l'adresse reste courte. La page revient à 1.
    for (const [nom, valeur] of new FormData(evenement.currentTarget)) {
      if (valeur && valeur !== "recentes") url.set(nom, String(valeur));
    }
    demarrer(() => router.push(url.size ? `/?${url}` : "/"));
  }

  return (
    <form action="/" onSubmit={appliquer} aria-label="Filtrer les annonces">
      <button type="button" onClick={() => setOuvert(!ouvert)} aria-expanded={ouvert} aria-controls="filtres"
        className="bouton-contour w-full lg:hidden">
        {ouvert ? "Masquer les filtres" : "Afficher les filtres"}
      </button>
      <div id="filtres" className={`${ouvert ? "" : "hidden"} panneau mt-3 space-y-4 p-4 lg:mt-0 lg:block`}>
        {/* Choisis hors de ce formulaire, mais gardés quand on l'envoie */}
        <input type="hidden" name="tri" value={f.tri} />
        {f.badge && <input type="hidden" name="badge" value={f.badge} />}
        <Champ name="q" etiquette="Recherche" type="search" maxLength={100} defaultValue={f.q}
          aide="Mots du titre, de la description, de la marque ou du modèle" />
        <ChampListe name="gouvernorat" etiquette="Gouvernorat" vide="Tous"
          options={enOptions([...GOUVERNORATS])} defaultValue={f.gouvernorat} />
        <ChampListe name="marque" etiquette="Marque" vide="Toutes" options={enOptions(Object.keys(marques))}
          value={marque} onChange={(e) => setMarque(e.target.value)} />
        <ChampListe key={marque} name="modele" etiquette="Modèle" vide={marque ? "Tous" : "Choisissez une marque"}
          disabled={!marque} options={enOptions(marques[marque] ?? [])}
          defaultValue={marque === f.marque ? f.modele : ""} />
        <div className="grid grid-cols-2 gap-3">
          <Champ name="prixMin" etiquette="Prix min (TND)" type="number" min={0} defaultValue={f.prixMin} />
          <Champ name="prixMax" etiquette="Prix max (TND)" type="number" min={0} defaultValue={f.prixMax} />
          <Champ name="anneeMin" etiquette="Année min" type="number" min={0} defaultValue={f.anneeMin} />
          <Champ name="anneeMax" etiquette="Année max" type="number" min={0} defaultValue={f.anneeMax} />
        </div>
        <Champ name="kmMax" etiquette="Kilométrage max (km)" type="number" min={0} defaultValue={f.kmMax} />
        <ChampListe name="carburant" etiquette="Carburant" vide="Tous" options={Object.entries(CARBURANTS)}
          defaultValue={f.carburant} />
        <ChampListe name="boite" etiquette="Boîte de vitesses" vide="Toutes" options={Object.entries(BOITES)}
          defaultValue={f.boite} />
        <button type="submit" disabled={enCours} className="bouton w-full">
          {enCours ? "Recherche…" : "Appliquer les filtres"}
        </button>
      </div>
    </form>
  );
}
