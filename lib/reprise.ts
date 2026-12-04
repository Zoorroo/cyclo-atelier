import { z } from "zod";

import { ASSISTANCES, CONDITIONS, USAGES, type Assistance, type Condition, type Usage } from "@/lib/catalog/types";

const schema = z.object({
  usage: z.enum(USAGES),
  etat: z.enum(CONDITIONS),
  assistance: z.enum(ASSISTANCES),
  annees: z.coerce.number().int().min(0).max(30),
});

const BASE: Record<Usage, number> = {
  ville: 220,
  route: 380,
  gravel: 420,
  vtt: 300,
  cargo: 700,
};

const CONDITION_FACTOR: Record<Condition, number> = {
  "comme-neuf": 1.15,
  "tres-bon": 1,
  bon: 0.8,
};

export interface TradeInEstimate {
  usage: Usage;
  condition: Condition;
  assistance: Assistance;
  years: number;
  minCents: number;
  maxCents: number;
}

export function estimateTradeIn(input: unknown): TradeInEstimate | null {
  const parsed = schema.safeParse(input);
  if (!parsed.success) return null;
  const usage = parsed.data.usage;
  const condition = parsed.data.etat;
  const assistance = parsed.data.assistance;
  const years = parsed.data.annees;
  const mid = Math.max(40, Math.round(BASE[usage] * CONDITION_FACTOR[condition] + (assistance === "electrique" ? 450 : 0) - years * 25));
  return {
    usage,
    condition,
    assistance,
    years,
    minCents: Math.round(mid * 0.85) * 100,
    maxCents: Math.round(mid * 1.15) * 100,
  };
}

export function parseTradeInParams(raw: Record<string, string | string[] | undefined>): TradeInEstimate | null {
  const first = (key: string) => {
    const value = raw[key];
    return Array.isArray(value) ? value[0] : value;
  };
  if (!first("usage") && !first("annees")) return null;
  return estimateTradeIn({
    usage: first("usage"),
    etat: first("etat"),
    assistance: first("assistance"),
    annees: first("annees"),
  });
}
