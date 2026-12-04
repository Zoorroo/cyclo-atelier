import { revalidateCatalog } from "@/lib/catalog/revalidate";
import { getCatalogRepository } from "@/lib/catalog/repository";
import { getEnv } from "@/lib/env";
import { applyStripeEvent, type StripeCheckoutEvent } from "@/lib/payments/stripe-events";
import { invalidateMeiliSync } from "@/lib/search/meilisearch";

export async function POST(request: Request) {
  const env = getEnv();
  const signature = request.headers.get("stripe-signature");
  if (!env.stripeSecretKey || !env.stripeWebhookSecret || !signature) {
    return Response.json({ error: "signature" }, { status: 401 });
  }

  const raw = await request.text();
  const { default: Stripe } = await import("stripe");
  const stripe = new Stripe(env.stripeSecretKey);
  let event: StripeCheckoutEvent;
  try {
    event = stripe.webhooks.constructEvent(raw, signature, env.stripeWebhookSecret) as unknown as StripeCheckoutEvent;
  } catch {
    return Response.json({ error: "signature" }, { status: 401 });
  }

  const repository = getCatalogRepository();
  const result = await applyStripeEvent(repository, event);
  if (result.orderId) {
    const order = await repository.getOrder(result.orderId);
    invalidateMeiliSync();
    revalidateCatalog(
      ["products", ...(order ? order.lines.map((line) => `product:${line.slug}`) : [])],
      ["/", "/catalogue", ...(order ? order.lines.map((line) => `/produit/${line.slug}`) : [])],
    );
  }
  return Response.json({ ok: true, action: result.action });
}
