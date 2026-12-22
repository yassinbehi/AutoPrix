"use client";

// Affichée si une page échoue, par exemple quand la base de données est arrêtée.
export default function PageErreur({ retry }: { error: unknown; retry: () => void }) {
  return (
    <main className="mx-auto w-full max-w-md px-4 py-16 text-center">
      <h1 className="font-titre text-3xl font-bold">La page n’a pas pu s’afficher</h1>
      <p className="mt-3 text-gris">Les annonces sont momentanément inaccessibles. Réessayez dans un instant.</p>
      <button type="button" onClick={() => retry()} className="bouton mt-6">Réessayer</button>
    </main>
  );
}
