import type { Metadata } from "next";
import Link from "next/link";
import { cookies } from "next/headers";
import { Suspense } from "react";

import { buttonSolid } from "@/components/button-styles";
import { CART_COOKIE, decodeCart } from "@/lib/cart/codec";
import { DELIVERY_CENTS } from "@/lib/catalog/shipping";
import { getCatalogRepository } from "@/lib/catalog/repository";
import { quoteCart } from "@/lib/checkout/quote";
import { getEnv, isStripeEnabled } from "@/lib/env";
import { formatPrice } from "@/lib/format";

export const metadata: Metadata = {
  title: "Commande",
  robots: { index: false, follow: false },
};

const ERRORS: Record<string, string> = {
  email: "Indiquez une adresse e-mail valide.",
  adresse: "Pour une livraison, l'adresse, le code postal et la ville sont requis.",
  validation: "Le formulaire est incomplet.",
  stock: "Un vélo n'est plus disponible dans la quantité demandée.",
  introuvable: "Un vélo du panier a quitté le catalogue.",
  vide: "Votre panier est vide.",
  paiement: "Le paiement n'a pas pu être ouvert. La réservation a été annulée.",
  spam: "Le formulaire n'a pas été accepté.",
};

async function CheckoutBody({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const params = await searchParams;
  const errorKey = typeof params.erreur === "string" ? params.erreur : undefined;
  const jar = await cookies();
  const cart = decodeCart(jar.get(CART_COOKIE)?.value, getEnv().cartSecret);
  const products = await getCatalogRepository().listProducts();
  const quote = quoteCart(products, cart, "atelier");
  const stripe = isStripeEnabled(getEnv());

  return (
    <div className="mx-auto max-w-3xl px-4 py-10 md:px-12">
      <h1 className="font-display text-4xl font-extrabold">Commande</h1>
      {errorKey && ERRORS[errorKey] ? (
        <p role="alert" className="mt-4 text-sm">
          {ERRORS[errorKey]}
        </p>
      ) : null}
      {!quote.ok ? (
        <p className="mt-6">
          Rien à commander. <Link href="/catalogue" className="underline underline-offset-4">Voir le catalogue</Link>
        </p>
      ) : (
        <form action="/api/checkout" method="post" className="mt-8 grid gap-4">
          <p className="text-sm">
            Sous-total {formatPrice(quote.subtotalCents)}. Retrait atelier : 0 €. Livraison : {formatPrice(DELIVERY_CENTS)}.
          </p>
          <div className="grid gap-4 sm:grid-cols-2">
            <label className="text-sm">
              Prénom
              <input name="prenom" required autoComplete="given-name" className="mt-1 w-full rounded-xl border border-line px-3 py-2" />
            </label>
            <label className="text-sm">
              Nom
              <input name="nom" required autoComplete="family-name" className="mt-1 w-full rounded-xl border border-line px-3 py-2" />
            </label>
          </div>
          <label className="text-sm">
            E-mail
            <input name="email" type="email" required autoComplete="email" className="mt-1 w-full rounded-xl border border-line px-3 py-2" />
          </label>
          <label className="text-sm">
            Téléphone <span className="text-muted">(facultatif)</span>
            <input name="telephone" type="tel" autoComplete="tel" className="mt-1 w-full rounded-xl border border-line px-3 py-2" />
          </label>
          <fieldset className="space-y-2">
            <legend className="text-sm font-medium">Retrait</legend>
            <label className="flex min-h-11 items-center gap-2 text-sm">
              <input type="radio" name="retrait" value="atelier" defaultChecked /> Retrait à l'atelier — 0 €
            </label>
            <label className="flex min-h-11 items-center gap-2 text-sm">
              <input type="radio" name="retrait" value="livraison" /> Livraison — {formatPrice(DELIVERY_CENTS)}
            </label>
          </fieldset>
          <label className="text-sm">
            Adresse <span className="text-muted">(obligatoire pour la livraison)</span>
            <input name="adresse" autoComplete="street-address" className="mt-1 w-full rounded-xl border border-line px-3 py-2" />
          </label>
          <div className="grid gap-4 sm:grid-cols-2">
            <label className="text-sm">
              Code postal
              <input name="codePostal" autoComplete="postal-code" inputMode="numeric" className="mt-1 w-full rounded-xl border border-line px-3 py-2" />
            </label>
            <label className="text-sm">
              Ville
              <input name="ville" autoComplete="address-level2" className="mt-1 w-full rounded-xl border border-line px-3 py-2" />
            </label>
          </div>
          <div className="absolute -left-[9999px]" aria-hidden="true">
            <label>
              Site web
              <input name="website" tabIndex={-1} autoComplete="off" />
            </label>
          </div>
          <p className="text-sm text-muted">
            {stripe
              ? "Vous serez redirigé vers Stripe Checkout en mode test. La commande est créée dans WooCommerce."
              : "Mode démo : aucune carte n'est débitée. La commande est enregistrée dans l'adaptateur WooCommerce fictif et marquée payée."}
          </p>
          <button type="submit" className={buttonSolid}>
            {stripe ? "Payer par carte" : "Confirmer la commande (mode démo)"}
          </button>
        </form>
      )}
    </div>
  );
}

export default function CheckoutPage({ searchParams }: PageProps<"/commande">) {
  return (
    <Suspense fallback={<p className="px-4 py-16">Chargement de la commande…</p>}>
      <CheckoutBody searchParams={searchParams} />
    </Suspense>
  );
}
