import type { MetadataRoute } from "next";

import { loadCatalog } from "@/lib/catalog/load";
import { getEnv } from "@/lib/env";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const products = await loadCatalog();
  const base = getEnv().siteUrl;
  const staticPaths = ["", "/catalogue", "/architecture", "/atelier", "/reprise", "/compte", "/mentions-legales"];
  return [
    ...staticPaths.map((path) => ({
      url: `${base}${path || "/"}`,
      changeFrequency: "weekly" as const,
      priority: path === "" ? 1 : 0.7,
    })),
    ...products.map((product) => ({
      url: `${base}/produit/${product.slug}`,
      changeFrequency: "weekly" as const,
      priority: 0.6,
      lastModified: product.revisedAt,
    })),
  ];
}
