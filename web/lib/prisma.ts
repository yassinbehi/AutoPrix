// Connexion à la base, côté serveur seulement.
import "server-only";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "@/generated/prisma/client";

const global = globalThis as unknown as { prisma?: PrismaClient };

// En ligne, Prisma Postgres fournit aussi une adresse « pooled », faite pour les nombreux processus de Vercel.
// Les migrations gardent DATABASE_URL, l'adresse directe (prisma.config.ts).
const connectionString = process.env.DATABASE_URL_POOLED || process.env.DATABASE_URL;

export const prisma = global.prisma ?? new PrismaClient({ adapter: new PrismaPg({ connectionString }) });

// En développement, Next.js recharge les fichiers : on garde la même connexion.
if (process.env.NODE_ENV !== "production") global.prisma = prisma;
