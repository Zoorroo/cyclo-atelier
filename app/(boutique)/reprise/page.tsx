import type { Metadata } from "next";
import { Suspense } from "react";

import { buttonSolid } from "@/components/button-styles";
import { ASSISTANCE_LABELS, CONDITION_LABELS, USAGE_LABELS } from "@/lib/catalog/labels";
import { ASSISTANCES, CONDITIONS, USAGES } from "@/lib/catalog/types";
import { formatPrice } from "@/lib/format";
import { parseTradeInParams } from "@/lib/reprise";

export const metadata: Metadata = {
  title: "Reprise",
  description: "Estimation indicative de reprise d'un vélo, sans engagement.",
  alternates: { canonical: "/reprise" },
};

async function Estimate({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const estimate = parseTradeInParams(await searchParams);
  if (!estimate) return null;
  return (
    <p role="status" className="mt-6 rounded-2xl bg-white px-4 py-4 text-sm leading-relaxed">
      Fourchette indicative : {formatPrice(estimate.minCents)} – {formatPrice(estimate.maxCents)}. Ce n'est pas une offre. L'atelier confirme après avoir vu le vélo.
    </p>
  );
}

export default function TradeInPage({ searchParams }: PageProps<"/reprise">) {
  return (
    <div className="mx-auto max-w-xl px-4 py-12 md:px-12">
      <h1 className="font-display text-4xl font-extrabold tracking-tight">Faire reprendre le mien</h1>
      <p className="mt-4 text-sm leading-relaxed">
        Une fourchette à partir de l'usage, de l'état et de l'âge. Aucun rendez-vous n'est créé : c'est un calcul local, pour montrer le formulaire.
      </p>
      <Suspense fallback={null}>
        <Estimate searchParams={searchParams} />
      </Suspense>
      <form action="/reprise" method="get" className="mt-8 grid gap-4">
        <label className="text-sm">
          Usage
          <select name="usage" defaultValue="ville" className="mt-1 w-full rounded-xl border border-line bg-white px-3 py-2">
            {USAGES.map((usage) => (
              <option key={usage} value={usage}>
                {USAGE_LABELS[usage]}
              </option>
            ))}
          </select>
        </label>
        <label className="text-sm">
          État
          <select name="etat" defaultValue="tres-bon" className="mt-1 w-full rounded-xl border border-line bg-white px-3 py-2">
            {CONDITIONS.map((condition) => (
              <option key={condition} value={condition}>
                {CONDITION_LABELS[condition]}
              </option>
            ))}
          </select>
        </label>
        <label className="text-sm">
          Assistance
          <select name="assistance" defaultValue="aucune" className="mt-1 w-full rounded-xl border border-line bg-white px-3 py-2">
            {ASSISTANCES.map((assistance) => (
              <option key={assistance} value={assistance}>
                {ASSISTANCE_LABELS[assistance]}
              </option>
            ))}
          </select>
        </label>
        <label className="text-sm">
          Âge du vélo (années)
          <input name="annees" type="number" min={0} max={30} defaultValue={4} required className="mt-1 w-full rounded-xl border border-line bg-white px-3 py-2" />
        </label>
        <button type="submit" className={buttonSolid}>
          Estimer la reprise
        </button>
      </form>
    </div>
  );
}
