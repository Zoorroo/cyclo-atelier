import type { Metadata } from "next";

import { ProductView } from "@/components/product-view";
import { loadCatalog, loadProduct } from "@/lib/catalog/load";

export async function generateStaticParams() {
  const products = await loadCatalog();
  return products.map((product) => ({ slug: product.slug }));
}

export async function generateMetadata({ params }: PageProps<"/produit/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const product = await loadProduct(slug);
  if (!product) return { title: "Vélo introuvable" };
  return {
    title: product.name,
    description: product.summary,
    alternates: { canonical: `/produit/${product.slug}` },
    openGraph: { title: product.name, description: product.summary },
  };
}

export default function ProductPage({ params }: PageProps<"/produit/[slug]">) {
  return <ProductView params={params} />;
}
