import type { Pickup } from "@/lib/catalog/types";

/** Flat rate for a boxed bike leaving the Grenoble workshop. Pickup is free. */
export const DELIVERY_CENTS = 1900;

export function shippingCents(fulfillment: Pickup): number {
  return fulfillment === "livraison" ? DELIVERY_CENTS : 0;
}
