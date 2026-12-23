"use server";

import { after } from "next/server";
import { z } from "zod";
import { envoyerReinitialisation } from "@/lib/comptes";
import { adresseIp, autoriser } from "@/lib/frequence";
import { prisma } from "@/lib/prisma";
import { schemaEmail } from "@/lib/validation";

export type EtatOubli = { erreurs: { email?: string[] }; envoye: boolean; message?: string; email: string };

// Même réponse que le compte existe ou non : la page ne révèle pas quelles adresses sont inscrites.
export async function demanderReinitialisation(_: EtatOubli, formulaire: FormData): Promise<EtatOubli> {
  const email = String(formulaire.get("email") ?? "");
  const resultat = schemaEmail.safeParse({ email });
  if (!resultat.success) return { email, envoye: false, erreurs: z.flattenError(resultat.error).fieldErrors };
  const adresse = resultat.data.email;
  if (!(await autoriser("oubliIp", await adresseIp()))) {
    return { email, envoye: false, erreurs: {}, message: "Trop de demandes. Réessayez dans une heure." };
  }
  // Limite par adresse : on ne peut pas inonder la boîte de quelqu'un d'autre. Au-delà, rien n'est envoyé, sans le dire.
  if (await autoriser("oubliEmail", adresse)) {
    const utilisateur = await prisma.utilisateur.findUnique({ where: { email: adresse } });
    if (utilisateur) {
      // Après la réponse : attendre l'envoi ici révélerait, par la durée, que le compte existe
      after(() => envoyerReinitialisation(utilisateur).catch((erreur) => console.error("E-mail non envoyé :", erreur)));
    }
  }
  return { email, envoye: true, erreurs: {} };
}
