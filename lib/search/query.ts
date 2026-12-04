import "server-only";

import { loadCatalog } from "@/lib/catalog/load";
import { getCatalogRepository } from "@/lib/catalog/repository";
import { getEnv } from "@/lib/env";
import { filterAndSort } from "@/lib/search/filter";
import { searchWithMeilisearch } from "@/lib/search/meilisearch";
import type { Product } from "@/lib/catalog/types";
import type { SearchQuery } from "@/lib/search/types";

async function withLiveStock(products: Product[]): Promise<Product[]> {
  const live = await getCatalogRepository().listProducts();
  const stock = new Map(live.map((product) => [product.id, product.stock]));
  return products.map((product) => {
    const next = stock.get(product.id);
    return next === undefined || next === product.stock ? product : { ...product, stock: next };
  });
}

export async function queryCatalog(query: SearchQuery): Promise<Product[]> {
  const products = await withLiveStock(await loadCatalog());
  const env = getEnv();
  if (env.meilisearchHost && env.meilisearchApiKey) {
    try {
      return await searchWithMeilisearch({
        host: env.meilisearchHost,
        apiKey: env.meilisearchApiKey,
        index: env.meilisearchIndex,
        products,
        query,
      });
    } catch (error) {
      console.error("Meilisearch indisponible, recherche en mémoire utilisée.", error instanceof Error ? error.message : "erreur");
    }
  }
  return filterAndSort(products, query);
}
