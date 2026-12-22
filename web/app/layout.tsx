import type { Metadata } from "next";
import localFont from "next/font/local";
import { EnTete } from "@/components/EnTete";
import { PiedDePage } from "@/components/PiedDePage";
import "./globals.css";

// Polices dans le projet (licence OFL) : le site se compile et s'affiche sans Internet.
const texte = localFont({
  variable: "--police-texte",
  src: [
    { path: "./polices/barlow-latin-400-normal.woff2", weight: "400" },
    { path: "./polices/barlow-latin-500-normal.woff2", weight: "500" },
    { path: "./polices/barlow-latin-600-normal.woff2", weight: "600" },
    { path: "./polices/barlow-latin-700-normal.woff2", weight: "700" },
  ],
});
const titre = localFont({
  variable: "--police-titre",
  src: [
    { path: "./polices/barlow-semi-condensed-latin-600-normal.woff2", weight: "600" },
    { path: "./polices/barlow-semi-condensed-latin-700-normal.woff2", weight: "700" },
  ],
});

export const metadata: Metadata = {
  title: { default: "AutoPrix", template: "%s | AutoPrix" },
  description: "Voitures d’occasion en Tunisie, avec un prix estimé par IA",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="fr" className={`${texte.variable} ${titre.variable} h-full antialiased`}>
      <body className="flex min-h-full flex-col font-sans">
        <a href="#contenu" className="bouton sr-only focus:not-sr-only focus:absolute focus:top-2 focus:left-2 focus:z-10">
          Aller au contenu
        </a>
        <EnTete />
        <div id="contenu" tabIndex={-1} className="flex-1 outline-none">
          {children}
        </div>
        <PiedDePage />
      </body>
    </html>
  );
}
