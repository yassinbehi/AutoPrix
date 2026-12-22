// Recherche d'annonces : filtres lus dans l'URL, puis appliqués par la base.
import "server-only";
import { z } from "zod";
import { Prisma } from "@/generated/prisma/client";
import { Badge } from "@/generated/prisma/enums";
import { BADGE_SQL } from "@/lib/badge-sql";
import { BOITES, CARBURANTS } from "@/lib/format";
import { GOUVERNORATS } from "@/lib/gouvernorats";
import { prisma } from "@/lib/prisma";
import { PUBLIQUE_SQL, wherePublique } from "@/lib/visibilite";

const PAR_PAGE = 12;

// Une valeur absente ou invalide est ignorée : un lien abîmé affiche quand même des annonces.
const nombre = z.string().regex(/^\d{1,9}$/).transform(Number).optional().catch(undefined);
const mot = z.string().min(1).max(50).optional().catch(undefined);
const parmi = (valeurs: string[]) =>
  z.string().refine((v) => valeurs.includes(v)).optional().catch(undefined);

const schemaFiltres = z.object({
  q: z.string().trim().min(1).max(100).optional().catch(undefined), // recherche libre
  gouvernorat: parmi([...GOUVERNORATS]),
  marque: mot,
  modele: mot,
  anneeMin: nombre,
  anneeMax: nombre,
  prixMin: nombre,
  prixMax: nombre,
  kmMax: nombre,
  carburant: parmi(Object.keys(CARBURANTS)),
  boite: parmi(Object.keys(BOITES)),
  badge: z.enum(Badge).optional().catch(undefined),
  tri: z.enum(["recentes", "prix-asc", "prix-desc"]).catch("recentes"),
  page: z.string().regex(/^[1-9]\d{0,5}$/).transform(Number).catch(1),
});

// Contenu d'une carte, partagé par l'accueil et « Mes voitures »
const CONTENU_CARTE = {
  vehicule: true,
  estimation: true,
  photos: { select: { id: true }, orderBy: { ordre: "asc" }, take: 1 }, // la principale, sans son contenu
  _count: { select: { photos: true } },
} satisfies Prisma.AnnonceInclude;

export type Filtres = z.infer<typeof schemaFiltres>;
export const lireFiltres = (parametres: unknown): Filtres => schemaFiltres.parse(parametres);

// L'id départage les égalités : une annonce n'apparaît jamais sur deux pages
const TRIS = {
  recentes: Prisma.sql`a."dateCreation" DESC, a.id DESC`,
  "prix-asc": Prisma.sql`a."prixVendeur" ASC, a.id DESC`,
  "prix-desc": Prisma.sql`a."prixVendeur" DESC, a.id DESC`,
};


// Un mot cherché tel quel : % et _ ne sont pas des jokers pour le visiteur
const motif = (mot: string) => `%${mot.replace(/[\\%_]/g, "\\$&")}%`;

// Chaque mot (5 au plus) doit apparaître dans le titre, la description, la marque ou le modèle, accents ignorés.
function rechercheLibre(q: string) {
  const mots = q.split(/\s+/).filter(Boolean).slice(0, 5);
  return mots.map(
    (m) => Prisma.sql`unaccent(a.titre || ' ' || a.description || ' ' || v.marque || ' ' || v.modele) ILIKE unaccent(${motif(m)})`,
  );
}

// Les valeurs ${...} sont envoyées comme paramètres, jamais collées dans le texte SQL.
function conditions(f: Filtres) {
  const c = [PUBLIQUE_SQL];
  if (f.q) c.push(...rechercheLibre(f.q));
  if (f.gouvernorat) c.push(Prisma.sql`a.gouvernorat = ${f.gouvernorat}`);
  if (f.marque) c.push(Prisma.sql`v.marque = ${f.marque}`);
  if (f.marque && f.modele) c.push(Prisma.sql`v.modele = ${f.modele}`); // « 3 » existe chez Mazda et MG
  if (f.anneeMin !== undefined) c.push(Prisma.sql`v.annee >= ${f.anneeMin}`);
  if (f.anneeMax !== undefined) c.push(Prisma.sql`v.annee <= ${f.anneeMax}`);
  if (f.prixMin !== undefined) c.push(Prisma.sql`a."prixVendeur" >= ${f.prixMin}`);
  if (f.prixMax !== undefined) c.push(Prisma.sql`a."prixVendeur" <= ${f.prixMax}`);
  if (f.kmMax !== undefined) c.push(Prisma.sql`v.kilometrage <= ${f.kmMax}`);
  if (f.carburant) c.push(Prisma.sql`v.carburant = ${f.carburant}`);
  if (f.boite) c.push(Prisma.sql`v.boite = ${f.boite}`);
  if (f.badge) c.push(Prisma.sql`(${BADGE_SQL}) = ${f.badge}`);
  return Prisma.join(c, " AND ");
}

const sourceSql = (f: Filtres) => Prisma.sql`
    FROM "Annonce" a
    JOIN "Vehicule" v ON v."annonceId" = a.id
    LEFT JOIN "Estimation" e ON e."annonceId" = a.id
    WHERE ${conditions(f)}`;

export type Comptes = { total: number } & Partial<Record<Badge, number>>;

// Nombre d'annonces par verdict, avec tous les autres filtres. Le total compte aussi celles sans verdict.
export async function compterVerdicts(f: Filtres): Promise<Comptes> {
  const lignes = await prisma.$queryRaw<{ badge: Badge | null; n: number }[]>`
    SELECT badge, count(*)::int AS n
    FROM (SELECT ${BADGE_SQL} AS badge ${sourceSql({ ...f, badge: undefined })}) t
    GROUP BY badge`;
  const comptes: Comptes = { total: 0 };
  for (const { badge, n } of lignes) {
    comptes.total += n;
    if (badge) comptes[badge] = n;
  }
  return comptes;
}

async function chargerDansLordre(ids: number[]) {
  const trouvees = await prisma.annonce.findMany({ where: { id: { in: ids } }, include: CONTENU_CARTE });
  const parId = new Map(trouvees.map((a) => [a.id, a]));
  return ids.flatMap((id) => parId.get(id) ?? []);
}

export async function chercherAnnonces(f: Filtres) {
  const source = sourceSql(f);

  const [{ total }] = await prisma.$queryRaw<{ total: number }[]>`SELECT count(*)::int AS total ${source}`;
  const pages = Math.max(1, Math.ceil(total / PAR_PAGE));
  const page = Math.min(f.page, pages);

  // 1. La requête SQL choisit les 12 annonces de la page et leur ordre
  const lignes = await prisma.$queryRaw<{ id: number }[]>`
    SELECT a.id ${source} ORDER BY ${TRIS[f.tri]} LIMIT ${PAR_PAGE} OFFSET ${(page - 1) * PAR_PAGE}`;
  const ids = lignes.map((l) => l.id);

  // 2. Prisma charge leur contenu, avec ses types
  const annonces = await chargerDansLordre(ids);
  return { annonces, total, page, pages };
}

export type AnnonceListe = Awaited<ReturnType<typeof chercherAnnonces>>["annonces"][number];

// Voitures à comparer sur une fiche : la base ne garde que la même marque, visible du public, sans l'annonce elle-même.
// Ordre : même modèle d'abord, puis année à 2 ans près, puis prix le plus proche.
export async function annoncesSimilaires(a: { id: number; prixVendeur: number; marque: string; modele: string; annee: number }) {
  const lignes = await prisma.$queryRaw<{ id: number }[]>`
    SELECT a.id FROM "Annonce" a JOIN "Vehicule" v ON v."annonceId" = a.id
    WHERE a.id <> ${a.id} AND ${PUBLIQUE_SQL} AND v.marque = ${a.marque}
    ORDER BY v.modele = ${a.modele} DESC, abs(v.annee - ${a.annee}) <= 2 DESC,
             abs(a."prixVendeur" - ${a.prixVendeur}), a.id DESC
    LIMIT 3`;
  return chargerDansLordre(lignes.map((l) => l.id));
}

// Voiture de l'exemple interactif de l'accueil : la plus récente avec une photo et un verdict.
export function annonceVedette() {
  return prisma.annonce.findFirst({
    where: {
      photos: { some: {} },
      estimation: { disponible: true, confiance: "normale" },
      ...wherePublique(),
    },
    include: CONTENU_CARTE,
    orderBy: [{ dateCreation: "desc" }, { id: "desc" }],
  });
}

// Annonces d'un vendeur, pour « Mes voitures » : aussi celles qui ont expiré, pour pouvoir les renouveler.
export function annoncesDe(utilisateurId: number): Promise<AnnonceListe[]> {
  return prisma.annonce.findMany({
    where: { utilisateurId },
    include: CONTENU_CARTE,
    orderBy: [{ dateCreation: "desc" }, { id: "desc" }],
  });
}

// Marques et modèles présents dans les annonces, pour les listes des filtres (sans appeler l'API).
export async function marquesEnVente(): Promise<Record<string, string[]>> {
  const couples = await prisma.vehicule.findMany({
    where: { annonce: wherePublique() },
    distinct: ["marque", "modele"],
    select: { marque: true, modele: true },
    orderBy: [{ marque: "asc" }, { modele: "asc" }],
  });
  return couples.reduce<Record<string, string[]>>((marques, { marque, modele }) => {
    (marques[marque] ??= []).push(modele);
    return marques;
  }, {});
}
