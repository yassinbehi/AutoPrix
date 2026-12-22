"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const ONGLETS = [
  ["/admin", "Tableau de bord"],
  ["/admin/annonces", "Annonces"],
  ["/admin/utilisateurs", "Utilisateurs"],
  ["/admin/journal", "Journal"],
] as const;

export function NavAdmin() {
  const chemin = usePathname();
  return (
    <nav aria-label="Administration" className="mt-4 border-b border-trait">
      <ul className="-mb-px flex flex-wrap gap-x-1">
        {ONGLETS.map(([href, texte]) => {
          const actif = href === "/admin" ? chemin === href : chemin.startsWith(href);
          return (
            <li key={href}>
              <Link href={href} aria-current={actif ? "page" : undefined}
                className={`inline-flex min-h-11 items-center border-b-2 px-3 font-medium ${
                  actif ? "border-encre" : "border-transparent text-gris hover:text-encre"
                }`}>
                {texte}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
