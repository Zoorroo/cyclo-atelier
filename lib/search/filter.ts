import type { Product } from "@/lib/catalog/types";
import { heightFits } from "@/lib/catalog/sizing";
import type { SearchQuery, SortKey } from "@/lib/search/types";

function normalize(value: string): string {
  return value.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase();
}

function priceMatches(cents: number, band: NonNullable<SearchQuery["price"]>): boolean {
  if (band === "-500") return cents < 50_000;
  if (band === "500-1000") return cents >= 50_000 && cents <= 100_000;
  return cents > 100_000;
}

export function matchesQuery(product: Product, query: SearchQuery): boolean {
  if (query.usage && product.usage !== query.usage) return false;
  if (query.size && product.size !== query.size) return false;
  if (query.assistance && product.assistance !== query.assistance) return false;
  if (query.condition && product.condition !== query.condition) return false;
  if (query.pickup && !product.pickup.includes(query.pickup)) return false;
  if (query.inStockOnly && product.stock <= 0) return false;
  if (query.price && !priceMatches(product.priceCents, query.price)) return false;
  if (query.heightCm !== undefined && !heightFits(product.riderHeightMin, product.riderHeightMax, query.heightCm)) {
    return false;
  }
  if (query.q) {
    const haystack = normalize(
      [product.name, product.summary, product.description, product.drivetrain, product.frameMaterial, product.cardDetail].join(" "),
    );
    if (!haystack.includes(normalize(query.q))) return false;
  }
  return true;
}

export function sortProducts(products: readonly Product[], sort: SortKey = "recent"): Product[] {
  const copy = [...products];
  copy.sort((a, b) => {
    if (sort === "prix-asc" && a.priceCents !== b.priceCents) return a.priceCents - b.priceCents;
    if (sort === "prix-desc" && a.priceCents !== b.priceCents) return b.priceCents - a.priceCents;
    if (a.revisedAt !== b.revisedAt) return a.revisedAt < b.revisedAt ? 1 : -1;
    return b.id - a.id;
  });
  return copy;
}

export function filterAndSort(products: readonly Product[], query: SearchQuery): Product[] {
  return sortProducts(
    products.filter((product) => matchesQuery(product, query)),
    query.sort ?? "recent",
  );
}
