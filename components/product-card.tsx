import Link from "next/link";

import { BikeArt } from "@/components/bike-art";
import { GradeBadge } from "@/components/grade-badge";
import { sizeShort } from "@/lib/catalog/labels";
import type { Product } from "@/lib/catalog/types";
import { formatPrice } from "@/lib/format";

export function ProductCard({ product, heading = "h3" }: { product: Product; heading?: "h2" | "h3" }) {
  const Title = heading;
  return (
    <article>
      <Link href={`/produit/${product.slug}`} className="group block rounded-[14px] focus-visible:outline-offset-4">
        <div className="aspect-[5/4] overflow-hidden rounded-[14px]">
          <BikeArt color={product.color} background={product.background} className="h-full w-full" />
        </div>
        <Title className="mt-3 text-base font-semibold">{product.name}</Title>
        <p className="text-sm text-muted">
          Taille {sizeShort(product.size)} · {product.cardDetail}
        </p>
        <p className="mt-1.5">
          <GradeBadge condition={product.condition} />
        </p>
        <p className="mt-2 text-sm tabular-nums">{formatPrice(product.priceCents)}</p>
        {product.stock === 0 ? <p className="mt-1 text-sm">Vendu</p> : null}
      </Link>
    </article>
  );
}
