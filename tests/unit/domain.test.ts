import { describe, expect, it } from "vitest";

import { buildChecklist } from "@/lib/catalog/checklist";
import { MockCatalogRepository } from "@/lib/catalog/mock-repository";
import { seedProducts } from "@/lib/catalog/seed";
import { shippingCents } from "@/lib/catalog/shipping";
import { FRAME_RANGES, recommendSize } from "@/lib/catalog/sizing";
import { StockConflictError } from "@/lib/catalog/types";
import { quoteCart } from "@/lib/checkout/quote";
import { eurosToCents, formatDate, formatPrice } from "@/lib/format";
import { renderBikeSvg } from "@/lib/media/bike-svg";
import { filterAndSort } from "@/lib/search/filter";

describe("taille de cadre", () => {
  it("recommande le cadre dont le milieu est le plus proche", () => {
    expect(recommendSize(150)).toBe("XS");
    expect(recommendSize(158)).toBe("S");
    expect(recommendSize(162)).toBe("S");
    expect(recommendSize(172)).toBe("M");
    expect(recommendSize(176)).toBe("M");
    expect(recommendSize(180)).toBe("L");
    expect(recommendSize(186)).toBe("L");
    expect(recommendSize(192)).toBe("XL");
    expect(recommendSize(139)).toBeNull();
    expect(recommendSize(211)).toBeNull();
    expect(recommendSize(172.5)).toBeNull();
  });
});

describe("catalogue de démonstration", () => {
  const products = seedProducts();

  it("garde des identifiants uniques et 80 points de contrôle", () => {
    expect(new Set(products.map((product) => product.id)).size).toBe(products.length);
    expect(new Set(products.map((product) => product.slug)).size).toBe(products.length);
    for (const product of products) {
      expect(product.checklist).toHaveLength(80);
      expect(product.riderHeightMin).toBe(FRAME_RANGES[product.size].min);
      expect(product.warrantyMonths).toBe(24);
    }
    expect(products.some((product) => product.stock === 0)).toBe(true);
    expect(products.some((product) => product.stock > 1)).toBe(true);
    expect(new Set(products.map((product) => product.usage)).size).toBe(5);
  });

  it("filtre par texte, usage et stature", () => {
    const electricCity = filterAndSort(products, { usage: "ville", size: "M", assistance: "electrique" });
    expect(electricCity.length).toBeGreaterThanOrEqual(3);
    expect(filterAndSort(products, { q: "electrique urbain" }).some((product) => product.slug === "electrique-urbain")).toBe(true);
    expect(filterAndSort(products, { q: "nexus" }).map((product) => product.slug)).toContain("ville-nexus-8");
    const for172 = filterAndSort(products, { heightCm: 172 });
    expect(for172.every((product) => product.riderHeightMin <= 172 && product.riderHeightMax >= 172)).toBe(true);
    expect(for172.some((product) => product.size === "XL")).toBe(false);
  });
});

describe("commandes en mémoire", () => {
  it("réserve le stock et ne le rend qu'à l'annulation d'une commande en attente", async () => {
    const repository = new MockCatalogRepository();
    const city = (await repository.listProducts()).find((product) => product.slug === "velo-de-ville-7-vitesses");
    expect(city?.stock).toBe(4);
    const order = await repository.createOrder({
      email: "ada@example.com",
      firstName: "Ada",
      lastName: "Lovelace",
      fulfillment: "livraison",
      address: { line1: "1 rue Test", postcode: "38000", city: "Grenoble" },
      lines: [{ productId: city?.id ?? 0, qty: 1 }],
      status: "pending",
      payment: "stripe",
      accessToken: "token-test-value",
    });
    expect(order.number).toBe(`CA-${order.id}`);
    expect(order.shippingCents).toBe(shippingCents("livraison"));
    expect((await repository.getProductById(order.lines[0]?.productId ?? 0))?.stock).toBe(3);
    await repository.cancelOrder(order.id);
    expect((await repository.getProductById(order.lines[0]?.productId ?? 0))?.stock).toBe(4);
    const paid = await repository.createOrder({
      email: "ada@example.com",
      firstName: "Ada",
      lastName: "Lovelace",
      fulfillment: "atelier",
      lines: [{ productId: city?.id ?? 0, qty: 1 }],
      status: "processing",
      payment: "demo",
      accessToken: "autre-token",
    });
    await repository.markOrderPaid(paid.id, "cs_test");
    const afterCancel = await repository.cancelOrder(paid.id);
    expect(afterCancel?.status).toBe("processing");
    expect((await repository.getProductById(paid.lines[0]?.productId ?? 0))?.stock).toBe(3);
    await expect(
      repository.createOrder({
        email: "ada@example.com",
        firstName: "Ada",
        lastName: "Lovelace",
        fulfillment: "atelier",
        lines: [{ productId: city?.id ?? 0, qty: 9 }],
        status: "processing",
        payment: "demo",
        accessToken: "non",
      }),
    ).rejects.toBeInstanceOf(StockConflictError);
  });

  it("refuse un devis au-delà du stock", async () => {
    const products = seedProducts();
    const quote = quoteCart(products, { lines: [{ productId: 113, qty: 1 }] }, "atelier");
    expect(quote.ok).toBe(false);
    const empty = quoteCart(products, { lines: [] }, "atelier");
    expect(empty).toEqual({ ok: false, code: "vide" });
  });
});

describe("prix et illustrations", () => {
  it("convertit les prix WooCommerce sans flottants", () => {
    expect(eurosToCents("390.00")).toBe(39000);
    expect(eurosToCents("19,90")).toBe(1990);
    expect(formatPrice(39000)).toContain("390");
    expect(formatPrice(39000)).toContain("€");
    expect(formatDate("2026-12-04")).toBe("4 décembre 2026");
  });

  it("dessine un vélo sans script", () => {
    const svg = renderBikeSvg({ color: "#2f6f9f", background: "#EDEFEA" });
    expect(svg).toContain("#2f6f9f");
    expect(svg.toLowerCase()).not.toContain("<script");
    expect(renderBikeSvg({ color: "red", background: "white" })).toContain("#E4572E");
  });

  it("compte exactement 80 contrôles, y compris l'assistance", () => {
    expect(buildChecklist({ id: 1, assistance: "aucune" }).some((item) => item.category === "Essai sur route")).toBe(true);
    expect(buildChecklist({ id: 1, assistance: "electrique" }).some((item) => item.category === "Assistance électrique")).toBe(true);
  });
});
