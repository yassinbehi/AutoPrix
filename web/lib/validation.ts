// Règles de validation, appliquées côté serveur.
import { z } from "zod";
import type { Listes } from "@/lib/estimation";
import { milliers } from "@/lib/format";
import { GOUVERNORATS } from "@/lib/gouvernorats";

const email = z
  .string("L’e-mail est obligatoire.")
  .trim()
  .toLowerCase() // une seule écriture par adresse
  .max(254, "L’e-mail est trop long.")
  .pipe(z.email("L’adresse e-mail n’est pas valide."));

export const schemaMotDePasse = z
  .string("Le mot de passe est obligatoire.")
  .min(8, "Le mot de passe doit contenir au moins 8 caractères.")
  // bcrypt ignore tout ce qui dépasse 72 octets : on refuse au lieu de tronquer en silence
  .refine((m) => new TextEncoder().encode(m).length <= 72, "Le mot de passe est trop long.");

export const schemaInscription = z.object({
  nom: z
    .string("Le nom est obligatoire.")
    .trim()
    .min(2, "Le nom doit contenir au moins 2 caractères.")
    .max(50, "Le nom doit contenir au plus 50 caractères."),
  email,
  motDePasse: schemaMotDePasse,
});

export const schemaEmail = z.object({ email });

export const schemaReinitialisation = z
  .object({ motDePasse: schemaMotDePasse, confirmation: z.string("Confirmez le mot de passe.") })
  .refine((v) => v.motDePasse === v.confirmation, {
    path: ["confirmation"],
    message: "Les deux mots de passe sont différents.",
  });

export const schemaConnexion = z.object({
  email,
  motDePasse: z.string().min(1).max(200),
});

// --- Annonces : les listes et les bornes viennent de /metadata ---

const choix = (valeurs: string[], message: string) =>
  z.string(message).refine((v) => valeurs.includes(v), message);

// Un champ vide ou « 12,5 » est refusé (Number("") donnerait 0)
const entier = (nom: string, min: number, max: number) => {
  const borne = (n: number) => (n < 10_000 ? String(n) : milliers(n)); // une année s'écrit sans espace
  const message = `${nom} : entrez un nombre entier entre ${borne(min)} et ${borne(max)}.`;
  return z
    .string(message)
    .trim()
    .regex(/^\d{1,9}$/, message)
    .transform(Number)
    .pipe(z.number().min(min, message).max(max, message));
};

const texte = (nom: string, min: number, max: number) =>
  z
    .string(`${nom} : champ obligatoire.`)
    .trim()
    .min(min, min === 1 ? `${nom} : champ obligatoire.` : `${nom} : ${min} caractères minimum.`)
    .max(max, `${nom} : ${max} caractères maximum.`);

function champsVehicule(m: Listes) {
  return {
    marque: texte("Marque", 1, 50),
    modele: texte("Modèle", 1, 50),
    annee: entier("Année", m.bounds.year.min, m.bounds.year.max),
    kilometrage: entier("Kilométrage", m.bounds.mileage_km.min, m.bounds.mileage_km.max),
    carburant: choix([...m.fuels, ...m.unsupported_fuels], "Choisissez un carburant."),
    boite: choix(m.transmissions, "Choisissez une boîte."),
    puissanceFiscale: entier("Puissance fiscale", m.bounds.fiscal_power.min, m.bounds.fiscal_power.max),
  };
}

// Le modèle doit appartenir à la marque. Sans liste (API en panne), la saisie est libre.
const marqueEtModele = (m: Listes) => (v: { marque: string; modele: string }, ctx: z.RefinementCtx) => {
  if (Object.keys(m.brands).length === 0) return;
  if (!Object.hasOwn(m.brands, v.marque)) {
    ctx.addIssue({ code: "custom", path: ["marque"], message: "Choisissez une marque de la liste." });
  } else if (!m.brands[v.marque].includes(v.modele)) {
    ctx.addIssue({ code: "custom", path: ["modele"], message: "Choisissez un modèle de cette marque." });
  }
};

export const schemaVehicule = (m: Listes) => z.object(champsVehicule(m)).superRefine(marqueEtModele(m));

// Accepte « 20 123 456 », « +216 20.123.456 »... et garde les 8 chiffres
export const schemaTelephone = z
  .string("Le téléphone est obligatoire.")
  .transform((t) => t.replace(/[\s.\-()]/g, "").replace(/^(\+|00)216/, ""))
  .pipe(z.string().regex(/^[234579]\d{7}$/, "Entrez un numéro tunisien de 8 chiffres."));

const gouvernorat = choix([...GOUVERNORATS], "Choisissez un gouvernorat.");

// Ce que le vendeur peut changer après la publication. La voiture, elle, reste la même : l'estimation reste valable.
const CHAMPS_VENTE = {
  titre: texte("Titre", 5, 100),
  description: texte("Description", 10, 2000),
  prixVendeur: entier("Prix", 500, 5_000_000),
};
export const schemaModification = z.object({ ...CHAMPS_VENTE, gouvernorat, telephone: schemaTelephone });
// Une annonce de démonstration n'a ni numéro ni lieu connu : un lieu peut être ajouté, pas un numéro
export const schemaModificationDemo = z.object({
  ...CHAMPS_VENTE,
  gouvernorat: z.literal("").transform(() => null).or(gouvernorat),
});

export const schemaAnnonce = (m: Listes) =>
  z
    .object({
      ...champsVehicule(m),
      ...CHAMPS_VENTE,
      gouvernorat,
      telephone: schemaTelephone,
    })
    .superRefine(marqueEtModele(m));
