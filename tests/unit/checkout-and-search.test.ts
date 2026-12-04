import { describe, expect, it } from "vitest";

import { decodeCart, encodeCart, upsertLine } from "@/lib/cart/codec";
import { parseCheckoutForm } from "@/lib/checkout/schema";
import { parseEnv, isCatalogDemo, isStripeEnabled } from "@/lib/env";
import { seedProducts } from "@/lib/catalog/seed";
import { mapMeiliHits, meiliFilter, resetMeiliSyncForTests, searchWithMeilisearch } from "@/lib/search/meilisearch";
import { parseSearchParams } from "@/lib/search/params";
import { estimateTradeIn } from "@/lib/reprise";
import { signWooWebhook, verifyWooWebhook } from "@/lib/security/signature";
import { MockCatalogRepository } from "@/lib/catalog/mock-repository";
import { handleWooWebhook } from "@/lib/webhooks/woocommerce";
import { applyStripeEvent } from "@/lib/payments/stripe-events";
import { WooCommerceClient, WooCommerceError } from "@/lib/catalog/woocommerce-client";
import { mapWooProduct, wooOrderPayload } from "@/lib/catalog/woocommerce-mapper";

const SECRET = "demo-webhook-secret";

describe("panier signé", () => {
  it("refuse un cookie modifié", () => {
    const encoded = encodeCart({ lines: [{ productId: 101, qty: 1 }] }, SECRET);
    expect(decodeCart(encoded, SECRET).lines).toHaveLength(1);
    expect(decodeCart(`${encoded}x`, SECRET).lines).toHaveLength(0);
    expect(decodeCart(encoded, "autre-secret-demo").lines).toHaveLength(0);
    expect(upsertLine({ lines: [] }, 101, 3, 1).lines[0]?.qty).toBe(1);
  });
});

describe("formulaire de commande", () => {
  it("exige une adresse seulement pour la livraison", () => {
    const atelier = new FormData();
    atelier.set("email", "ada@example.com");
    atelier.set("prenom", "Ada");
    atelier.set("nom", "Lovelace");
    atelier.set("retrait", "atelier");
    const parsed = parseCheckoutForm(atelier);
    expect(parsed.ok).toBe(true);

    const delivery = new FormData();
    delivery.set("email", "pas-un-email");
    delivery.set("prenom", "Ada");
    delivery.set("nom", "Lovelace");
    delivery.set("retrait", "livraison");
    expect(parseCheckoutForm(delivery).ok).toBe(false);

    delivery.set("email", "ada@example.com");
    expect(parseCheckoutForm(delivery)).toMatchObject({ ok: false, code: "adresse" });
    delivery.set("adresse", "12 rue des Alpes");
    delivery.set("codePostal", "38000");
    delivery.set("ville", "Grenoble");
    expect(parseCheckoutForm(delivery).ok).toBe(true);
  });
});

describe("recherche et webhooks", () => {
  it("lit les filtres d'URL et construit le filtre Meilisearch", () => {
    const query = parseSearchParams({ usage: "gravel", taille_cm: "172", dispo: "1", q: "  acier " });
    expect(query.usage).toBe("gravel");
    expect(query.heightCm).toBe(172);
    expect(query.inStockOnly).toBe(true);
    expect(query.q).toBe("acier");
    expect(parseSearchParams({ taille_cm: "90" }).heightError).toBe(true);
    expect(meiliFilter({ usage: "ville", inStockOnly: true })).toContain('usage = "ville"');
  });

  it("réconcilie les hits Meilisearch avec le stock vivant", async () => {
    const products = seedProducts();
    const live = products.map((product) => (product.id === 102 ? { ...product, stock: 1 } : product));
    expect(mapMeiliHits([{ id: 102 }, { id: 999 }], live)[0]?.stock).toBe(1);

    resetMeiliSyncForTests();
    const calls: string[] = [];
    const fetchImpl: typeof fetch = async (input, init) => {
      const url = String(input);
      calls.push(`${init?.method ?? "GET"} ${url}`);
      if (url.endsWith("/search")) {
        return new Response(JSON.stringify({ hits: [{ id: 103 }] }), { status: 200 });
      }
      return new Response("{}", { status: 202 });
    };
    const found = await searchWithMeilisearch({
      host: "http://meili.test",
      apiKey: "key",
      index: "products",
      products: live,
      query: { usage: "gravel" },
      fetchImpl,
    });
    expect(found.map((product) => product.slug)).toEqual(["gravel-aluminium"]);
    expect(calls.some((call) => call.includes("/indexes/products/documents"))).toBe(true);
  });

  it("vérifie la signature WooCommerce avant de toucher au stock", async () => {
    const body = JSON.stringify({ id: 113, slug: "piste-atelier", stock_quantity: 2 });
    const repository = new MockCatalogRepository();
    const rejected = await handleWooWebhook({
      rawBody: body,
      signature: "mauvaise",
      topic: "product.updated",
      secret: SECRET,
      repository,
    });
    expect(rejected.status).toBe(401);
    expect((await repository.getProductById(113))?.stock).toBe(0);

    const signature = signWooWebhook(body, SECRET);
    expect(verifyWooWebhook(body, signature, SECRET)).toBe(true);
    const accepted = await handleWooWebhook({
      rawBody: body,
      signature,
      topic: "product.updated",
      secret: SECRET,
      repository,
    });
    expect(accepted.status).toBe(200);
    expect(accepted.paths).toContain("/produit/piste-atelier");
    expect((await repository.getProductById(113))?.stock).toBe(2);

    const ping = JSON.stringify({ webhook_id: 9 });
    const pingResult = await handleWooWebhook({
      rawBody: ping,
      signature: signWooWebhook(ping, SECRET),
      topic: null,
      secret: SECRET,
      repository,
    });
    expect(pingResult.body.ping).toBe(true);
  });

  it("marque payée ou annule selon l'événement Stripe", async () => {
    const repository = new MockCatalogRepository();
    const created = await repository.createOrder({
      email: "ada@example.com",
      firstName: "Ada",
      lastName: "Lovelace",
      fulfillment: "atelier",
      lines: [{ productId: 101, qty: 1 }],
      status: "pending",
      payment: "stripe",
      accessToken: "tok",
    });
    await applyStripeEvent(repository, {
      type: "checkout.session.completed",
      data: { object: { id: "cs_test_123", payment_status: "paid", metadata: { orderId: String(created.id) } } },
    });
    expect((await repository.getOrder(created.id))?.status).toBe("processing");
  });
});

describe("WooCommerce", () => {
  it("mappe un produit REST et envoie l'authentification basique", async () => {
    const mapped = mapWooProduct({
      id: 101,
      name: "Vélo de ville 7 vitesses",
      slug: "velo-de-ville-7-vitesses",
      price: "390.00",
      stock_quantity: 4,
      short_description: "Cadre acier.",
      description: "<p>Révisé à Grenoble.</p>",
      attributes: [
        { name: "Usage", slug: "pa_usage", options: ["ville"] },
        { name: "Taille", slug: "pa_taille", options: ["M"] },
        { name: "Assistance", slug: "pa_assistance", options: ["aucune"] },
        { name: "Etat", slug: "pa_etat", options: ["tres-bon"] },
      ],
      meta_data: [
        { key: "frame_material", value: "Acier" },
        { key: "drivetrain", value: "Shimano Tourney 7v" },
        { key: "revised_at", value: "2026-12-04" },
        { key: "card_detail", value: "cadre acier" },
        { key: "illustration_color", value: "#2f6f9f" },
      ],
    });
    expect(mapped?.priceCents).toBe(39000);
    expect(mapped?.checklist).toHaveLength(80);
    expect(mapped?.description).toBe("Révisé à Grenoble.");
    expect(mapWooProduct({ id: 1, name: "Incomplet", slug: "x", price: "1" })).toBeNull();

    let authorization = "";
    const client = new WooCommerceClient({
      baseUrl: "https://shop.example",
      consumerKey: "ck_test",
      consumerSecret: "cs_test",
      fetchImpl: async (input, init) => {
        authorization = new Headers(init?.headers).get("authorization") ?? "";
        expect(String(input)).toBe("https://shop.example/wp-json/wc/v3/products?per_page=100&page=1&status=publish");
        return new Response(JSON.stringify([]), { status: 200 });
      },
    });
    await client.listProducts(1);
    expect(authorization).toBe(`Basic ${Buffer.from("ck_test:cs_test").toString("base64")}`);

    const failing = new WooCommerceClient({
      baseUrl: "https://shop.example",
      consumerKey: "ck",
      consumerSecret: "cs",
      fetchImpl: async () => new Response("nope", { status: 500 }),
    });
    await expect(failing.listProducts(1)).rejects.toBeInstanceOf(WooCommerceError);
    expect(wooOrderPayload({
      status: "processing",
      payment: "demo",
      email: "ada@example.com",
      firstName: "Ada",
      lastName: "Lovelace",
      fulfillment: "atelier",
      lines: [{ productId: 101, qty: 1 }],
      shippingCents: 0,
      accessToken: "tok",
    }).set_paid).toBe(true);
  });
});

describe("environnement et reprise", () => {
  it("reste en mode démo sans clés", () => {
    const env = parseEnv({});
    expect(isCatalogDemo(env)).toBe(true);
    expect(isStripeEnabled(env)).toBe(false);
    expect(env.woocommerceWebhookSecret).toBe("demo-webhook-secret");
    expect(env.siteUrl).toBe("http://localhost:3000");
    const live = parseEnv({
      WOOCOMMERCE_URL: "https://shop.example",
      WOOCOMMERCE_CONSUMER_KEY: "ck",
      WOOCOMMERCE_CONSUMER_SECRET: "cs",
      STRIPE_SECRET_KEY: "sk_test_123",
    });
    expect(isCatalogDemo(live)).toBe(false);
    expect(isStripeEnabled(live)).toBe(true);
  });

  it("estime une reprise électrique au-dessus d'un musculaire", () => {
    const muscle = estimateTradeIn({ usage: "ville", etat: "tres-bon", assistance: "aucune", annees: 2 });
    const electric = estimateTradeIn({ usage: "ville", etat: "tres-bon", assistance: "electrique", annees: 2 });
    expect(muscle && electric && electric.minCents > muscle.minCents).toBe(true);
    expect(estimateTradeIn({ usage: "ville", etat: "bon", assistance: "aucune", annees: 80 })).toBeNull();
  });
});
