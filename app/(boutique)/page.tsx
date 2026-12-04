import Link from "next/link";

import { BikeArt } from "@/components/bike-art";
import { buttonDarkGhost, buttonSolid } from "@/components/button-styles";
import { Finder } from "@/components/finder";
import { JsonLd } from "@/components/json-ld";
import { ProductCard } from "@/components/product-card";
import { loadCatalog } from "@/lib/catalog/load";
import { filterAndSort } from "@/lib/search/filter";
import { plural } from "@/lib/format";
import { getEnv } from "@/lib/env";
import { shop } from "@/lib/shop";

export default async function HomePage() {
  const products = await loadCatalog();
  const featured = [...products].sort((a, b) => (a.revisedAt < b.revisedAt ? 1 : -1)).slice(0, 4);
  const matches = filterAndSort(products, { usage: "ville", size: "M", assistance: "electrique" });
  const site = getEnv().siteUrl;

  return (
    <>
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "SportingGoodsStore",
          name: shop.name,
          url: site,
          image: `${site}/icon.svg`,
          telephone: shop.phoneHref.replace("tel:", ""),
          email: shop.email,
          address: {
            "@type": "PostalAddress",
            streetAddress: shop.street,
            postalCode: shop.postcode,
            addressLocality: shop.city,
            addressCountry: shop.country,
          },
        }}
      />
      <section className="mx-4 overflow-hidden rounded-[22px] bg-hero text-hero-text md:mx-12 md:grid md:grid-cols-2">
        <div className="flex flex-col justify-center gap-6 px-6 py-10 md:px-14 md:py-16">
          <h1 className="font-display text-[2.5rem] leading-[0.98] font-extrabold tracking-[-0.02em] md:text-[4.125rem]">
            Des vélos reconditionnés qui roulent comme neufs.
          </h1>
          <p className="max-w-[26rem] text-[17px] leading-relaxed text-hero-muted">
            Contrôlés en 80 points dans notre atelier de Grenoble, garantis 2 ans, essayables en boutique ou livrés prêts à rouler.
          </p>
          <div className="flex flex-wrap gap-3">
            <a className={buttonSolid} href="#trouver">
              Trouver mon vélo
            </a>
            <Link className={buttonDarkGhost} href="/reprise">
              Faire reprendre le mien
            </Link>
          </div>
        </div>
        <BikeArt color="#E4572E" background="#2a382f" className="min-h-[230px]" />
      </section>
      <Finder countLabel={`Voir ${plural(matches.length, "vélo", "vélos")}`} />
      <section className="px-4 py-14 md:px-12">
        <h2 className="font-display text-3xl font-bold">Sortis de l'atelier cette semaine</h2>
        <ul className="mt-6 grid grid-cols-2 gap-5 lg:grid-cols-4">
          {featured.map((product) => (
            <li key={product.id}>
              <ProductCard product={product} />
            </li>
          ))}
        </ul>
        <ul className="mt-10 flex flex-wrap gap-x-8 gap-y-2 text-sm text-muted">
          <li>80 points de contrôle</li>
          <li>Garantie atelier 2 ans</li>
          <li>Essai à Grenoble ou livraison prête à rouler</li>
        </ul>
      </section>
    </>
  );
}
