// E-mails liés au compte : vérification de l'adresse et mot de passe oublié.
import "server-only";
import { envoyerEmail, lienSite } from "@/lib/email";
import { creerJeton } from "@/lib/jetons";

type Destinataire = { id: number; nom: string; email: string };

export async function envoyerVerification(u: Destinataire) {
  const jeton = await creerJeton(u.id, "verification");
  await envoyerEmail({
    a: u.email,
    sujet: "AutoPrix : confirmez votre adresse e-mail",
    texte:
      `Bonjour ${u.nom},\n\nPour confirmer votre adresse et pouvoir publier des annonces, ouvrez ce lien ` +
      `(valable 24 heures) :\n${lienSite(`/verifier-email?jeton=${jeton}`)}\n\n` +
      "Si vous n'avez pas créé de compte AutoPrix, ignorez ce message.",
  });
}

export async function envoyerReinitialisation(u: Destinataire) {
  const jeton = await creerJeton(u.id, "reinitialisation");
  await envoyerEmail({
    a: u.email,
    sujet: "AutoPrix : nouveau mot de passe",
    texte:
      `Bonjour ${u.nom},\n\nPour choisir un nouveau mot de passe, ouvrez ce lien (valable 1 heure) :\n` +
      `${lienSite(`/reinitialiser?jeton=${jeton}`)}\n\n` +
      "Si vous n'avez rien demandé, ignorez ce message : votre mot de passe actuel reste valable.",
  });
}
