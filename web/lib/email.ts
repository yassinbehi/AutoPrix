// Envoi des e-mails du site (vérification, mot de passe oublié).
// Seul transport disponible : la console du serveur (EMAIL_TRANSPORT=console, par défaut).
// Pour un vrai site, il faut brancher ici un service d'envoi (SMTP ou API).
import "server-only";

type Message = { a: string; sujet: string; texte: string };

export async function envoyerEmail({ a, sujet, texte }: Message): Promise<void> {
  const transport = process.env.EMAIL_TRANSPORT ?? "console";
  if (transport !== "console") throw new Error(`EMAIL_TRANSPORT=${transport} : transport non disponible`);
  if (process.env.NODE_ENV === "production") {
    console.warn("E-mail affiché dans la console : aucun service d'envoi n'est configuré.");
  }
  console.log(["", "──────── E-mail ────────", `À : ${a}`, `Objet : ${sujet}`, "", texte, "────────────────────────", ""].join("\n"));
}

// Adresse absolue d'une page du site, pour les liens des e-mails
export function lienSite(chemin: string): string {
  const base = process.env.NEXTAUTH_URL;
  if (!base) throw new Error("NEXTAUTH_URL est absente du fichier .env");
  return new URL(chemin, base).toString();
}
