import type { Metadata } from "next";
import { Suspense } from "react";

import { CatalogResults, CatalogSkeleton } from "@/components/catalog-results";

export const metadata: Metadata = {
  title: "Catalogue",
  description: "Vélos reconditionnés filtrés par usage, taille, assistance et stature.",
  alternates: { canonical: "/catalogue" },
};

export default function CataloguePage({ searchParams }: PageProps<"/catalogue">) {
  return (
    <div className="px-4 py-10 md:px-12">
      <h1 className="font-display text-4xl font-extrabold tracking-tight">Catalogue</h1>
      <p className="mt-3 max-w-2xl text-sm leading-relaxed text-muted">
        Filtrez par usage, taille de cadre ou stature. La recherche tourne en mémoire dans la démo, et passe par Meilisearch si l'index est configuré.
      </p>
      <div className="mt-8">
        <Suspense
          fallback={
            <>
              <p className="sr-only" role="status">
                Chargement du catalogue
              </p>
              <CatalogSkeleton />
            </>
          }
        >
          <CatalogResults searchParams={searchParams} />
        </Suspense>
      </div>
    </div>
  );
}
