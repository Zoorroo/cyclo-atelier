import { randomBytes } from "node:crypto";

import { cookies } from "next/headers";

import { CART_COOKIE, cartCookie, decodeCart, emptyCart, encodeCart } from "@/lib/cart/codec";
import { revalidateCatalog } from "@/lib/catalog/revalidate";
import { getCatalogRepository } from "@/lib/catalog/repository";
import { StockConflictError } from "@/lib/catalog/types";
import { parseCheckoutForm } from "@/lib/checkout/schema";
import { quoteCart } from "@/lib/checkout/quote";
import { getEnv, isStripeEnabled } from "@/lib/env";
import { stripeLineItems } from "@/lib/payments/stripe-events";
import { isSecureRequest, redirectToPath } from "@/lib/http";
import { invalidateMeiliSync } from "@/lib/search/meilisearch";

function redirectTo(request: Request, path: string, cartValue?: string) {
  const response = redirectToPath(request, path);
  if (cartValue) {
    const cookie = cartCookie(cartValue, isSecureRequest(request));
    response.cookies.set(cookie.name, cookie.value, cookie.options);
  }
  return response;
}

async function stripeUrl(orderId: number, email: string, lines: ReturnType<typeof stripeLineItems>, siteUrl: string, secret: string): Promise<string> {
  const { default: Stripe } = await import("stripe");
  const stripe = new Stripe(secret);
  const session = await stripe.checkout.sessions.create({
    mode: "payment",
    customer_email: email,
    client_reference_id: String(orderId),
    metadata: { orderId: String(orderId) },
    line_items: lines,
    success_url: `${siteUrl}/commande/succes?session_id={CHECKOUT_SESSION_ID}`,
    cancel_url: `${siteUrl}/panier?paiement=annule`,
  });
  if (!session.url) throw new Error("Stripe n'a pas renvoyé d'URL de paiement.");
  return session.url;
}

export async function POST(request: Request) {
  const form = await request.formData();
  const parsed = parseCheckoutForm(form);
  if (!parsed.ok) {
    const code = parsed.code === "spam" ? "spam" : parsed.code;
    return redirectTo(request, `/commande?erreur=${code}`);
  }

  const env = getEnv();
  const jar = await cookies();
  const cart = decodeCart(jar.get(CART_COOKIE)?.value, env.cartSecret);
  const repository = getCatalogRepository();
  const products = await repository.listProducts();
  const quote = quoteCart(products, cart, parsed.data.fulfillment);
  if (!quote.ok) return redirectTo(request, `/commande?erreur=${quote.code}`);

  const stripe = isStripeEnabled(env);
  const accessToken = randomBytes(16).toString("base64url");
  let order;
  try {
    order = await repository.createOrder({
      email: parsed.data.email,
      firstName: parsed.data.firstName,
      lastName: parsed.data.lastName,
      ...(parsed.data.phone ? { phone: parsed.data.phone } : {}),
      fulfillment: parsed.data.fulfillment,
      ...(parsed.data.address ? { address: parsed.data.address } : {}),
      lines: quote.lines.map((line) => ({ productId: line.productId, qty: line.qty })),
      status: stripe ? "pending" : "processing",
      payment: stripe ? "stripe" : "demo",
      accessToken,
    });
  } catch (error) {
    if (error instanceof StockConflictError) return redirectTo(request, "/commande?erreur=stock");
    throw error;
  }

  invalidateMeiliSync();
  revalidateCatalog(
    ["products", ...order.lines.map((line) => `product:${line.slug}`)],
    ["/", "/catalogue", ...order.lines.map((line) => `/produit/${line.slug}`)],
  );

  const cleared = encodeCart(emptyCart, env.cartSecret);
  if (!stripe || !env.stripeSecretKey) {
    return redirectTo(request, `/commande/succes?commande=${order.id}&jeton=${encodeURIComponent(order.accessToken)}`, cleared);
  }

  try {
    const url = await stripeUrl(order.id, order.email, stripeLineItems(order.lines, order.shippingCents), env.siteUrl, env.stripeSecretKey);
    return redirectTo(request, url, cleared);
  } catch {
    await repository.cancelOrder(order.id);
    revalidateCatalog(
      ["products", ...order.lines.map((line) => `product:${line.slug}`)],
      ["/", "/catalogue", ...order.lines.map((line) => `/produit/${line.slug}`)],
    );
    return redirectTo(request, "/commande?erreur=paiement");
  }
}
