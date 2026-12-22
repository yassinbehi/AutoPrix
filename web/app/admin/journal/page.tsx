// Journal des actions des administrateurs : il n'est jamais modifié ni effacé depuis le site.
import type { Metadata } from "next";
import { exigerAdmin } from "@/lib/admin";
import { prisma } from "@/lib/prisma";

export const metadata: Metadata = { title: "Journal" };

const heure = (d: Date) =>
  d.toLocaleString("fr-FR", { dateStyle: "short", timeStyle: "short", timeZone: "Africa/Tunis" });

export default async function Journal() {
  await exigerAdmin();
  const actions = await prisma.actionAdmin.findMany({ orderBy: { date: "desc" }, take: 200 });
  if (actions.length === 0) return <p>Aucune action pour l’instant.</p>;
  return (
    <div className="panneau overflow-x-auto">
      <table className="w-full text-left text-sm">
        <caption className="sr-only">200 dernières actions des administrateurs</caption>
        <thead className="border-b border-trait">
          <tr>{["Date", "Administrateur", "Action", "Cible", "Détails"].map((t) => <th key={t} className="p-3">{t}</th>)}</tr>
        </thead>
        <tbody>
          {actions.map((a) => (
            <tr key={a.id} className="border-b border-trait last:border-0">
              <td className="p-3 whitespace-nowrap">{heure(a.date)}</td>
              <td className="p-3">{a.adminEmail}</td>
              <td className="p-3">{a.action.replace("_", " ")}</td>
              <td className="p-3">{a.cible}</td>
              <td className="p-3 wrap-anywhere text-gris">{a.details}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
