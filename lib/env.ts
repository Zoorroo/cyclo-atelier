import { z } from "zod";

const DEMO_WEBHOOK_SECRET = "demo-webhook-secret";
const DEMO_CART_SECRET = "demo-cart-secret";

export interface Env {
  siteUrl: string;
  woocommerceUrl?: string;
  woocommerceConsumerKey?: string;
  woocommerceConsumerSecret?: string;
  woocommerceWebhookSecret: string;
  meilisearchHost?: string;
  meilisearchApiKey?: string;
  meilisearchIndex: string;
  stripeSecretKey?: string;
  stripeWebhookSecret?: string;
  cartSecret: string;
}

export function isCatalogDemo(env: Env): boolean {
  return !env.woocommerceUrl || !env.woocommerceConsumerKey || !env.woocommerceConsumerSecret;
}

export function isStripeEnabled(env: Env): boolean {
  return Boolean(env.stripeSecretKey);
}

function blank(value: string | undefined): string | undefined {
  const trimmed = value?.trim();
  return trimmed ? trimmed : undefined;
}

function siteUrlFrom(source: Record<string, string | undefined>): string {
  const explicit = blank(source.NEXT_PUBLIC_SITE_URL);
  const candidate = explicit ?? (blank(source.VERCEL_URL) ? `https://${blank(source.VERCEL_URL)}` : "http://localhost:3000");
  const parsed = z.url().safeParse(candidate);
  return parsed.success ? parsed.data : "http://localhost:3000";
}

export function parseEnv(source: Record<string, string | undefined> = process.env): Env {
  const webhookSecret = blank(source.WOOCOMMERCE_WEBHOOK_SECRET) ?? DEMO_WEBHOOK_SECRET;
  const cartSecret = blank(source.CART_SECRET) ?? DEMO_CART_SECRET;
  if (webhookSecret.length < 8) {
    throw new Error("WOOCOMMERCE_WEBHOOK_SECRET must be at least 8 characters.");
  }
  if (cartSecret.length < 8) {
    throw new Error("CART_SECRET must be at least 8 characters.");
  }

  const meiliHost = blank(source.MEILISEARCH_HOST);
  if (meiliHost && !z.url().safeParse(meiliHost).success) {
    throw new Error("MEILISEARCH_HOST must be an absolute URL.");
  }

  const wooUrl = blank(source.WOOCOMMERCE_URL);
  if (wooUrl && !z.url().safeParse(wooUrl).success) {
    throw new Error("WOOCOMMERCE_URL must be an absolute URL.");
  }

  return {
    siteUrl: siteUrlFrom(source),
    woocommerceUrl: wooUrl,
    woocommerceConsumerKey: blank(source.WOOCOMMERCE_CONSUMER_KEY),
    woocommerceConsumerSecret: blank(source.WOOCOMMERCE_CONSUMER_SECRET),
    woocommerceWebhookSecret: webhookSecret,
    meilisearchHost: meiliHost,
    meilisearchApiKey: blank(source.MEILISEARCH_API_KEY),
    meilisearchIndex: blank(source.MEILISEARCH_INDEX) ?? "products",
    stripeSecretKey: blank(source.STRIPE_SECRET_KEY),
    stripeWebhookSecret: blank(source.STRIPE_WEBHOOK_SECRET),
    cartSecret,
  };
}

let cached: Env | undefined;

export function getEnv(): Env {
  cached ??= parseEnv();
  return cached;
}
