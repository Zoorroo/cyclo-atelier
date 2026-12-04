import "server-only";

import { cacheLife, cacheTag } from "next/cache";

import { getCatalogRepository } from "@/lib/catalog/repository";
import type { Product } from "@/lib/catalog/types";

export async function loadCatalog(): Promise<Product[]> {
  "use cache";
  cacheLife("hours");
  cacheTag("products");
  return getCatalogRepository().listProducts();
}

export async function loadProduct(slug: string): Promise<Product | null> {
  "use cache";
  cacheLife("hours");
  cacheTag("products", `product:${slug}`);
  return getCatalogRepository().getProductBySlug(slug);
}
