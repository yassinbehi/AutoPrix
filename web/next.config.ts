import type { NextConfig } from "next";

const dev = process.env.NODE_ENV === "development";
// HSTS et passage forcé en HTTPS : seulement si le site est servi en HTTPS (sinon localhost:3000 casserait)
const https = process.env.NEXTAUTH_URL?.startsWith("https://") ?? false;

// Politique de sécurité du contenu, sans nonces (node_modules/next/dist/docs/app/guides/content-security-policy.md).
// 'unsafe-eval' : seulement en développement, pour le rechargement à chaud de Next.js.
const csp = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline'${dev ? " 'unsafe-eval'" : ""}`,
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' blob: data:", // blob: : aperçus des photos avant l'envoi
  "font-src 'self'",
  `connect-src 'self'${dev ? " ws:" : ""}`,
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'none'",
  ...(https ? ["upgrade-insecure-requests"] : []),
].join("; ");

const entetesSecurite = [
  { key: "Content-Security-Policy", value: csp },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" }, // les liens d'e-mail ne fuient pas vers d'autres sites
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), payment=()" },
  { key: "Cross-Origin-Opener-Policy", value: "same-origin" },
  ...(https ? [{ key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains" }] : []),
];

const nextConfig: NextConfig = {
  // Sécurité : sans cette ligne, "npm run dev" peut afficher les données des formulaires
  // (mots de passe compris) dans le terminal.
  logging: { serverFunctions: false },
  poweredByHeader: false,
  async headers() {
    return [{ source: "/(.*)", headers: entetesSecurite }];
  },
  // Les photos d'une annonce partent dans un seul envoi, déjà réduites par le navigateur (1 Mo par défaut)
  experimental: { serverActions: { bodySizeLimit: "10mb" } },
  // Compilation des styles Tailwind
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
