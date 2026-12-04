import type { Metadata } from "next";

import { shop } from "@/lib/shop";

export const metadata: Metadata = {
  title: "Mentions légales",
  description: "Mentions du projet de démonstration cyclo.atelier.",
  alternates: { canonical: "/mentions-legales" },
};

export default function LegalPage() {
  return (
    <div className="mx-auto max-w-2xl px-4 py-12 md:px-12">
      <h1 className="font-display text-4xl font-extrabold tracking-tight">Mentions légales</h1>
      <div className="mt-6 space-y-4 text-sm leading-relaxed">
        <p>
          {shop.name} est un atelier fictif, créé pour un projet de portfolio. Aucune société n'est immatriculée sous ce nom ici, aucun vélo n'est vendu, et les prix ne constituent pas une offre.
        </p>
        <p>
          Éditeur de la démo : projet étudiant « refonte headless ». Contact affiché : {shop.email}, adresse fictive {shop.street}, {shop.postcode} {shop.city}.
        </p>
        <p>
          Le panier est stocké dans un cookie technique signé, limité au navigateur. Il n'y a pas de cookie publicitaire. Les champs de commande restent dans la mémoire du processus de démonstration, ou sont envoyés à WooCommerce et Stripe uniquement si ces services sont configurés.
        </p>
        <p>Hébergement visé : Vercel. Le dépôt peut aussi tourner en local avec `npm run dev`, sans compte externe.</p>
      </div>
    </div>
  );
}
