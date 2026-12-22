// Configuration d'Auth.js : e-mail + mot de passe, session JWT dans un cookie signé et chiffré.
import "server-only";
import { compare, hashSync } from "bcryptjs";
import { getServerSession, type NextAuthOptions } from "next-auth";
import Credentials from "next-auth/providers/credentials";
import { cache } from "react";
import { adresseIp, autoriser } from "@/lib/frequence";
import { prisma } from "@/lib/prisma";
import { schemaConnexion } from "@/lib/validation";

export const COUT_BCRYPT = 12;

// Comparé quand l'e-mail est inconnu : la réponse prend alors le même temps,
// et ne révèle pas si un compte existe.
const HACHE_FACTICE = hashSync("aucun compte", COUT_BCRYPT);

// Après 5 échecs, chaque essai doit attendre : 30 s, puis 1 min, 2 min... jusqu'à 15 min au plus.
// Le compte n'est jamais bloqué pour de bon, et le compteur repart à zéro après une heure sans échec.
const ECHECS_LIBRES = 5;
const OUBLI_MS = 3600_000;
export const attenteMs = (echecs: number) =>
  echecs < ECHECS_LIBRES ? 0 : Math.min(30_000 * 2 ** (echecs - ECHECS_LIBRES), 15 * 60_000);

// Messages d'erreur transmis au navigateur (voir FormulaireConnexion.tsx)
const RALENTI = "ralenti";
const SUSPENDU = "suspendu";
const INDISPONIBLE = "indisponible";

async function base<T>(requete: Promise<T>): Promise<T> {
  return requete.catch((erreur) => {
    // Auth.js enverrait le message technique au navigateur : on le garde côté serveur
    console.error("Connexion impossible, base injoignable :", erreur);
    throw new Error(INDISPONIBLE);
  });
}

async function noterEchec(email: string) {
  const maintenant = new Date();
  const ancien = await prisma.echecConnexion.findUnique({ where: { email } });
  const echecs = ancien && maintenant.getTime() - ancien.dernier.getTime() < OUBLI_MS ? ancien.echecs + 1 : 1;
  await prisma.echecConnexion.upsert({
    where: { email },
    update: { echecs, dernier: maintenant },
    create: { email, echecs, dernier: maintenant },
  });
}

export const optionsAuth: NextAuthOptions = {
  secret: process.env.AUTH_SECRET,
  session: { strategy: "jwt" },
  pages: { signIn: "/connexion" },
  providers: [
    Credentials({
      credentials: { email: {}, motDePasse: {} },
      async authorize(saisie) {
        const resultat = schemaConnexion.safeParse(saisie);
        if (!resultat.success) return null;
        const { email, motDePasse } = resultat.data;

        if (!(await base(autoriser("connexionIp", await adresseIp())))) throw new Error(RALENTI);
        const echec = await base(prisma.echecConnexion.findUnique({ where: { email } }));
        if (echec && Date.now() < echec.dernier.getTime() + attenteMs(echec.echecs)) throw new Error(RALENTI);

        const utilisateur = await base(prisma.utilisateur.findUnique({ where: { email } }));
        const correct = await compare(motDePasse, utilisateur?.motDePasseHache ?? HACHE_FACTICE);
        if (!utilisateur || !correct) {
          await base(noterEchec(email)); // aussi pour un e-mail inconnu : on ne révèle pas s'il existe
          return null;
        }
        await base(prisma.echecConnexion.deleteMany({ where: { email } }));
        // Dit seulement après le bon mot de passe : on ne révèle pas à un inconnu qu'un compte est suspendu
        if (utilisateur.suspendu) throw new Error(SUSPENDU);
        return { id: String(utilisateur.id), name: utilisateur.nom, versionSession: utilisateur.versionSession };
      },
    }),
  ],
  callbacks: {
    // À la connexion, la version de session du compte est copiée dans le cookie
    jwt({ token, user }) {
      if (user) token.versionSession = user.versionSession;
      return token;
    },
    // "sub" contient l'id renvoyé par authorize
    session({ session, token }) {
      return {
        expires: session.expires,
        user: { id: Number(token.sub), nom: token.name ?? "", versionSession: token.versionSession ?? -1 },
      };
    },
  },
};

export type UtilisateurConnecte = { id: number; nom: string; email: string; emailVerifie: boolean; estAdmin: boolean };

// Utilisateur connecté, ou null. À appeler dans chaque page ou action protégée.
// La version de session est relue dans la base : « se déconnecter partout » invalide tous les cookies existants.
// Un compte suspendu n'est plus connecté nulle part.
export const utilisateurConnecte = cache(async (): Promise<UtilisateurConnecte | null> => {
  const session = await getServerSession(optionsAuth);
  if (!session?.user) return null;
  const compte = await prisma.utilisateur.findUnique({
    where: { id: session.user.id },
    select: { nom: true, email: true, emailVerifie: true, versionSession: true, estAdmin: true, suspendu: true },
  });
  if (!compte || compte.suspendu || compte.versionSession !== session.user.versionSession) return null;
  return {
    id: session.user.id, nom: compte.nom, email: compte.email,
    emailVerifie: compte.emailVerifie !== null, estAdmin: compte.estAdmin,
  };
});
