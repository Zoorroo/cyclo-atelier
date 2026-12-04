import "server-only";

import { getEnv, isCatalogDemo } from "@/lib/env";
import { MockCatalogRepository } from "@/lib/catalog/mock-repository";
import type { CatalogRepository } from "@/lib/catalog/types";
import { WooCommerceClient } from "@/lib/catalog/woocommerce-client";
import { WooCommerceCatalogRepository } from "@/lib/catalog/woocommerce-repository";

const globalStore = globalThis as typeof globalThis & {
  __cycloMockRepository?: MockCatalogRepository;
};

export function getCatalogRepository(): CatalogRepository {
  const env = getEnv();
  if (isCatalogDemo(env)) {
    // Route handlers and server components can load this module twice.
    // The demo catalogue has to live on globalThis so a webhook and the next render share stock and orders.
    globalStore.__cycloMockRepository ??= new MockCatalogRepository();
    return globalStore.__cycloMockRepository;
  }
  return new WooCommerceCatalogRepository(
    new WooCommerceClient({
      baseUrl: env.woocommerceUrl ?? "",
      consumerKey: env.woocommerceConsumerKey ?? "",
      consumerSecret: env.woocommerceConsumerSecret ?? "",
    }),
  );
}
