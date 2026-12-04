"use client";

export default function ErrorPage({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <main id="contenu" className="mx-auto max-w-xl px-4 py-24">
      <h1 className="font-display text-4xl font-extrabold">Une erreur est survenue.</h1>
      <p className="mt-4">La page n'a pas pu s'afficher. Vous pouvez réessayer.</p>
      <button type="button" onClick={() => reset()} className="mt-6 inline-flex min-h-11 items-center rounded-full bg-accent px-5 py-3 font-semibold text-white">
        Réessayer
      </button>
    </main>
  );
}
