// Envoie un e-mail d'essai avec la configuration de .env : npm run email -- vous@exemple.tn
import "dotenv/config";
import { envoyerEmail, lienSite } from "@/lib/email";

const a = process.argv[2];
if (!a?.includes("@")) {
  console.error("Usage : npm run email -- vous@exemple.tn");
  process.exitCode = 1;
} else {
  envoyerEmail({ a, sujet: "AutoPrix : e-mail d'essai", texte: `L'envoi fonctionne.\n\n${lienSite("/")}` })
    .then(() => console.log(`Transport « ${process.env.EMAIL_TRANSPORT ?? "console"} » : message accepté pour ${a}`))
    .catch((erreur) => {
      console.error(erreur instanceof Error ? erreur.message : erreur);
      process.exitCode = 1;
    });
}
