// Modération : toutes les annonces, même expirées ou cachées. Cacher, remettre, supprimer.
import type { Metadata } from "next";
import Link from "next/link";
import type { Prisma } from "@/generated/prisma/client";
import { exigerAdmin } from "@/lib/admin";
import { formatDate, formatTND } from "@/lib/format";
import { prisma } from "@/lib/prisma";
import { estPublique } from "@/lib/visibilite";
import { afficherAnnonce, masquerAnnonce, supprimerAnnonce } from "../actions";
import { BoutonConfirme } from "../BoutonConfirme";

export const metadata: Metadata = { title: "Annonces" };

const PAR_PAGE = 25;
const ETATS = { toutes: "Toutes", cachees: "Cachées", expirees: "Expirées" } as const;
type Etat = keyof typeof ETATS;

export default async function AdminAnnonces({ searchParams }: PageProps<"/admin/annonces">) {
  await exigerAdmin();
  const p = await searchParams;
  const q = typeof p.q === "string" ? p.q.trim().slice(0, 100) : "";
  const etat: Etat = typeof p.etat === "string" && p.etat in ETATS ? (p.etat as Etat) : "toutes";
  const page = typeof p.page === "string" && /^[1-9]\d{0,5}$/.test(p.page) ? Number(p.page) : 1;

  // Un nombre cherche l'annonce par son numéro ; un texte, dans le titre ou l'e-mail du vendeur
  const filtres: Prisma.AnnonceWhereInput[] = [];
  if (/^\d{1,9}$/.test(q)) filtres.push({ id: Number(q) });
  else if (q) {
    filtres.push({
      OR: [
        { titre: { contains: q, mode: "insensitive" } },
        { utilisateur: { email: { contains: q, mode: "insensitive" } } },
      ],
    });
  }
  if (etat === "cachees") filtres.push({ masquee: { not: null } });
  if (etat === "expirees") filtres.push({ dateExpiration: { lte: new Date() } });
  const where = { AND: filtres };

  const [total, annonces] = await Promise.all([
    prisma.annonce.count({ where }),
    prisma.annonce.findMany({
      where,
      include: { utilisateur: { select: { id: true, email: true, suspendu: true } }, estimation: { select: { prixEstime: true } } },
      orderBy: { id: "desc" },
      skip: (page - 1) * PAR_PAGE,
      take: PAR_PAGE,
    }),
  ]);
  const pages = Math.max(1, Math.ceil(total / PAR_PAGE));
  const lien = (changements: Record<string, string | number>) => {
    const u = new URLSearchParams({ ...(q && { q }), ...(etat !== "toutes" && { etat }), ...Object.fromEntries(
      Object.entries(changements).map(([k, v]) => [k, String(v)])) });
    return `/admin/annonces?${u}`;
  };

  return (
    <div className="space-y-4">
      <form className="flex flex-wrap items-end gap-3">
        <label className="grow">
          <span className="block font-medium">Numéro, titre ou e-mail du vendeur</span>
          <input name="q" defaultValue={q} maxLength={100}
            className="mt-1 min-h-11 w-full rounded-md border border-contour bg-white px-3" />
        </label>
        <label>
          <span className="block font-medium">État</span>
          <select name="etat" defaultValue={etat} className="mt-1 min-h-11 rounded-md border border-contour bg-white px-3">
            {Object.entries(ETATS).map(([v, t]) => <option key={v} value={v}>{t}</option>)}
          </select>
        </label>
        <button type="submit" className="bouton">Chercher</button>
      </form>
      <p role="status" className="font-semibold">{total} annonce{total > 1 ? "s" : ""}</p>

      <ul className="space-y-3">
        {annonces.map((a) => (
          <li key={a.id} className="panneau grid gap-3 p-4 lg:grid-cols-[1fr_auto]">
            <div className="min-w-0">
              <p className="font-semibold wrap-anywhere">
                n° {a.id} · <Link href={`/annonces/${a.id}`} className="lien">{a.titre}</Link>
                {a.estDemo && <span className="font-normal text-gris"> (démo)</span>}
              </p>
              <p className="text-sm text-gris wrap-anywhere">
                {formatTND(a.prixVendeur)}
                {a.estimation?.prixEstime ? `, estimée ${formatTND(a.estimation.prixEstime)}` : ""} · vendeur{" "}
                <Link href={`/admin/utilisateurs?q=${a.utilisateur.id}`} className="lien">{a.utilisateur.email}</Link> ·
                publiée le {formatDate(a.dateCreation)} · expire le {formatDate(a.dateExpiration)}
              </p>
              <p className="text-sm">
                {estPublique(a) ? "Visible" : (
                  <strong className="text-erreur">
                    Invisible :{" "}
                    {[a.masquee && `cachée (${a.raisonMasquage})`, a.dateExpiration <= new Date() && "expirée",
                      a.utilisateur.suspendu && "vendeur suspendu"].filter(Boolean).join(", ")}
                  </strong>
                )}
              </p>
            </div>
            <div className="flex flex-wrap items-start gap-2">
              {a.masquee ? (
                <form action={afficherAnnonce}>
                  <input type="hidden" name="id" value={a.id} />
                  <BoutonConfirme texte="Remettre" />
                </form>
              ) : (
                <form action={masquerAnnonce} className="flex gap-2">
                  <input type="hidden" name="id" value={a.id} />
                  <label className="sr-only" htmlFor={`raison-${a.id}`}>Raison du masquage de l’annonce {a.id}</label>
                  <input id={`raison-${a.id}`} name="raison" required minLength={3} maxLength={200} placeholder="Raison"
                    className="min-h-9 w-40 rounded-md border border-contour bg-white px-2 text-sm" />
                  <BoutonConfirme texte="Cacher" />
                </form>
              )}
              <form action={supprimerAnnonce}>
                <input type="hidden" name="id" value={a.id} />
                <BoutonConfirme texte="Supprimer" danger
                  confirmation={`Supprimer définitivement l’annonce n° ${a.id} « ${a.titre} » et ses photos ?`} />
              </form>
            </div>
          </li>
        ))}
      </ul>

      {pages > 1 && (
        <nav aria-label="Pages" className="flex items-center gap-4">
          {page > 1 && <Link href={lien({ page: page - 1 })} className="lien">Précédente</Link>}
          <span>Page {page} sur {pages}</span>
          {page < pages && <Link href={lien({ page: page + 1 })} className="lien">Suivante</Link>}
        </nav>
      )}
    </div>
  );
}
