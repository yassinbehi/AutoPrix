// Liens à usage unique envoyés par e-mail. La base ne garde que le SHA-256 du jeton.
import "server-only";
import { createHash, randomBytes } from "node:crypto";
import { prisma } from "@/lib/prisma";

export type TypeJeton = "verification" | "reinitialisation";

const DUREES_MIN: Record<TypeJeton, number> = { verification: 24 * 60, reinitialisation: 60 };

export const hacherJeton = (brut: string) => createHash("sha256").update(brut).digest("hex");

// Crée un jeton et remplace ceux du même type : seul le dernier lien envoyé fonctionne.
export async function creerJeton(utilisateurId: number, type: TypeJeton): Promise<string> {
  const brut = randomBytes(32).toString("base64url");
  await prisma.$transaction([
    prisma.jetonCompte.deleteMany({ where: { utilisateurId, type } }),
    prisma.jetonCompte.create({
      data: { utilisateurId, type, hache: hacherJeton(brut), expire: new Date(Date.now() + DUREES_MIN[type] * 60_000) },
    }),
  ]);
  return brut;
}

// Utilise le jeton : il est effacé, même s'il a expiré. Renvoie l'utilisateur, ou null si le lien ne vaut rien.
export async function consommerJeton(brut: unknown, type: TypeJeton): Promise<number | null> {
  if (typeof brut !== "string" || !/^[\w-]{43}$/.test(brut)) return null;
  const jetons = await prisma.jetonCompte.findMany({ where: { hache: hacherJeton(brut), type } });
  const jeton = jetons.at(0);
  if (!jeton) return null;
  // deleteMany : si deux demandes arrivent ensemble, une seule efface le jeton et réussit
  const { count } = await prisma.jetonCompte.deleteMany({ where: { id: jeton.id } });
  return count === 1 && jeton.expire > new Date() ? jeton.utilisateurId : null;
}
