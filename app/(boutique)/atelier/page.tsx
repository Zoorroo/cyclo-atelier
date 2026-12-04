import type { Metadata } from "next";

import { checklistGroups } from "@/lib/catalog/checklist";
import { shop } from "@/lib/shop";

export const metadata: Metadata = {
  title: "Atelier et réparation",
  description: "Atelier de reconditionnement à Grenoble : 80 points de contrôle, garantie 2 ans, essai sur place.",
  alternates: { canonical: "/atelier" },
};

export default function WorkshopPage() {
  const groups = checklistGroups("aucune");
  return (
    <div className="mx-auto max-w-3xl px-4 py-12 md:px-12">
      <h1 className="font-display text-4xl font-extrabold tracking-tight">Atelier et réparation</h1>
      <p className="mt-4 leading-relaxed">
        Chaque vélo passe le même contrôle avant d'être mis en ligne. La liste fait {shop.checkpointCount} points, du cadre à l'essai routier. Sur un vélo électrique, l'essai est remplacé par le diagnostic batterie et moteur.
      </p>
      <dl className="mt-8 grid gap-4 text-sm sm:grid-cols-2">
        <div>
          <dt className="text-muted">Adresse</dt>
          <dd>
            {shop.street}
            <br />
            {shop.postcode} {shop.city}
          </dd>
        </div>
        <div>
          <dt className="text-muted">Ouverture</dt>
          <dd>{shop.hours}</dd>
        </div>
        <div>
          <dt className="text-muted">Téléphone</dt>
          <dd>
            <a className="underline underline-offset-4" href={shop.phoneHref}>
              {shop.phone}
            </a>
          </dd>
        </div>
        <div>
          <dt className="text-muted">E-mail</dt>
          <dd>
            <a className="underline underline-offset-4" href={`mailto:${shop.email}`}>
              {shop.email}
            </a>
          </dd>
        </div>
      </dl>
      <h2 className="mt-12 font-display text-2xl font-bold">Les familles de contrôle</h2>
      <ol className="mt-4 list-decimal space-y-2 pl-5 text-sm leading-relaxed">
        {groups.map((group) => (
          <li key={group.category}>
            <span className="font-medium">{group.category}</span> — {group.items.length} points
          </li>
        ))}
      </ol>
      <p className="mt-8 text-sm leading-relaxed text-muted">
        Les essais se prennent à l'atelier, sur rendez-vous au téléphone. Cette démo n'ouvre pas d'agenda.
      </p>
    </div>
  );
}
