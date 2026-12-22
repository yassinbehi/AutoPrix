// Ajoute l'identifiant et la version de session de l'utilisateur à Auth.js.
import "next-auth";
import "next-auth/jwt";

declare module "next-auth" {
  interface Session {
    user: { id: number; nom: string; versionSession: number };
  }
  interface User {
    versionSession: number;
  }
}

declare module "next-auth/jwt" {
  interface JWT {
    versionSession?: number;
  }
}
