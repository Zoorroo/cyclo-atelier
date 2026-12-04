import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Compte",
  description: "Les comptes clients restent dans WooCommerce. Cette vitrine ne recrée pas d'espace connecté.",
  alternates: { canonical: "/compte" },
};

export default function AccountPage() {
  return (
    <div className="mx-auto max-w-2xl px-4 py-12 md:px-12">
      <h1 className="font-display text-4xl font-extrabold tracking-tight">Compte</h1>
      <p className="mt-4 leading-relaxed">
        Les comptes, adresses et historiques restent dans WooCommerce. La vitrine ne recrée pas de mot de passe ni de session client : un faux espace connecté n'apporterait rien à la démonstration.
      </p>
      <p className="mt-4 leading-relaxed">
        Après un paiement, la confirmation tient lieu de reçu pour cette session. L'atelier répond aux questions de suivi.
      </p>
      <p className="mt-6">
        <Link href="/atelier" className="underline underline-offset-4">
          Coordonnées de l'atelier
        </Link>
      </p>
    </div>
  );
}
