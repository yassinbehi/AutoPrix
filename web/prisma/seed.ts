// Remplit la base avec 7 comptes et des annonces de démonstration, toutes avec photo : npx prisma db seed
// Les annonces sont vraies (export du projet ia/) et estimées par la vraie API.
// Relancer ce script remplace les annonces de démo, sans toucher aux autres, et change les mots de passe des
// vendeurs fictifs. Les mots de passe sont écrits dans COMPTES.md (ignoré par Git).
import "dotenv/config";
import { randomBytes } from "node:crypto";
import { readFileSync, writeFileSync } from "node:fs";
import { hash } from "bcryptjs";
import { lireSante } from "@/lib/api";
import { calculerBadge } from "@/lib/badge";
import { estimationAEnregistrer, type VehiculeSaisi } from "@/lib/estimation";
import { formatKm, libelleBoite, libelleCarburant } from "@/lib/format";
import { ANNONCES_ACTIVES_MAX, dateExpirationNouvelle } from "@/lib/limites";
import { prisma } from "@/lib/prisma";
import { schemaInscription } from "@/lib/validation";

// Photos libres de droits : « marque|modèle|année » -> fichiers de prisma/photos-demo/, avec auteur et page d'origine
type PhotoDemo = { fichier: string; credit: string; source: string };
const PHOTOS: Record<string, PhotoDemo[]> = JSON.parse(
  readFileSync(new URL("./photos-demo/photos.json", import.meta.url), "utf8"),
);
const photosDe = (v: VehiculeSaisi) => PHOTOS[`${v.marque}|${v.modele}|${v.annee}`] ?? [];

type Candidate = VehiculeSaisi & { prixVendeur: number };
type Estimation = Awaited<ReturnType<typeof estimationAEnregistrer>>;

// Nombre maximum d'annonces par cas. Le mélange est choisi pour tout montrer : il n'est pas représentatif.
const QUOTAS: Record<string, number> = {
  BONNE_AFFAIRE: 12,
  PRIX_CORRECT: 28,
  SUREVALUE: 12,
  rare_model: 2, // confiance faible
  low_price: 2,
  high_price: 1,
  old_car: 1,
  out_of_range_price: 1, // estimation indisponible
  unknown_model: 1,
};
// Vendeurs fictifs, en plus du compte démo. Chacun reçoit un mot de passe aléatoire différent.
// Le domaine .example est réservé aux exemples : ces adresses n'appartiennent à personne.
// 7 comptes : chacun reste sous la limite de 10 annonces en ligne.
const VENDEURS = [
  { nom: "Amine Trabelsi", email: "amine@autoprix.example" },
  { nom: "Sarra Ben Ali", email: "sarra@autoprix.example" },
  { nom: "Youssef Gharbi", email: "youssef@autoprix.example" },
  { nom: "Ines Jaziri", email: "ines@autoprix.example" },
  { nom: "Karim Mansour", email: "karim@autoprix.example" },
  { nom: "Leila Haddad", email: "leila@autoprix.example" },
];
const motDePasseAleatoire = () => randomBytes(12).toString("base64url");
const MAX_PAR_MODELE = 2; // pour varier les voitures

function casDe(prixVendeur: number, e: Estimation): string {
  const complete = { prixEstime: null, confiance: null, seuilBadgePct: null, raisonConfiance: null, ...e };
  return calculerBadge({ prixVendeur, ...complete }) ?? e.raison ?? complete.raisonConfiance ?? "";
}

async function choisir() {
  const candidates: Candidate[] = JSON.parse(
    readFileSync(new URL("./annonces-demo.json", import.meta.url), "utf8"),
  );
  const reste = { ...QUOTAS };
  const parModele = new Map<string, number>();
  const choisies: { place: number; prixVendeur: number; vehicule: VehiculeSaisi; estimation: Estimation }[] = [];
  for (const { prixVendeur, ...vehicule } of candidates) {
    if (photosDe(vehicule).length === 0) continue; // jamais d'annonce sans photo
    const nom = `${vehicule.marque} ${vehicule.modele}`;
    if ((parModele.get(nom) ?? 0) >= MAX_PAR_MODELE) continue;
    const estimation = await estimationAEnregistrer(vehicule);
    if (estimation.raison === "api_unavailable") throw new Error("L'API d'estimation ne répond plus.");
    const cas = casDe(prixVendeur, estimation);
    if (!reste[cas]) continue;
    // Place entre 0 et 1 : chaque cas est réparti régulièrement, sinon les plus rares seraient tous en page 1
    const place = (reste[cas] - 0.5) / QUOTAS[cas];
    reste[cas]--;
    parModele.set(nom, (parModele.get(nom) ?? 0) + 1);
    choisies.push({ place, prixVendeur, vehicule, estimation });
    if (Object.values(reste).every((n) => n === 0)) break;
  }
  if (choisies.length === 0) throw new Error("Aucune annonce de démonstration n'a de photo.");
  return choisies.sort((a, b) => a.place - b.place);
}

function decrire(v: VehiculeSaisi): string {
  return (
    `${v.marque} ${v.modele} de ${v.annee}, ${libelleCarburant(v.carburant).toLowerCase()}, boîte ` +
    `${libelleBoite(v.boite).toLowerCase()}, ${v.puissanceFiscale} CV fiscaux, ${formatKm(v.kilometrage)} au compteur.\n\n` +
    "Annonce de démonstration : le prix et les caractéristiques viennent d’une vraie annonce tunisienne, la photo est " +
    "une illustration du même modèle. Cette voiture n’est pas à vendre ici."
  );
}

async function remplir() {
  const compte = schemaInscription.safeParse({
    nom: "Compte démo",
    email: process.env.DEMO_EMAIL,
    motDePasse: process.env.DEMO_MOT_DE_PASSE,
  });
  if (!compte.success) throw new Error("DEMO_EMAIL ou DEMO_MOT_DE_PASSE (8 caractères minimum) manque dans .env");
  const { nom, email, motDePasse } = compte.data;

  await lireSante().catch(() => {
    throw new Error("L'API d'estimation est injoignable : lancez-la, puis recommencez.");
  });
  const choisies = await choisir();
  const parCompte = Math.ceil(choisies.length / (VENDEURS.length + 1));
  if (parCompte > ANNONCES_ACTIVES_MAX) throw new Error(`Trop d'annonces : ${parCompte} par compte`);
  // Le compte démo garde DEMO_MOT_DE_PASSE ; les vendeurs fictifs ont chacun le leur
  const avecMotDePasse = [{ nom, email, motDePasse }, ...VENDEURS.map((v) => ({ ...v, motDePasse: motDePasseAleatoire() }))];
  const comptes = await Promise.all(
    avecMotDePasse.map(async ({ motDePasse: m, ...c }) => ({ ...c, motDePasseHache: await hash(m, 12) })),
  );
  const verifie = new Date();

  // Tout ou rien : en cas d'erreur, les anciennes annonces de démo restent en place
  await prisma.$transaction(
    async (tx) => {
      const ids: number[] = [];
      for (const vendeur of comptes) {
        const { id } = await tx.utilisateur.upsert({
          where: { email: vendeur.email },
          // versionSession + 1 : les sessions ouvertes avec l'ancien mot de passe sont fermées
          update: { nom: vendeur.nom, motDePasseHache: vendeur.motDePasseHache, emailVerifie: verifie, versionSession: { increment: 1 } },
          create: { ...vendeur, emailVerifie: verifie },
        });
        ids.push(id);
      }
      await tx.annonce.deleteMany({ where: { estDemo: true } });
      for (const [i, { prixVendeur, vehicule, estimation }] of choisies.entries()) {
        await tx.annonce.create({
          data: {
            titre: `${vehicule.marque} ${vehicule.modele} ${vehicule.annee}`,
            description: decrire(vehicule),
            prixVendeur,
            estDemo: true,
            dateExpiration: dateExpirationNouvelle(),
            utilisateurId: ids[i % ids.length], // réparties à tour de rôle
            vehicule: { create: vehicule },
            estimation: { create: estimation },
            photos: {
              create: photosDe(vehicule).map(({ fichier, credit, source }, ordre) => ({
                ordre, credit, source,
                contenu: new Uint8Array(readFileSync(new URL(`./photos-demo/${fichier}`, import.meta.url))),
              })),
            },
          },
        });
      }
    },
    { timeout: 30_000 },
  );
  ecrireComptes(avecMotDePasse.map((c, i) => ({ ...c, annonces: choisies.filter((_, j) => j % comptes.length === i).length })));
  console.log(`${choisies.length} annonces de démonstration créées, réparties entre ${comptes.length} comptes.`);
  console.log("Mots de passe : COMPTES.md (ne pas partager ce fichier).");
  console.log("Maximum par cas :", QUOTAS);
}

// Liste des comptes et de leurs mots de passe, pour la démonstration. Le fichier est ignoré par Git.
function ecrireComptes(liste: { nom: string; email: string; motDePasse: string; annonces: number }[]) {
  const lignes = [
    "# Comptes AutoPrix",
    "",
    "Connexion : http://localhost:3000/connexion",
    "",
    "| Nom | E-mail | Mot de passe | Annonces |",
    "|---|---|---|---|",
    ...liste.map((c) => `| ${c.nom} | ${c.email} | \`${c.motDePasse}\` | ${c.annonces} |`),
    "",
    "Écrit par `npx prisma db seed`. Le compte démo utilise `DEMO_MOT_DE_PASSE` (`web/.env`) ; chaque vendeur fictif",
    "a un mot de passe aléatoire, changé à chaque nouveau remplissage.",
    "",
    "Un compte créé sur `/inscription` n'apparaît pas ici : la base ne garde que le hachage de son mot de passe.",
    "",
    "**Ne pas partager ni publier ce fichier.** Il est ignoré par Git (`web/.gitignore`).",
    "",
  ];
  writeFileSync(new URL("../COMPTES.md", import.meta.url), lignes.join("\n"), "utf8");
}

remplir()
  .catch((erreur) => {
    console.error("Remplissage annulé :", erreur instanceof Error ? erreur.message : erreur);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
