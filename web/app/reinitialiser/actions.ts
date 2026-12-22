"use server";

import { hash } from "bcryptjs";
import { redirect } from "next/navigation";
import { z } from "zod";
import { COUT_BCRYPT } from "@/lib/auth";
import { consommerJeton } from "@/lib/jetons";
import { prisma } from "@/lib/prisma";
import { schemaReinitialisation } from "@/lib/validation";

export type EtatReinitialisation = { erreurs: { motDePasse?: string[]; confirmation?: string[] }; message?: string };

// Le jeton n'est utilisé qu'à l'envoi du formulaire : un antivirus qui ouvre le lien de l'e-mail ne le gaspille pas.
export async function reinitialiser(
  jeton: string,
  _: EtatReinitialisation,
  formulaire: FormData,
): Promise<EtatReinitialisation> {
  const resultat = schemaReinitialisation.safeParse(Object.fromEntries(formulaire));
  if (!resultat.success) return { erreurs: z.flattenError(resultat.error).fieldErrors };
  const utilisateurId = await consommerJeton(jeton, "reinitialisation");
  if (utilisateurId === null) {
    return { erreurs: {}, message: "Ce lien a expiré ou a déjà servi. Demandez-en un nouveau." };
  }
  const motDePasseHache = await hash(resultat.data.motDePasse, COUT_BCRYPT);
  const utilisateur = await prisma.utilisateur.update({
    where: { id: utilisateurId },
    // versionSession + 1 : toutes les sessions ouvertes, peut-être par un intrus, sont fermées.
    // L'e-mail a reçu le lien : il est donc vérifié.
    data: { motDePasseHache, versionSession: { increment: 1 }, emailVerifie: new Date() },
  });
  await prisma.$transaction([
    prisma.jetonCompte.deleteMany({ where: { utilisateurId, type: "reinitialisation" } }),
    prisma.echecConnexion.deleteMany({ where: { email: utilisateur.email } }),
  ]);
  redirect("/connexion?reinitialise=1");
}
