import type { Metadata } from "next";
import Link from "next/link";
import { cookies } from "next/headers";
import { Suspense } from "react";

import { buttonGhost, buttonSolid } from "@/components/button-styles";
import { CART_COOKIE, cartCount, decodeCart } from "@/lib/cart/codec";
import { getCatalogRepository } from "@/lib/catalog/repository";
import { quoteCart } from "@/lib/checkout/quote";
import { getEnv } from "@/lib/env";
import { formatPrice, plural } from "@/lib/format";

export const metadata: Metadata = {
  title: "Panier",
  robots: { index: false, follow: false },
};

async function CartBody({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const params = await searchParams;
  const cancelled = params.paiement === "annule";
  const jar = await cookies();
  const cart = decodeCart(jar.get(CART_COOKIE)?.value, getEnv().cartSecret);
  const products = await getCatalogRepository().listProducts();
  const quote = quoteCart(products, cart, "atelier");

  return (
    <div className="mx-auto max-w-3xl px-4 py-10 md:px-12">
      <h1 className="font-display text-4xl font-extrabold">Panier</h1>
      {cancelled ? (
        <p role="status" className="mt-4 text-sm">
          Le paiement a été annulé. Le vélo réservé est relâché quand la session Stripe expire.
        </p>
      ) : null}
      {!quote.ok ? (
        <p className="mt-6">
          {quote.code === "vide" ? "Votre panier est vide." : "Un vélo du panier n'est plus disponible."}{" "}
          <Link href="/catalogue" className="underline underline-offset-4">
            Retour au catalogue
          </Link>
        </p>
      ) : (
        <>
          <p className="mt-3 text-sm text-muted">{plural(cartCount(cart), "article", "articles")}</p>
          <ul className="mt-6 divide-y divide-line border-y border-line">
            {quote.lines.map((line) => {
              const product = products.find((item) => item.id === line.productId);
              return (
                <li key={line.productId} className="flex flex-col gap-3 py-4 sm:flex-row sm:items-center sm:justify-between">
                  <div>
                    <Link href={`/produit/${line.slug}`} className="font-medium underline underline-offset-4">
                      {line.name}
                    </Link>
                    <p className="text-sm tabular-nums text-muted">{formatPrice(line.unitCents)}</p>
                  </div>
                  <div className="flex flex-wrap items-center gap-3">
                    <form action="/api/panier" method="post" className="flex items-center gap-2">
                      <input type="hidden" name="intent" value="set" />
                      <input type="hidden" name="productId" value={line.productId} />
                      <input type="hidden" name="next" value="/panier" />
                      <label className="text-sm">
                        Quantité
                        <input
                          name="qty"
                          type="number"
                          min={1}
                          max={Math.min(product?.stock ?? 1, 5)}
                          defaultValue={line.qty}
                          className="ml-2 w-16 rounded-lg border border-line px-2 py-1"
                        />
                      </label>
                      <button type="submit" className={buttonGhost}>
                        Mettre à jour
                      </button>
                    </form>
                    <form action="/api/panier" method="post">
                      <input type="hidden" name="intent" value="remove" />
                      <input type="hidden" name="productId" value={line.productId} />
                      <input type="hidden" name="next" value="/panier" />
                      <button type="submit" className="min-h-11 text-sm underline underline-offset-4">
                        Retirer
                      </button>
                    </form>
                  </div>
                </li>
              );
            })}
          </ul>
          <p className="mt-6 text-lg font-semibold tabular-nums">Sous-total {formatPrice(quote.subtotalCents)}</p>
          <p className="mt-1 text-sm text-muted">Le retrait à l'atelier est offert. La livraison est à 19 €, calculée à l'étape suivante.</p>
          <Link href="/commande" className={`${buttonSolid} mt-6`}>
            Passer au paiement
          </Link>
        </>
      )}
    </div>
  );
}

export default function CartPage({ searchParams }: PageProps<"/panier">) {
  return (
    <Suspense fallback={<p className="px-4 py-16">Chargement du panier…</p>}>
      <CartBody searchParams={searchParams} />
    </Suspense>
  );
}
