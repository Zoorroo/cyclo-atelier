import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";

import { PICKUP_LABELS } from "@/lib/catalog/labels";
import { getCatalogRepository } from "@/lib/catalog/repository";
import { getEnv, isStripeEnabled } from "@/lib/env";
import { formatPrice } from "@/lib/format";
import { safeEqual } from "@/lib/security/signature";
import type { Order } from "@/lib/catalog/types";

export const metadata: Metadata = {
  title: "Commande confirmée",
  robots: { index: false, follow: false },
};

function first(value: string | string[] | undefined): string | undefined {
  return Array.isArray(value) ? value[0] : value;
}

async function orderFromSession(sessionId: string): Promise<Order | null> {
  const env = getEnv();
  if (!env.stripeSecretKey) return null;
  const { default: Stripe } = await import("stripe");
  const stripe = new Stripe(env.stripeSecretKey);
  const session = await stripe.checkout.sessions.retrieve(sessionId);
  const orderId = Number(session.metadata?.orderId);
  if (!Number.isInteger(orderId)) return null;
  const repository = getCatalogRepository();
  if (session.payment_status === "paid") await repository.markOrderPaid(orderId, session.id);
  return repository.getOrder(orderId);
}

async function Confirmation({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const params = await searchParams;
  const sessionId = first(params.session_id);
  const token = first(params.jeton);
  const orderId = Number(first(params.commande));
  let order: Order | null = null;
  if (sessionId) order = await orderFromSession(sessionId);
  else if (Number.isInteger(orderId) && token) {
    const found = await getCatalogRepository().getOrder(orderId);
    if (found && safeEqual(found.accessToken, token)) order = found;
  }

  if (!order) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-16">
        <h1 className="font-display text-4xl font-extrabold">Commande introuvable</h1>
        <p className="mt-4">Le lien de confirmation est incomplet ou a expiré.</p>
        <Link href="/catalogue" className="mt-6 inline-block underline underline-offset-4">
          Retour au catalogue
        </Link>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-2xl px-4 py-16">
      <p className="text-sm text-muted">Commande {order.number}</p>
      <h1 className="mt-2 font-display text-4xl font-extrabold">Merci {order.firstName}.</h1>
      <p className="mt-4 leading-relaxed">
        {order.payment === "demo"
          ? "Paiement simulé. La commande est marquée payée dans l'adaptateur de démonstration."
          : order.status === "processing"
            ? "Paiement Stripe confirmé. La commande est passée en traitement dans WooCommerce."
            : "Paiement en attente de confirmation Stripe."}
      </p>
      <p className="mt-2 text-sm">{PICKUP_LABELS[order.fulfillment]} · un e-mail de suivi partirait vers {order.email}.</p>
      <ul className="mt-6 divide-y divide-line border-y border-line">
        {order.lines.map((line) => (
          <li key={line.productId} className="flex justify-between gap-4 py-3 text-sm">
            <span>
              {line.name} × {line.qty}
            </span>
            <span className="tabular-nums">{formatPrice(line.unitCents * line.qty)}</span>
          </li>
        ))}
      </ul>
      <p className="mt-4 text-sm">Livraison {formatPrice(order.shippingCents)}</p>
      <p className="mt-1 text-lg font-semibold tabular-nums">Total {formatPrice(order.totalCents)}</p>
      {isStripeEnabled(getEnv()) ? null : (
        <p className="mt-4 text-sm text-muted">Aucune donnée bancaire n'a été collectée.</p>
      )}
      <Link href="/catalogue" className="mt-8 inline-block underline underline-offset-4">
        Continuer vers le catalogue
      </Link>
    </div>
  );
}

export default function SuccessPage({ searchParams }: PageProps<"/commande/succes">) {
  return (
    <Suspense fallback={<p className="px-4 py-16">Confirmation en cours…</p>}>
      <Confirmation searchParams={searchParams} />
    </Suspense>
  );
}
