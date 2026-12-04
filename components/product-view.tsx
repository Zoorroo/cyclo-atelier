import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";

import { buttonSolid } from "@/components/button-styles";
import { GradeBadge } from "@/components/grade-badge";
import { JsonLd } from "@/components/json-ld";
import { ASSISTANCE_LABELS, CONDITION_LABELS, REVISION_STATUS_LABELS, USAGE_LABELS, sizeShort } from "@/lib/catalog/labels";
import { loadProduct } from "@/lib/catalog/load";
import { checklistGroups } from "@/lib/catalog/checklist";
import { FRAME_RANGES } from "@/lib/catalog/sizing";
import { getEnv } from "@/lib/env";
import { formatDate, formatPrice } from "@/lib/format";
import { shop } from "@/lib/shop";

export async function ProductView({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const product = await loadProduct(slug);
  if (!product) notFound();
  const site = getEnv().siteUrl;
  const groups = checklistGroups(product.assistance);
  const replaced = product.checklist.filter((item) => item.status === "remplace").length;
  const stockLabel =
    product.stock === 0 ? "Vendu — en attente d'une prochaine révision" : product.stock === 1 ? "Pièce unique — en atelier" : `${product.stock} exemplaires en atelier`;

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: product.name,
    description: product.description,
    sku: `CA-${product.id}`,
    image: `${site}/illustrations/${product.slug}`,
    brand: { "@type": "Brand", name: shop.name },
    category: USAGE_LABELS[product.usage],
    offers: {
      "@type": "Offer",
      url: `${site}/produit/${product.slug}`,
      priceCurrency: "EUR",
      price: (product.priceCents / 100).toFixed(2),
      availability: product.stock > 0 ? "https://schema.org/InStock" : "https://schema.org/OutOfStock",
      itemCondition: "https://schema.org/RefurbishedCondition",
      seller: { "@type": "SportingGoodsStore", name: shop.name },
    },
  };

  return (
    <article className="mx-auto max-w-6xl px-4 py-10 md:px-12">
      <JsonLd data={jsonLd} />
      <nav aria-label="Fil d'Ariane" className="text-sm text-muted">
        <Link href="/" className="underline underline-offset-4">
          Accueil
        </Link>
        <span aria-hidden="true"> / </span>
        <Link href="/catalogue" className="underline underline-offset-4">
          Catalogue
        </Link>
        <span aria-hidden="true"> / </span>
        <span className="text-ink">{product.name}</span>
      </nav>
      <div className="mt-6 grid items-start gap-10 md:grid-cols-2">
        <div className="order-1 md:order-2">
          <p className="text-sm text-muted">
            {USAGE_LABELS[product.usage]} · taille {sizeShort(product.size)}
          </p>
          <h1 className="mt-2 font-display text-4xl font-extrabold tracking-tight md:text-5xl">{product.name}</h1>
          <p className="mt-4">
            <GradeBadge condition={product.condition} />
          </p>
          <p className="mt-4 font-display text-3xl font-bold tabular-nums">{formatPrice(product.priceCents)}</p>
          {product.newPriceCents ? (
            <p className="mt-1 text-sm text-muted">Prix neuf constaté environ {formatPrice(product.newPriceCents)}, à titre indicatif.</p>
          ) : null}
          <p className="mt-3 text-sm">{stockLabel}</p>
          <p className="mt-4 max-w-prose leading-relaxed">{product.description}</p>
          <dl className="mt-6 grid grid-cols-2 gap-x-4 gap-y-3 text-sm">
            <div>
              <dt className="text-muted">Cadre</dt>
              <dd>{product.frameMaterial}</dd>
            </div>
            <div>
              <dt className="text-muted">Transmission</dt>
              <dd>{product.drivetrain}</dd>
            </div>
            <div>
              <dt className="text-muted">Freinage</dt>
              <dd>{product.brakeType}</dd>
            </div>
            <div>
              <dt className="text-muted">Roues</dt>
              <dd>{product.wheelSize}</dd>
            </div>
            <div>
              <dt className="text-muted">Assistance</dt>
              <dd>{ASSISTANCE_LABELS[product.assistance]}</dd>
            </div>
            <div>
              <dt className="text-muted">Révisé le</dt>
              <dd>{formatDate(product.revisedAt)}</dd>
            </div>
          </dl>
          {product.stock > 0 ? (
            <form action="/api/panier" method="post" className="mt-6 flex flex-wrap items-end gap-3">
              <input type="hidden" name="intent" value="add" />
              <input type="hidden" name="productId" value={product.id} />
              <label className="text-sm">
                Quantité
                <input
                  name="qty"
                  type="number"
                  min={1}
                  max={Math.min(product.stock, 5)}
                  defaultValue={1}
                  className="mt-1 block w-24 rounded-xl border border-line bg-white px-3 py-2"
                />
              </label>
              <button type="submit" className={buttonSolid}>
                Ajouter au panier
              </button>
            </form>
          ) : (
            <p className="mt-6 max-w-prose text-sm">Ce vélo est vendu. La fiche reste en ligne le temps qu'un cadre semblable sorte de l'atelier.</p>
          )}
        </div>
        <div className="order-2 aspect-[500/360] overflow-hidden rounded-[22px] md:order-1">
          <Image
            src={`/illustrations/${product.slug}`}
            alt={`Schéma du ${product.name}`}
            width={500}
            height={360}
            unoptimized
            sizes="(min-width: 768px) 50vw, 100vw"
            className="h-full w-full object-cover"
          />
        </div>
      </div>

      <section id="tailles" className="mt-16 scroll-mt-24">
        <h2 className="font-display text-3xl font-bold">Guide des tailles</h2>
        <p className="mt-3 max-w-prose text-sm leading-relaxed text-muted">
          Ce {product.name.toLowerCase()} correspond à une taille {FRAME_RANGES[product.size].label}. Les plages se chevauchent : un essayage à l'atelier tranche mieux qu'un tableau.
        </p>
        <table className="mt-4 w-full max-w-xl text-left text-sm">
          <caption className="sr-only">Correspondance taille de cadre et stature</caption>
          <thead>
            <tr className="border-b border-line text-muted">
              <th scope="col" className="py-2 font-medium">Taille</th>
              <th scope="col" className="py-2 font-medium">Stature</th>
            </tr>
          </thead>
          <tbody>
            {Object.entries(FRAME_RANGES).map(([size, range]) => (
              <tr key={size} className={size === product.size ? "bg-grade/60" : undefined}>
                <th scope="row" className="py-2 font-medium">
                  {size === "TU" ? "Unique" : size}
                  {size === product.size ? " — ce vélo" : ""}
                </th>
                <td className="py-2">{range.label}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>

      <section className="mt-16">
        <h2 className="font-display text-3xl font-bold">Contrôle des 80 points</h2>
        <p className="mt-3 max-w-prose text-sm leading-relaxed">
          {replaced} élément{replaced > 1 ? "s" : ""} remplacé{replaced > 1 ? "s" : ""}, le reste contrôlé ou réglé. État annoncé : {CONDITION_LABELS[product.condition]}.
        </p>
        <div className="mt-4 divide-y divide-line rounded-2xl border border-line bg-white">
          {groups.map((group, index) => {
            const items = product.checklist.filter((item) => item.category === group.category);
            return (
              <details key={group.category} open={index === 0} className="px-4 py-3">
                <summary className="flex min-h-11 cursor-pointer items-center justify-between gap-4 font-medium">
                  {group.category}
                  <span className="text-sm font-normal text-muted">{items.length} points</span>
                </summary>
                <ul className="mt-3 space-y-2 pb-2 text-sm">
                  {items.map((item) => (
                    <li key={item.label} className="flex justify-between gap-4">
                      <span>{item.label}</span>
                      <span className="shrink-0 text-muted">{REVISION_STATUS_LABELS[item.status]}</span>
                    </li>
                  ))}
                </ul>
              </details>
            );
          })}
        </div>
      </section>
    </article>
  );
}
