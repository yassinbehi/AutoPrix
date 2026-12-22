"use server";

import { compare } from "bcryptjs";
import { redirect } from "next/navigation";
import { utilisateurConnecte } from "@/lib/auth";
import { envoyerVerification } from "@/lib/comptes";
import { autoriser } from "@/lib/frequence";
import { prisma } from "@/lib/prisma";

async function exigerConnexion() {
  const utilisateur = await utilisateurConnecte();
  if (!utilisateur) redirect("/connexion?retour=/compte");
  return utilisateur;
}

export async function renvoyerVerification(): Promise<string> {
  const u = await exigerConnexion();
  if (u.emailVerifie) return "Votre adresse est déjà confirmée.";
  if (!(await autoriser("renvoiVerification", u.id))) return "Trois liens envoyés dans l’heure : réessayez plus tard.";
  try {
    await envoyerVerification(u);
  } catch (erreur) {
    console.error("E-mail de vérification non envoyé :", erreur);
    return "L’e-mail n’a pas pu être envoyé. Réessayez dans un instant.";
  }
  return `Un nouveau lien a été envoyé à ${u.email}.`;
}

// Toutes les sessions, sur tous les appareils, cessent d'être valables (lib/auth.ts, utilisateurConnecte).
export async function deconnecterPartout(): Promise<void> {
  const u = await exigerConnexion();
  await prisma.utilisateur.update({ where: { id: u.id }, data: { versionSession: { increment: 1 } } });
}

export type EtatSuppression = { erreur?: string; supprime?: boolean };

// Supprime le compte, ses annonces, leurs photos et estimations, ses liens et l'historique des numéros affichés
// (suppressions en cascade, voir prisma/schema.prisma). Le mot de passe est redemandé.
export async function supprimerCompte(_: EtatSuppression, formulaire: FormData): Promise<EtatSuppression> {
  const u = await exigerConnexion();
  const motDePasse = String(formulaire.get("motDePasse") ?? "");
  if (formulaire.get("confirmation") !== "on") return { erreur: "Cochez la case pour confirmer." };
  const compte = await prisma.utilisateur.findUnique({ where: { id: u.id }, select: { motDePasseHache: true } });
  if (!compte || motDePasse.length > 200 || !(await compare(motDePasse, compte.motDePasseHache))) {
    return { erreur: "Mot de passe incorrect." };
  }
  try {
    await prisma.$transaction([
      prisma.echecConnexion.deleteMany({ where: { email: u.email } }),
      prisma.utilisateur.delete({ where: { id: u.id } }),
    ]);
  } catch (erreur) {
    console.error("Suppression du compte impossible :", erreur);
    return { erreur: "Le compte n’a pas pu être supprimé. Réessayez dans un instant." };
  }
  return { supprime: true };
}
