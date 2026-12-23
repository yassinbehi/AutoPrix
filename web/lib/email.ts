// Envoi des e-mails du site (vérification, mot de passe oublié).
// EMAIL_TRANSPORT=console (par défaut) : l'e-mail s'affiche dans le terminal, pour le développement.
// EMAIL_TRANSPORT=brevo : envoi réel par l'API de Brevo (BREVO_API_KEY et EMAIL_EXPEDITEUR dans .env).
import "server-only";

type Message = { a: string; sujet: string; texte: string };

const DELAI_MAX_MS = 10_000;

export async function envoyerEmail(message: Message): Promise<void> {
  const transport = process.env.EMAIL_TRANSPORT ?? "console";
  if (transport === "brevo") return envoyerParBrevo(message);
  if (transport !== "console") throw new Error(`EMAIL_TRANSPORT=${transport} : transport non disponible`);
  // Site en ligne : les liens secrets ne doivent jamais finir dans les journaux du serveur
  if (process.env.NEXTAUTH_URL?.startsWith("https://")) {
    throw new Error("EMAIL_TRANSPORT=console est refusé sur un site en HTTPS : utiliser brevo");
  }
  const { a, sujet, texte } = message;
  console.log(["", "──────── E-mail ────────", `À : ${a}`, `Objet : ${sujet}`, "", texte, "────────────────────────", ""].join("\n"));
}

async function envoyerParBrevo({ a, sujet, texte }: Message): Promise<void> {
  const cle = process.env.BREVO_API_KEY;
  const expediteur = process.env.EMAIL_EXPEDITEUR;
  if (!cle) throw new Error("BREVO_API_KEY est absente du fichier .env");
  if (!expediteur) throw new Error("EMAIL_EXPEDITEUR est absente du fichier .env");
  const reponse = await fetch("https://api.brevo.com/v3/smtp/email", {
    method: "POST",
    headers: { "api-key": cle, "Content-Type": "application/json", Accept: "application/json" },
    body: JSON.stringify({
      sender: { name: "AutoPrix", email: expediteur },
      to: [{ email: a }],
      subject: sujet,
      textContent: texte,
    }),
    cache: "no-store",
    signal: AbortSignal.timeout(DELAI_MAX_MS),
  });
  // La réponse de Brevo explique le refus (clé, expéditeur, quota)
  if (!reponse.ok) throw new Error(`Brevo a répondu ${reponse.status} : ${(await reponse.text()).slice(0, 300)}`);
}

// Adresse absolue d'une page du site, pour les liens des e-mails
export function lienSite(chemin: string): string {
  const base = process.env.NEXTAUTH_URL;
  if (!base) throw new Error("NEXTAUTH_URL est absente du fichier .env");
  return new URL(chemin, base).toString();
}
