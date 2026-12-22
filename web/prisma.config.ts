// Configuration de l'outil Prisma (migrations, Studio, seed). Le site, lui, se connecte dans lib/prisma.ts.
import "dotenv/config";
import { defineConfig } from "prisma/config";

export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: {
    path: "prisma/migrations",
    // react-server : autorise les fichiers protégés par "server-only", car ce script tourne côté serveur
    seed: "tsx --conditions=react-server prisma/seed.ts",
  },
  datasource: { url: process.env.DATABASE_URL },
});
