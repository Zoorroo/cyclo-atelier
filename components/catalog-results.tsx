import { ProductCard } from "@/components/product-card";
import { buttonSolid } from "@/components/button-styles";
import { ASSISTANCE_LABELS, CONDITION_LABELS, PICKUP_LABELS, PRICE_BANDS, USAGE_LABELS } from "@/lib/catalog/labels";
import { ASSISTANCES, CONDITIONS, FRAME_SIZES, PICKUPS, USAGES } from "@/lib/catalog/types";
import { FRAME_RANGES, recommendSize } from "@/lib/catalog/sizing";
import { plural } from "@/lib/format";
import { queryCatalog } from "@/lib/search/query";
import { parseSearchParams } from "@/lib/search/params";

export async function CatalogResults({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const query = parseSearchParams(await searchParams);
  const products = await queryCatalog(query);
  const advice = query.heightCm !== undefined ? recommendSize(query.heightCm) : null;

  return (
    <div className="grid gap-10 lg:grid-cols-[17rem_minmax(0,1fr)]">
      <form id="filtres" action="/catalogue" method="get" className="scroll-mt-24 space-y-4">
        <label className="block text-sm">
          <span className="font-medium">Recherche</span>
          <input
            name="q"
            defaultValue={query.q ?? ""}
            placeholder="Nom, transmission, cadre"
            className="mt-1 w-full rounded-xl border border-line bg-white px-3 py-2"
          />
        </label>
        <label className="block text-sm">
          <span className="font-medium">Usage</span>
          <select name="usage" defaultValue={query.usage ?? ""} className="mt-1 w-full rounded-xl border border-line bg-white px-3 py-2">
            <option value="">Tous</option>
            {USAGES.map((usage) => (
              <option key={usage} value={usage}>
                {USAGE_LABELS[usage]}
              </option>
            ))}
          </select>
        </label>
        <label className="block text-sm">
          <span className="font-medium">Taille de cadre</span>
          <select name="taille" defaultValue={query.size ?? ""} className="mt-1 w-full rounded-xl border border-line bg-white px-3 py-2">
            <option value="">Toutes</option>
            {FRAME_SIZES.map((size) => (
              <option key={size} value={size}>
                {FRAME_RANGES[size].label}
              </option>
            ))}
          </select>
        </label>
        <label className="block text-sm">
          <span className="font-medium">Votre taille en centimètres</span>
          <input
            name="taille_cm"
            type="number"
            inputMode="numeric"
            min={140}
            max={210}
            defaultValue={query.heightCm ?? ""}
            className="mt-1 w-full rounded-xl border border-line bg-white px-3 py-2"
          />
        </label>
        <label className="block text-sm">
          <span className="font-medium">Assistance</span>
          <select name="assistance" defaultValue={query.assistance ?? ""} className="mt-1 w-full rounded-xl border border-line bg-white px-3 py-2">
            <option value="">Toutes</option>
            {ASSISTANCES.map((assistance) => (
              <option key={assistance} value={assistance}>
                {ASSISTANCE_LABELS[assistance]}
              </option>
            ))}
          </select>
        </label>
        <label className="block text-sm">
          <span className="font-medium">État</span>
          <select name="etat" defaultValue={query.condition ?? ""} className="mt-1 w-full rounded-xl border border-line bg-white px-3 py-2">
            <option value="">Tous</option>
            {CONDITIONS.map((condition) => (
              <option key={condition} value={condition}>
                {CONDITION_LABELS[condition]}
              </option>
            ))}
          </select>
        </label>
        <label className="block text-sm">
          <span className="font-medium">Prix</span>
          <select name="prix" defaultValue={query.price ?? ""} className="mt-1 w-full rounded-xl border border-line bg-white px-3 py-2">
            <option value="">Tous</option>
            {PRICE_BANDS.map((band) => (
              <option key={band.value} value={band.value}>
                {band.label}
              </option>
            ))}
          </select>
        </label>
        <label className="block text-sm">
          <span className="font-medium">Retrait</span>
          <select name="retrait" defaultValue={query.pickup ?? ""} className="mt-1 w-full rounded-xl border border-line bg-white px-3 py-2">
            <option value="">Atelier ou livraison</option>
            {PICKUPS.map((pickup) => (
              <option key={pickup} value={pickup}>
                {PICKUP_LABELS[pickup]}
              </option>
            ))}
          </select>
        </label>
        <label className="flex min-h-11 items-center gap-2 text-sm">
          <input type="checkbox" name="dispo" value="1" defaultChecked={query.inStockOnly === true} />
          Uniquement disponibles
        </label>
        <label className="block text-sm">
          <span className="font-medium">Tri</span>
          <select name="tri" defaultValue={query.sort ?? "recent"} className="mt-1 w-full rounded-xl border border-line bg-white px-3 py-2">
            <option value="recent">Sortis de l'atelier</option>
            <option value="prix-asc">Prix croissant</option>
            <option value="prix-desc">Prix décroissant</option>
          </select>
        </label>
        <button type="submit" className={`${buttonSolid} w-full`}>
          Afficher les vélos
        </button>
      </form>
      <div>
        {query.heightError ? (
          <p role="alert" className="mb-4 text-sm">
            Indiquez une taille entre 140 et 210 cm.
          </p>
        ) : null}
        {advice ? (
          <p role="status" className="mb-4 text-sm">
            Pour {query.heightCm} cm, la taille conseillée est {FRAME_RANGES[advice].label}. Les vélos affichés couvrent votre taille : plusieurs cadres peuvent convenir.
          </p>
        ) : null}
        <p className="mb-5 text-sm text-muted">{plural(products.length, "vélo", "vélos")}</p>
        {products.length === 0 ? (
          <p>
            Aucun vélo ne correspond.{" "}
            <a className="underline underline-offset-4" href="/catalogue">
              Voir tout le catalogue
            </a>
            .
          </p>
        ) : (
          <ul className="grid grid-cols-2 gap-5 xl:grid-cols-3">
            {products.map((product) => (
              <li key={product.id}>
                <ProductCard product={product} heading="h2" />
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}

export function CatalogSkeleton() {
  return (
    <div aria-hidden="true" className="grid gap-10 lg:grid-cols-[17rem_minmax(0,1fr)]">
      <div className="h-96 rounded-2xl bg-white" />
      <div className="grid grid-cols-2 gap-5 xl:grid-cols-3">
        {Array.from({ length: 6 }, (_, index) => (
          <div key={index}>
            <div className="aspect-[5/4] rounded-[14px] bg-[#eceee8]" />
            <div className="mt-3 h-4 w-3/4 rounded bg-[#eceee8]" />
            <div className="mt-2 h-3 w-1/2 rounded bg-[#eceee8]" />
          </div>
        ))}
      </div>
    </div>
  );
}
