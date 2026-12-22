"use client";

import Image from "next/image";
import { useState } from "react";

type PhotoFiche = { id: number; credit: string | null; source: string | null };

export function Galerie({ photos, titre }: { photos: PhotoFiche[]; titre: string }) {
  const [choix, setChoix] = useState(0);
  const ids = photos.map((p) => p.id);
  const { credit, source } = photos[choix];
  return (
    <section aria-label="Photos" className="min-w-0">
      <div className="relative aspect-4/3 overflow-hidden rounded-lg bg-encre">
        <Image key={ids[choix]} src={`/photos/${ids[choix]}`} alt={`${titre}, photo ${choix + 1} sur ${ids.length}`}
          fill preload={choix === 0} sizes="(min-width: 1024px) 720px, 100vw" className="object-contain" />
      </div>
      {credit && (
        <p className="mt-2 text-sm text-gris">
          Photo d’illustration, redimensionnée :{" "}
          {source ? (
            <a href={source} target="_blank" rel="noopener noreferrer" className="underline underline-offset-2 hover:text-encre">
              {credit}
            </a>
          ) : credit}
        </p>
      )}
      {ids.length > 1 && (
        <ul className="mt-2 grid grid-cols-6 gap-2">
          {ids.map((id, i) => (
            <li key={id}>
              <button type="button" onClick={() => setChoix(i)} aria-label={`Voir la photo ${i + 1}`}
                aria-current={i === choix ? "true" : undefined}
                className={`relative block aspect-4/3 w-full overflow-hidden rounded-md border-2 ${
                  i === choix ? "border-bleu" : "border-transparent hover:border-contour"
                }`}>
                <Image src={`/photos/${id}`} alt="" fill sizes="120px" className="object-cover" />
              </button>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
