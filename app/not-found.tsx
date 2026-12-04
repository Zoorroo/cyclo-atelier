import Link from "next/link";

export default function NotFound() {
  return (
    <main id="contenu" className="mx-auto max-w-xl px-4 py-24">
      <h1 className="font-display text-4xl font-extrabold">Page introuvable</h1>
      <p className="mt-4">Ce chemin ne correspond à aucune page de l'atelier.</p>
      <Link href="/" className="mt-6 inline-block underline underline-offset-4">
        Retour à l'accueil
      </Link>
    </main>
  );
}
