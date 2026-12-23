"use client";

import { useEffect, useMemo, useState } from "react";
import { PHOTOS_MAX } from "@/lib/limites";

const COTE_MAX = 1280; // même taille que celle enregistrée par le serveur (lib/photos.ts)
// Vercel refuse un envoi de plus de 4,5 Mo : toutes les photos ensemble restent sous 4 Mo
const POIDS_MAX = Math.floor(4_000_000 / PHOTOS_MAX);
const QUALITES = [0.82, 0.7, 0.55, 0.4, 0.25];

// Réduit la photo avant l'envoi : quelques centaines de Ko au lieu de plusieurs Mo.
async function reduire(fichier: File): Promise<File> {
  const image = await createImageBitmap(fichier);
  const echelle = Math.min(1, COTE_MAX / Math.max(image.width, image.height));
  const toile = document.createElement("canvas");
  toile.width = Math.round(image.width * echelle);
  toile.height = Math.round(image.height * echelle);
  const dessin = toile.getContext("2d")!;
  dessin.fillStyle = "#fff"; // fond des images transparentes, sinon noir en JPEG
  dessin.fillRect(0, 0, toile.width, toile.height);
  dessin.drawImage(image, 0, 0, toile.width, toile.height);
  image.close();
  for (const qualite of QUALITES) {
    const blob = await new Promise<Blob | null>((ok) => toile.toBlob(ok, "image/jpeg", qualite));
    if (blob && blob.size <= POIDS_MAX) return new File([blob], "photo.jpg", { type: "image/jpeg" });
  }
  throw new Error("Réduction impossible");
}

type Props = { photos: File[]; onChange: (photos: File[]) => void; erreur?: string };

export function ChoixPhotos({ photos, onChange, erreur }: Props) {
  const [message, setMessage] = useState("");
  const [enCours, setEnCours] = useState(false);
  const apercus = useMemo(() => photos.map((p) => URL.createObjectURL(p)), [photos]);
  useEffect(() => () => apercus.forEach((a) => URL.revokeObjectURL(a)), [apercus]);

  async function ajouter(evenement: React.ChangeEvent<HTMLInputElement>) {
    const champ = evenement.currentTarget;
    const choisis = [...(champ.files ?? [])];
    const place = PHOTOS_MAX - photos.length;
    setEnCours(true);
    const resultats = await Promise.allSettled(choisis.slice(0, place).map(reduire));
    champ.value = ""; // permet de choisir à nouveau le même fichier
    onChange([...photos, ...resultats.flatMap((r) => (r.status === "fulfilled" ? [r.value] : []))]);
    const illisibles = resultats.filter((r) => r.status === "rejected").length;
    setMessage(
      [
        illisibles > 0 && `${illisibles} fichier${illisibles > 1 ? "s" : ""} illisible${illisibles > 1 ? "s" : ""} : choisissez des photos JPEG, PNG ou WebP.`,
        choisis.length > place && `${PHOTOS_MAX} photos au maximum : les suivantes n’ont pas été ajoutées.`,
      ].filter(Boolean).join(" "),
    );
    setEnCours(false);
  }

  const probleme = message || erreur;
  return (
    <fieldset className="panneau grid min-w-0 gap-4 p-5 sm:p-6">
      <legend className="float-left w-full font-titre text-2xl font-semibold">Photos</legend>
      <p id="photos-aide" className="text-gris">
        De 1 à {PHOTOS_MAX} photos. La première est affichée dans la liste des annonces. Pensez à masquer la
        plaque d’immatriculation.
      </p>
      {photos.length > 0 && (
        <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          {apercus.map((apercu, i) => (
            <li key={apercu}>
              {/* eslint-disable-next-line @next/next/no-img-element -- aperçu local, pas encore envoyé */}
              <img src={apercu} alt={`Photo ${i + 1}`} className="aspect-4/3 w-full rounded-md bg-trait object-cover" />
              <div className="flex flex-wrap justify-between gap-x-2 text-sm">
                {i === 0 ? (
                  <span className="flex min-h-9 items-center font-semibold">Principale</span>
                ) : (
                  <button type="button" className="lien min-h-9"
                    onClick={() => onChange([photos[i], ...photos.filter((_, j) => j !== i)])}>
                    Mettre en premier<span className="sr-only"> la photo {i + 1}</span>
                  </button>
                )}
                <button type="button" className="lien min-h-9" onClick={() => onChange(photos.filter((_, j) => j !== i))}>
                  Retirer<span className="sr-only"> la photo {i + 1}</span>
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}
      {photos.length < PHOTOS_MAX && (
        // Le champ est transparent, posé sur tout le cadre : on peut cliquer ou déposer des fichiers
        <div className="relative grid min-h-24 place-items-center rounded-md border-2 border-dashed border-contour p-4 text-center font-semibold hover:border-bleu hover:bg-bleu-pale has-focus-visible:outline-3 has-focus-visible:outline-offset-2 has-focus-visible:outline-bleu">
          <label htmlFor="photos">{enCours ? "Préparation…" : "Choisir des photos"}</label>
          <input id="photos" type="file" multiple accept="image/jpeg,image/png,image/webp" onChange={ajouter}
            disabled={enCours} aria-describedby={probleme ? "photos-erreur" : "photos-aide"}
            aria-invalid={erreur ? true : undefined} className="absolute inset-0 cursor-pointer opacity-0" />
        </div>
      )}
      <p id="photos-erreur" role="status" className="text-sm font-medium text-erreur empty:hidden">{probleme}</p>
    </fieldset>
  );
}
