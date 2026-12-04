import { z } from "zod";

import { ASSISTANCES, CONDITIONS, FRAME_SIZES, PICKUPS, USAGES } from "@/lib/catalog/types";
import { PRICE_BANDS } from "@/lib/catalog/labels";
import type { ParsedSearch } from "@/lib/search/types";

const priceValues = PRICE_BANDS.map((band) => band.value) as [(typeof PRICE_BANDS)[number]["value"], ...(typeof PRICE_BANDS)[number]["value"][]];

const schema = z.object({
  q: z.string().trim().max(80).optional(),
  usage: z.enum(USAGES).optional(),
  taille: z.enum(FRAME_SIZES).optional(),
  assistance: z.enum(ASSISTANCES).optional(),
  retrait: z.enum(PICKUPS).optional(),
  etat: z.enum(CONDITIONS).optional(),
  prix: z.enum(priceValues).optional(),
  dispo: z.literal("1").optional(),
  tri: z.enum(["recent", "prix-asc", "prix-desc"]).optional(),
});

function first(value: string | string[] | undefined): string | undefined {
  const raw = Array.isArray(value) ? value[0] : value;
  const trimmed = raw?.trim();
  return trimmed ? trimmed : undefined;
}

export function parseSearchParams(raw: Record<string, string | string[] | undefined>): ParsedSearch {
  const heightRaw = first(raw.taille_cm);
  let heightCm: number | undefined;
  let heightError = false;
  if (heightRaw) {
    const height = z.coerce.number().int().min(140).max(210).safeParse(heightRaw);
    if (height.success) heightCm = height.data;
    else heightError = true;
  }

  const parsed = schema.safeParse({
    q: first(raw.q),
    usage: first(raw.usage),
    taille: first(raw.taille),
    assistance: first(raw.assistance),
    retrait: first(raw.retrait),
    etat: first(raw.etat),
    prix: first(raw.prix),
    dispo: first(raw.dispo),
    tri: first(raw.tri),
  });
  if (!parsed.success) return { heightError, ...(heightCm !== undefined ? { heightCm } : {}) };

  return {
    ...(parsed.data.q ? { q: parsed.data.q } : {}),
    ...(parsed.data.usage ? { usage: parsed.data.usage } : {}),
    ...(parsed.data.taille ? { size: parsed.data.taille } : {}),
    ...(parsed.data.assistance ? { assistance: parsed.data.assistance } : {}),
    ...(parsed.data.retrait ? { pickup: parsed.data.retrait } : {}),
    ...(parsed.data.etat ? { condition: parsed.data.etat } : {}),
    ...(parsed.data.prix ? { price: parsed.data.prix } : {}),
    ...(parsed.data.dispo === "1" ? { inStockOnly: true } : {}),
    ...(parsed.data.tri ? { sort: parsed.data.tri } : {}),
    ...(heightCm !== undefined ? { heightCm } : {}),
    heightError,
  };
}
