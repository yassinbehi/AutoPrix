// Limites de fréquence, gardées dans PostgreSQL (table CompteurLimite) : elles valent pour tous les processus du site.
import "server-only";
import { headers } from "next/headers";
import { prisma } from "@/lib/prisma";

// [nombre maximum, fenêtre en secondes]
export const LIMITES = {
  connexionIp: [30, 15 * 60],
  inscriptionIp: [5, 3600],
  inscriptionSite: [100, 3600], // filet de sécurité : l'adresse IP peut être falsifiée sans proxy de confiance
  oubliIp: [5, 3600],
  oubliEmail: [3, 3600],
  renvoiVerification: [3, 3600],
  estimation: [60, 3600],
  publication: [10, 24 * 3600],
} as const satisfies Record<string, readonly [number, number]>;

export type NomLimite = keyof typeof LIMITES;

// Compte une tentative. Renvoie false si la limite est déjà atteinte dans la fenêtre en cours.
export async function autoriser(nom: NomLimite, qui: string | number): Promise<boolean> {
  const [max, fenetre] = LIMITES[nom];
  const cle = `${nom}:${qui}`;
  const [{ compte }] = await prisma.$queryRaw<{ compte: number }[]>`
    INSERT INTO "CompteurLimite" (cle, debut, compte)
    VALUES (${cle}, to_timestamp(floor(extract(epoch FROM now()) / ${fenetre}) * ${fenetre}), 1)
    ON CONFLICT (cle, debut) DO UPDATE SET compte = "CompteurLimite".compte + 1
    RETURNING compte`;
  // De temps en temps, on efface les fenêtres terminées depuis plus d'un jour
  if (Math.random() < 0.01) {
    await prisma.$executeRaw`DELETE FROM "CompteurLimite" WHERE debut < now() - interval '2 days'`;
  }
  return compte <= max;
}

// Adresse du visiteur. Sans proxy de confiance (TRUST_PROXY=1), l'en-tête peut venir du visiteur lui-même :
// les limites par IP ne sont alors qu'une première barrière.
export async function adresseIp(): Promise<string> {
  const liste = (await headers()).get("x-forwarded-for") ?? "";
  const adresses = liste.split(",").map((a) => a.trim()).filter(Boolean);
  // Derrière un proxy qui ajoute l'adresse réelle à la fin, la dernière est la seule fiable
  const ip = process.env.TRUST_PROXY === "1" ? adresses.at(-1) : adresses.at(0);
  return (ip ?? "inconnue").slice(0, 64);
}
