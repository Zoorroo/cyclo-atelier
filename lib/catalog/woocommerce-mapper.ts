import { z } from "zod";

import { buildChecklist } from "@/lib/catalog/checklist";
import { eurosToCents } from "@/lib/format";
import { FRAME_RANGES } from "@/lib/catalog/sizing";
import { ASSISTANCES, CONDITIONS, FRAME_SIZES, PICKUPS, USAGES, type Pickup, type Product } from "@/lib/catalog/types";

const wooAttributeSchema = z.object({
  name: z.string().optional(),
  slug: z.string().optional(),
  options: z.array(z.string()).optional(),
});

const wooMetaSchema = z.object({
  key: z.string(),
  value: z.unknown(),
});

const wooProductSchema = z.object({
  id: z.number().int(),
  slug: z.string(),
  name: z.string(),
  price: z.string(),
  regular_price: z.string().optional(),
  stock_quantity: z.number().nullable().optional(),
  short_description: z.string().optional(),
  description: z.string().optional(),
  attributes: z.array(wooAttributeSchema).optional(),
  meta_data: z.array(wooMetaSchema).optional(),
  categories: z.array(z.object({ slug: z.string().optional() })).optional(),
});

function oneOf<T extends string>(value: string | undefined, allowed: readonly T[]): T | undefined {
  return value && allowed.includes(value as T) ? (value as T) : undefined;
}

function attribute(product: z.infer<typeof wooProductSchema>, names: string[]): string | undefined {
  const wanted = new Set(names.map((name) => name.toLowerCase()));
  const found = product.attributes?.find((item) => {
    const name = item.name?.toLowerCase();
    const slug = item.slug?.toLowerCase();
    return (name && wanted.has(name)) || (slug && wanted.has(slug));
  });
  return found?.options?.[0];
}

function meta(product: z.infer<typeof wooProductSchema>, key: string): string | undefined {
  const found = product.meta_data?.find((item) => item.key === key);
  if (!found || found.value === null || found.value === undefined) return undefined;
  return String(found.value);
}

function stripHtml(value: string): string {
  return value.replace(/<[^>]*>/g, " ").replace(/\s+/g, " ").trim();
}

function hexColor(value: string | undefined, fallback: string): string {
  return value && /^#[0-9a-fA-F]{6}$/.test(value) ? value : fallback;
}

export function mapWooProduct(input: unknown): Product | null {
  const parsed = wooProductSchema.safeParse(input);
  if (!parsed.success) return null;
  const product = parsed.data;
  const usage = oneOf(attribute(product, ["usage", "pa_usage"]), USAGES) ?? oneOf(product.categories?.find((category) => oneOf(category.slug, USAGES))?.slug, USAGES);
  const size = oneOf(attribute(product, ["taille", "pa_taille"]), FRAME_SIZES);
  const assistance = oneOf(attribute(product, ["assistance", "pa_assistance"]), ASSISTANCES) ?? "aucune";
  const condition = oneOf(attribute(product, ["etat", "pa_etat", "état"]), CONDITIONS) ?? "bon";
  if (!usage || !size) return null;

  const range = FRAME_RANGES[size];
  const heightMin = Number(meta(product, "rider_height_min") ?? range.min);
  const heightMax = Number(meta(product, "rider_height_max") ?? range.max);
  const summary = stripHtml(product.short_description ?? product.name);
  const description = stripHtml(product.description ?? summary);
  const pickupMeta = oneOf(meta(product, "pickup"), PICKUPS);
  const pickup: Pickup[] = pickupMeta ? [pickupMeta] : ["atelier", "livraison"];
  const weight = Number(meta(product, "weight_kg") ?? "0");
  const revisedAt = meta(product, "revised_at") ?? "2026-01-01";

  return {
    id: product.id,
    slug: product.slug,
    name: product.name,
    summary,
    description,
    usage,
    size,
    riderHeightMin: Number.isFinite(heightMin) ? heightMin : range.min,
    riderHeightMax: Number.isFinite(heightMax) ? heightMax : range.max,
    assistance,
    condition,
    priceCents: eurosToCents(product.price || "0"),
    ...(product.regular_price && product.regular_price !== product.price
      ? { newPriceCents: eurosToCents(product.regular_price) }
      : {}),
    stock: product.stock_quantity ?? 0,
    frameMaterial: meta(product, "frame_material") ?? "Non précisé",
    drivetrain: meta(product, "drivetrain") ?? "Non précisée",
    brakeType: meta(product, "brake_type") ?? "Non précisé",
    wheelSize: meta(product, "wheel_size") ?? "Non précisée",
    weightKg: Number.isFinite(weight) ? weight : 0,
    color: hexColor(meta(product, "illustration_color"), "#E4572E"),
    background: hexColor(meta(product, "illustration_bg"), "#EDEFEA"),
    revisedAt,
    cardDetail: meta(product, "card_detail") ?? meta(product, "frame_material") ?? usage,
    warrantyMonths: 24,
    pickup,
    checklist: buildChecklist({ id: product.id, assistance }),
  };
}

export function wooOrderPayload(input: {
  status: "pending" | "processing" | "cancelled";
  payment: "demo" | "stripe";
  email: string;
  firstName: string;
  lastName: string;
  phone?: string;
  fulfillment: "atelier" | "livraison";
  address?: { line1: string; postcode: string; city: string };
  lines: Array<{ productId: number; qty: number }>;
  shippingCents: number;
  accessToken: string;
  stripeSessionId?: string;
}): Record<string, unknown> {
  return {
    status: input.status,
    set_paid: input.status === "processing",
    payment_method: input.payment,
    payment_method_title: input.payment === "stripe" ? "Stripe" : "Paiement démo",
    transaction_id: input.stripeSessionId,
    billing: {
      first_name: input.firstName,
      last_name: input.lastName,
      email: input.email,
      phone: input.phone ?? "",
      address_1: input.address?.line1 ?? "Retrait atelier",
      postcode: input.address?.postcode ?? "38000",
      city: input.address?.city ?? "Grenoble",
      country: "FR",
    },
    line_items: input.lines.map((line) => ({ product_id: line.productId, quantity: line.qty })),
    shipping_lines:
      input.shippingCents > 0
        ? [{ method_id: "flat_rate", method_title: "Livraison", total: (input.shippingCents / 100).toFixed(2) }]
        : [],
    meta_data: [
      { key: "fulfillment", value: input.fulfillment },
      { key: "access_token", value: input.accessToken },
      { key: "payment_channel", value: input.payment },
    ],
  };
}
