import type { Product } from "@/lib/catalog/types";
import type { SearchQuery } from "@/lib/search/types";

export interface MeiliHit {
  id?: number | string;
}

let syncedKey = "";

export function invalidateMeiliSync(): void {
  syncedKey = "";
}

export function resetMeiliSyncForTests(): void {
  syncedKey = "";
}

export function meiliFilter(query: SearchQuery): string | undefined {
  const parts: string[] = [];
  if (query.usage) parts.push(`usage = "${query.usage}"`);
  if (query.size) parts.push(`size = "${query.size}"`);
  if (query.assistance) parts.push(`assistance = "${query.assistance}"`);
  if (query.condition) parts.push(`condition = "${query.condition}"`);
  if (query.pickup) parts.push(`pickup = "${query.pickup}"`);
  if (query.inStockOnly) parts.push("stock > 0");
  if (query.heightCm !== undefined) {
    parts.push(`riderHeightMin <= ${query.heightCm}`);
    parts.push(`riderHeightMax >= ${query.heightCm}`);
  }
  if (query.price === "-500") parts.push("priceCents < 50000");
  if (query.price === "500-1000") parts.push("priceCents 50000 TO 100000");
  if (query.price === "1000+") parts.push("priceCents > 100000");
  return parts.length > 0 ? parts.join(" AND ") : undefined;
}

export function meiliSort(query: SearchQuery): string[] {
  if (query.sort === "prix-asc") return ["priceCents:asc"];
  if (query.sort === "prix-desc") return ["priceCents:desc"];
  return ["revisedAt:desc"];
}

export function toMeiliDocument(product: Product): Record<string, unknown> {
  return {
    id: product.id,
    name: product.name,
    summary: product.summary,
    description: product.description,
    drivetrain: product.drivetrain,
    frameMaterial: product.frameMaterial,
    usage: product.usage,
    size: product.size,
    assistance: product.assistance,
    condition: product.condition,
    pickup: product.pickup,
    priceCents: product.priceCents,
    stock: product.stock,
    riderHeightMin: product.riderHeightMin,
    riderHeightMax: product.riderHeightMax,
    revisedAt: product.revisedAt,
  };
}

export function mapMeiliHits(hits: readonly MeiliHit[], products: readonly Product[]): Product[] {
  const byId = new Map(products.map((product) => [product.id, product]));
  const mapped: Product[] = [];
  for (const hit of hits) {
    const product = byId.get(Number(hit.id));
    if (product) mapped.push(product);
  }
  return mapped;
}

export async function searchWithMeilisearch(options: {
  host: string;
  apiKey: string;
  index: string;
  products: readonly Product[];
  query: SearchQuery;
  fetchImpl?: typeof fetch;
}): Promise<Product[]> {
  const fetchImpl = options.fetchImpl ?? fetch;
  const root = options.host.replace(/\/$/, "");
  const headers = {
    Authorization: `Bearer ${options.apiKey}`,
    "Content-Type": "application/json",
  };
  const key = options.products.map((product) => `${product.id}:${product.stock}:${product.priceCents}:${product.revisedAt}`).join("|");
  if (syncedKey !== key) {
    await fetchImpl(`${root}/indexes`, {
      method: "POST",
      headers,
      body: JSON.stringify({ uid: options.index, primaryKey: "id" }),
      signal: AbortSignal.timeout(4000),
    });
    await fetchImpl(`${root}/indexes/${encodeURIComponent(options.index)}/settings`, {
      method: "PATCH",
      headers,
      body: JSON.stringify({
        searchableAttributes: ["name", "summary", "description", "drivetrain", "frameMaterial"],
        filterableAttributes: ["usage", "size", "assistance", "condition", "pickup", "stock", "priceCents", "riderHeightMin", "riderHeightMax"],
        sortableAttributes: ["priceCents", "revisedAt"],
      }),
      signal: AbortSignal.timeout(4000),
    });
    const documents = await fetchImpl(`${root}/indexes/${encodeURIComponent(options.index)}/documents`, {
      method: "POST",
      headers,
      body: JSON.stringify(options.products.map(toMeiliDocument)),
      signal: AbortSignal.timeout(4000),
    });
    if (!documents.ok) throw new Error(`Meilisearch documents ${documents.status}`);
    syncedKey = key;
  }

  const filter = meiliFilter(options.query);
  const response = await fetchImpl(`${root}/indexes/${encodeURIComponent(options.index)}/search`, {
    method: "POST",
    headers,
    body: JSON.stringify({
      q: options.query.q ?? "",
      ...(filter ? { filter } : {}),
      sort: meiliSort(options.query),
      limit: 100,
    }),
    signal: AbortSignal.timeout(4000),
  });
  if (!response.ok) throw new Error(`Meilisearch search ${response.status}`);
  const payload = (await response.json()) as { hits?: MeiliHit[] };
  return mapMeiliHits(payload.hits ?? [], options.products);
}
