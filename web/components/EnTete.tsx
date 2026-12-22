import Link from "next/link";
import { BoutonDeconnexion } from "@/components/BoutonDeconnexion";
import { Logo } from "@/components/Logo";
import { utilisateurConnecte } from "@/lib/auth";

const LIEN = "inline-flex min-h-11 items-center px-1 font-medium sm:px-2 hover:underline underline-offset-4";

export async function EnTete() {
  const utilisateur = await utilisateurConnecte();
  return (
    <header className="bg-encre text-white">
      <div className="mx-auto flex w-full max-w-7xl flex-wrap items-center gap-x-2 gap-y-1 sm:gap-x-4 px-4 py-2.5 sm:px-6">
        <Link href="/" className="mr-auto rounded-md">
          <Logo />
        </Link>
        {/* Un seul bloc : sur téléphone, les liens passent ensemble à la ligne */}
        <nav aria-label="Principale" className="ml-auto flex items-center gap-x-2 sm:gap-x-4">
          {utilisateur ? (
            <>
              <span className="hidden max-w-60 truncate text-white/75 md:inline">Bonjour {utilisateur.nom}</span>
              <Link href="/mes-voitures" className={LIEN}>
                Mes voitures
              </Link>
              <Link href="/compte" className={LIEN}>
                Mon compte
              </Link>
              {utilisateur.estAdmin && (
                <Link href="/admin" className={LIEN}>
                  Admin
                </Link>
              )}
              <BoutonDeconnexion className={LIEN} />
            </>
          ) : (
            <Link href="/connexion" className={LIEN}>
              Se connecter
            </Link>
          )}
          <Link href="/annonces/nouvelle"
            className="inline-flex min-h-11 items-center rounded-md bg-white px-3 font-semibold sm:px-4 text-encre hover:bg-bleu-pale">
            Vendre<span className="hidden sm:inline">&nbsp;ma voiture</span>
          </Link>
        </nav>
      </div>
    </header>
  );
}
