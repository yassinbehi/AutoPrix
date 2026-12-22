// Connexion à la base, côté serveur seulement.
import "server-only";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "@/generated/prisma/client";

const global = globalThis as unknown as { prisma?: PrismaClient };

export const prisma =
  global.prisma ??
  new PrismaClient({ adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL }) });

// En développement, Next.js recharge les fichiers : on garde la même connexion.
if (process.env.NODE_ENV !== "production") global.prisma = prisma;
