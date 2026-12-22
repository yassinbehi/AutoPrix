// Champs de formulaire : étiquette, saisie, aide et erreur reliées pour les lecteurs d'écran.
import type { ComponentProps, ReactNode } from "react";

type Commun = { name: string; etiquette: string; aide?: string; erreur?: string };

const STYLE =
  "mt-1 min-h-11 w-full rounded-md border border-contour bg-white px-3 py-2 hover:border-encre disabled:border-trait disabled:bg-fond disabled:text-gris aria-invalid:border-2 aria-invalid:border-erreur";

function attributs({ name, aide, erreur }: Commun) {
  return {
    id: name,
    name,
    className: STYLE,
    "aria-invalid": erreur ? true : undefined,
    "aria-describedby": erreur ? `${name}-erreur` : aide ? `${name}-aide` : undefined,
  };
}

function Cadre({ name, etiquette, aide, erreur, children }: Commun & { children: ReactNode }) {
  return (
    <div>
      <label htmlFor={name} className="block font-medium">
        {etiquette}
      </label>
      {children}
      {erreur ? (
        <p id={`${name}-erreur`} className="mt-1 text-sm font-medium text-erreur">
          {erreur}
        </p>
      ) : (
        aide && (
          <p id={`${name}-aide`} className="mt-1 text-sm text-gris">
            {aide}
          </p>
        )
      )}
    </div>
  );
}

export function Champ({ name, etiquette, aide, erreur, ...saisie }: ComponentProps<"input"> & Commun) {
  const commun = { name, etiquette, aide, erreur };
  return (
    <Cadre {...commun}>
      <input {...attributs(commun)} {...saisie} />
    </Cadre>
  );
}

export function ChampTexteLong({ name, etiquette, aide, erreur, ...saisie }: ComponentProps<"textarea"> & Commun) {
  const commun = { name, etiquette, aide, erreur };
  return (
    <Cadre {...commun}>
      <textarea {...attributs(commun)} {...saisie} />
    </Cadre>
  );
}

// options : [valeur envoyée, texte affiché]
type PropsListe = ComponentProps<"select"> & Commun & { options: [string, string][]; vide?: string };

export function ChampListe({ name, etiquette, aide, erreur, options, vide, ...saisie }: PropsListe) {
  const commun = { name, etiquette, aide, erreur };
  return (
    <Cadre {...commun}>
      <select {...attributs(commun)} {...saisie}>
        {vide !== undefined && <option value="">{vide}</option>}
        {options.map(([valeur, texte]) => (
          <option key={valeur} value={valeur}>
            {texte}
          </option>
        ))}
      </select>
    </Cadre>
  );
}
