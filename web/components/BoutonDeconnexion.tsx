"use client";

import { signOut } from "next-auth/react";

export function BoutonDeconnexion({ className }: { className?: string }) {
  return (
    <button type="button" onClick={() => signOut({ callbackUrl: "/" })} className={className}>
      Déconnexion
    </button>
  );
}
