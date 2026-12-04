import { shippingCents } from "@/lib/catalog/shipping";
import type { Cart } from "@/lib/cart/codec";
import type { OrderLine, Pickup, Product } from "@/lib/catalog/types";

export type Quote =
  | {
      ok: true;
      lines: OrderLine[];
      subtotalCents: number;
      shippingCents: number;
      totalCents: number;
    }
  | { ok: false; code: "vide" | "stock" | "introuvable" };

export function quoteCart(products: readonly Product[], cart: Cart, fulfillment: Pickup): Quote {
  if (cart.lines.length === 0) return { ok: false, code: "vide" };
  const lines: OrderLine[] = [];
  for (const line of cart.lines) {
    const product = products.find((item) => item.id === line.productId);
    if (!product) return { ok: false, code: "introuvable" };
    if (line.qty > product.stock) return { ok: false, code: "stock" };
    lines.push({
      productId: product.id,
      slug: product.slug,
      name: product.name,
      qty: line.qty,
      unitCents: product.priceCents,
    });
  }
  const subtotalCents = lines.reduce((sum, line) => sum + line.unitCents * line.qty, 0);
  const delivery = shippingCents(fulfillment);
  return { ok: true, lines, subtotalCents, shippingCents: delivery, totalCents: subtotalCents + delivery };
}
