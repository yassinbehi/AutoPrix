// Comptes : recherche, suspension, réactivation, suppression. Les administrateurs ne sont jamais modifiables ici.
import type { Metadata } from "next";
import Link from "next/link";
import type { Prisma } from "@/generated/prisma/client";
import { exigerAdmin } from "@/lib/admin";
import { formatDate } from "@/lib/format";
import { prisma } from "@/lib/prisma";
import { reactiverUtilisateur, supprimerUtilisateur, suspendreUtilisateur } from "../actions";
import { BoutonConfirme } from "../BoutonConfirme";

export const metadata: Metadata = { title: "Utilisateurs" };

const PAR_PAGE = 25;

export default async function AdminUtilisateurs({ searchParams }: PageProps<"/admin/utilisateurs">) {
  const admin = await exigerAdmin();
  const p = await searchParams;
  const q = typeof p.q === "string" ? p.q.trim().slice(0, 100) : "";
  const suspendus = p.suspendus === "1";
  const page = typeof p.page === "string" && /^[1-9]\d{0,5}$/.test(p.page) ? Number(p.page) : 1;

  const filtres: Prisma.UtilisateurWhereInput[] = [];
  if (/^\d{1,9}$/.test(q)) filtres.push({ id: Number(q) });
  else if (q) {
    filtres.push({ OR: [{ email: { contains: q, mode: "insensitive" } }, { nom: { contains: q, mode: "insensitive" } }] });
  }
  if (suspendus) filtres.push({ suspendu: { not: null } });
  const where = { AND: filtres };
  const maintenant = new Date();
  const il_y_a_24h = new Date(maintenant.getTime() - 24 * 3600_000);

  const [total, comptes] = await Promise.all([
    prisma.utilisateur.count({ where }),
    prisma.utilisateur.findMany({
      where,
      select: {
        id: true, nom: true, email: true, dateCreation: true, emailVerifie: true, estAdmin: true, suspendu: true,
        _count: { select: { annonces: true, revelations: { where: { date: { gt: il_y_a_24h } } } } },
      },
      orderBy: { id: "desc" },
      skip: (page - 1) * PAR_PAGE,
      take: PAR_PAGE,
    }),
  ]);
  const pages = Math.max(1, Math.ceil(total / PAR_PAGE));
  const lien = (n: number) =>
    `/admin/utilisateurs?${new URLSearchParams({ ...(q && { q }), ...(suspendus && { suspendus: "1" }), page: String(n) })}`;

  return (
    <div className="space-y-4">
      <form className="flex flex-wrap items-end gap-3">
        <label className="grow">
          <span className="block font-medium">Numéro, nom ou e-mail</span>
          <input name="q" defaultValue={q} maxLength={100}
            className="mt-1 min-h-11 w-full rounded-md border border-contour bg-white px-3" />
        </label>
        <label className="flex min-h-11 items-center gap-2">
          <input type="checkbox" name="suspendus" value="1" defaultChecked={suspendus} className="size-5" />
          Suspendus seulement
        </label>
        <button type="submit" className="bouton">Chercher</button>
      </form>
      <p role="status" className="font-semibold">{total} compte{total > 1 ? "s" : ""}</p>

      <ul className="space-y-3">
        {comptes.map((c) => {
          const modifiable = !c.estAdmin && c.id !== admin.id;
          return (
            <li key={c.id} className="panneau grid gap-3 p-4 lg:grid-cols-[1fr_auto]">
              <div className="min-w-0">
                <p className="font-semibold wrap-anywhere">
                  n° {c.id} · {c.nom} · {c.email}
                  {c.estAdmin && <span className="ml-2 rounded-sm bg-encre px-2 text-sm text-white">admin</span>}
                </p>
                <p className="text-sm text-gris">
                  Inscrit le {formatDate(c.dateCreation)} · e-mail {c.emailVerifie ? "confirmé" : "non confirmé"} ·{" "}
                  <Link href={`/admin/annonces?q=${encodeURIComponent(c.email)}`} className="lien">
                    {c._count.annonces} annonce{c._count.annonces > 1 ? "s" : ""}
                  </Link>{" "}
                  · {c._count.revelations} numéro(s) affiché(s) en 24 h
                </p>
                {c.suspendu && <p className="text-sm font-semibold text-erreur">Suspendu le {formatDate(c.suspendu)}</p>}
              </div>
              {modifiable && (
                <div className="flex flex-wrap items-start gap-2">
                  {c.suspendu ? (
                    <form action={reactiverUtilisateur}>
                      <input type="hidden" name="id" value={c.id} />
                      <BoutonConfirme texte="Réactiver" />
                    </form>
                  ) : (
                    <form action={suspendreUtilisateur} className="flex gap-2">
                      <input type="hidden" name="id" value={c.id} />
                      <label className="sr-only" htmlFor={`raison-${c.id}`}>Raison de la suspension du compte {c.id}</label>
                      <input id={`raison-${c.id}`} name="raison" maxLength={200} placeholder="Raison (journal)"
                        className="min-h-9 w-40 rounded-md border border-contour bg-white px-2 text-sm" />
                      <BoutonConfirme texte="Suspendre"
                        confirmation={`Suspendre ${c.email} ? Ses sessions sont fermées et ses annonces cachées.`} />
                    </form>
                  )}
                  <form action={supprimerUtilisateur}>
                    <input type="hidden" name="id" value={c.id} />
                    <BoutonConfirme texte="Supprimer" danger
                      confirmation={`Supprimer définitivement ${c.email}, ses ${c._count.annonces} annonce(s) et leurs photos ?`} />
                  </form>
                </div>
              )}
            </li>
          );
        })}
      </ul>

      {pages > 1 && (
        <nav aria-label="Pages" className="flex items-center gap-4">
          {page > 1 && <Link href={lien(page - 1)} className="lien">Précédente</Link>}
          <span>Page {page} sur {pages}</span>
          {page < pages && <Link href={lien(page + 1)} className="lien">Suivante</Link>}
        </nav>
      )}
    </div>
  );
}
