// Administration : réservée aux comptes estAdmin (npm run admin). Les autres reçoivent « page introuvable ».
import type { Metadata } from "next";
import { exigerAdmin } from "@/lib/admin";
import { NavAdmin } from "./NavAdmin";

export const metadata: Metadata = {
  title: { default: "Administration", template: "%s | Administration AutoPrix" },
  robots: { index: false, follow: false },
};

export default async function LayoutAdmin({ children }: LayoutProps<"/admin">) {
  const admin = await exigerAdmin();
  return (
    <main className="mx-auto w-full max-w-7xl px-4 py-8 sm:px-6">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h1 className="font-titre text-3xl font-bold sm:text-4xl">Administration</h1>
        <p className="text-sm text-gris">Connecté en tant que {admin.email}. Chaque action est inscrite au journal.</p>
      </div>
      <NavAdmin />
      <div className="mt-6">{children}</div>
    </main>
  );
}
