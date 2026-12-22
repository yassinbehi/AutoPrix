// Tableau de bord : chiffres du site, santé de l'API, numéros les plus consultés, dernières actions.
import Link from "next/link";
import { exigerAdmin } from "@/lib/admin";
import { lireMetadata } from "@/lib/api";
import { formatDate } from "@/lib/format";
import { REVELATIONS_PAR_HEURE } from "@/lib/limites";
import { prisma } from "@/lib/prisma";
import { wherePublique } from "@/lib/visibilite";
import { reestimer } from "./actions";
import { BoutonConfirme } from "./BoutonConfirme";

export default async function TableauDeBord() {
  await exigerAdmin();
  const maintenant = new Date();
  const il_y_a_24h = new Date(maintenant.getTime() - 24 * 3600_000);
  const metadata = await lireMetadata({ sansCache: true }).catch(() => null);
  const version = metadata?.model.version;

  const [
    utilisateurs, nonVerifies, suspendus, inscrits24h, publiques, expirees, masquees,
    sansEstimation, ancienModele, revelations24h, gros, actions,
  ] = await Promise.all([
    prisma.utilisateur.count(),
    prisma.utilisateur.count({ where: { emailVerifie: null } }),
    prisma.utilisateur.count({ where: { suspendu: { not: null } } }),
    prisma.utilisateur.count({ where: { dateCreation: { gt: il_y_a_24h } } }),
    prisma.annonce.count({ where: wherePublique() }),
    prisma.annonce.count({ where: { dateExpiration: { lte: maintenant } } }),
    prisma.annonce.count({ where: { masquee: { not: null } } }),
    prisma.annonce.count({ where: { OR: [{ estimation: null }, { estimation: { raison: "api_unavailable" } }] } }),
    version
      ? prisma.annonce.count({ where: { estimation: { disponible: true, modeleML: { version: { not: version } } } } })
      : Promise.resolve(0),
    prisma.revelationTelephone.count({ where: { date: { gt: il_y_a_24h } } }),
    // Qui affiche le plus de numéros : un compte proche de la limite toute la journée aspire peut-être les numéros
    prisma.revelationTelephone.groupBy({
      by: ["utilisateurId"],
      where: { date: { gt: il_y_a_24h } },
      _count: { _all: true },
      orderBy: { _count: { utilisateurId: "desc" } },
      take: 5,
    }),
    prisma.actionAdmin.findMany({ orderBy: { date: "desc" }, take: 5 }),
  ]);
  const comptesGros = await prisma.utilisateur.findMany({
    where: { id: { in: gros.map((g) => g.utilisateurId) } },
    select: { id: true, email: true },
  });
  const emailDe = new Map(comptesGros.map((c) => [c.id, c.email]));
  const aReestimer = sansEstimation + ancienModele;

  const tuiles: [string, number, string?][] = [
    ["Comptes", utilisateurs, `${inscrits24h} ces dernières 24 h`],
    ["E-mails non confirmés", nonVerifies],
    ["Comptes suspendus", suspendus],
    ["Annonces visibles", publiques],
    ["Annonces expirées", expirees],
    ["Annonces cachées", masquees],
    ["Numéros affichés (24 h)", revelations24h],
  ];

  return (
    <div className="space-y-6">
      <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {tuiles.map(([nom, n, note]) => (
          <li key={nom} className="panneau p-4">
            <p className="text-sm text-gris">{nom}</p>
            <p className="font-titre text-3xl font-bold">{n}</p>
            {note && <p className="text-sm text-gris">{note}</p>}
          </li>
        ))}
      </ul>

      <section className="panneau p-5">
        <h2 className="font-titre text-2xl font-semibold">Estimations</h2>
        <p className="mt-2">
          API d’estimation :{" "}
          {metadata ? <>en ligne, modèle {metadata.model.version}.</> : <strong className="text-erreur">ne répond pas.</strong>}
        </p>
        <p className="mt-1">
          {sansEstimation} annonce(s) sans estimation (API en panne à la publication), {ancienModele} estimée(s) par un
          ancien modèle.
        </p>
        {metadata && aReestimer > 0 && (
          <form action={reestimer} className="mt-3">
            <BoutonConfirme texte={`Réestimer (25 au plus par clic)`} />
          </form>
        )}
      </section>

      <section className="panneau p-5">
        <h2 className="font-titre text-2xl font-semibold">Numéros les plus affichés (24 h)</h2>
        <p className="mt-1 text-sm text-gris">Limite : {REVELATIONS_PAR_HEURE} par heure et par compte.</p>
        {gros.length === 0 ? (
          <p className="mt-2">Aucun numéro affiché.</p>
        ) : (
          <ol className="mt-2 list-decimal space-y-1 pl-6">
            {gros.map((g) => (
              <li key={g.utilisateurId}>
                <Link href={`/admin/utilisateurs?q=${g.utilisateurId}`} className="lien">
                  {emailDe.get(g.utilisateurId) ?? `utilisateur ${g.utilisateurId}`}
                </Link>{" "}
                : {g._count._all}
              </li>
            ))}
          </ol>
        )}
      </section>

      <section className="panneau p-5">
        <h2 className="font-titre text-2xl font-semibold">Dernières actions</h2>
        {actions.length === 0 ? (
          <p className="mt-2">Aucune action pour l’instant.</p>
        ) : (
          <ul className="mt-2 space-y-1">
            {actions.map((a) => (
              <li key={a.id}>
                {formatDate(a.date)} : {a.adminEmail}, {a.action.replace("_", " ")} {a.cible}
                {a.details && <span className="text-gris"> ({a.details})</span>}
              </li>
            ))}
          </ul>
        )}
        <Link href="/admin/journal" className="lien mt-3 inline-block">Tout le journal</Link>
      </section>
    </div>
  );
}
