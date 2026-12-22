"use server";

import { hash } from "bcryptjs";
import { redirect } from "next/navigation";
import { z } from "zod";
import { Prisma } from "@/generated/prisma/client";
import { COUT_BCRYPT } from "@/lib/auth";
import { envoyerVerification } from "@/lib/comptes";
import { adresseIp, autoriser } from "@/lib/frequence";
import { prisma } from "@/lib/prisma";
import { schemaInscription } from "@/lib/validation";

export type EtatInscription = {
  erreurs: { nom?: string[]; email?: string[]; motDePasse?: string[] };
  message?: string;
  // Saisie à réafficher en cas d'erreur, jamais le mot de passe
  nom: string;
  email: string;
};

export async function inscrire(_: EtatInscription, formulaire: FormData): Promise<EtatInscription> {
  const saisie = Object.fromEntries(formulaire);
  const rappel = { nom: String(saisie.nom ?? ""), email: String(saisie.email ?? "") };

  const resultat = schemaInscription.safeParse(saisie);
  if (!resultat.success) {
    return { ...rappel, erreurs: z.flattenError(resultat.error).fieldErrors };
  }
  // Par adresse IP, et pour tout le site (l'adresse IP peut être falsifiée sans proxy de confiance)
  if (!(await autoriser("inscriptionIp", await adresseIp())) || !(await autoriser("inscriptionSite", "tous"))) {
    return { ...rappel, erreurs: {}, message: "Trop de comptes créés récemment. Réessayez dans une heure." };
  }

  const { nom, email, motDePasse } = resultat.data;
  let utilisateur;
  try {
    utilisateur = await prisma.utilisateur.create({
      data: { nom, email, motDePasseHache: await hash(motDePasse, COUT_BCRYPT) },
    });
  } catch (erreur) {
    // P2002 : contrainte d'unicité. La base tranche, même si deux demandes arrivent en même temps.
    if (erreur instanceof Prisma.PrismaClientKnownRequestError && erreur.code === "P2002") {
      return { ...rappel, erreurs: { email: ["Un compte existe déjà avec cet e-mail."] } };
    }
    throw erreur;
  }
  // Le compte existe déjà : si l'envoi échoue, le lien pourra être renvoyé depuis « Mon compte »
  await envoyerVerification(utilisateur).catch((erreur) => console.error("E-mail de vérification non envoyé :", erreur));
  redirect("/connexion?inscrit=1");
}
