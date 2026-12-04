import type { CatalogRepository } from "@/lib/catalog/types";

export interface StripeCheckoutEvent {
  type: string;
  data: {
    object: {
      id?: string;
      payment_status?: string;
      metadata?: { orderId?: string };
    };
  };
}

export async function applyStripeEvent(repository: CatalogRepository, event: StripeCheckoutEvent): Promise<{ orderId?: number; action: string }> {
  const session = event.data.object;
  const orderId = Number(session.metadata?.orderId);
  if (!Number.isInteger(orderId) || orderId <= 0) return { action: "ignored" };

  if (event.type === "checkout.session.completed" && session.payment_status === "paid") {
    await repository.markOrderPaid(orderId, session.id);
    return { orderId, action: "paid" };
  }
  if (event.type === "checkout.session.expired") {
    await repository.cancelOrder(orderId);
    return { orderId, action: "expired" };
  }
  return { orderId, action: "ignored" };
}

export function stripeLineItems(lines: Array<{ name: string; qty: number; unitCents: number }>, shippingCents: number) {
  const items = lines.map((line) => ({
    quantity: line.qty,
    price_data: {
      currency: "eur",
      unit_amount: line.unitCents,
      product_data: { name: line.name },
    },
  }));
  if (shippingCents > 0) {
    items.push({
      quantity: 1,
      price_data: {
        currency: "eur",
        unit_amount: shippingCents,
        product_data: { name: "Livraison" },
      },
    });
  }
  return items;
}
