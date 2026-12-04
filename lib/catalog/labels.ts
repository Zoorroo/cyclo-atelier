import type { Assistance, Condition, FrameSize, Pickup, RevisionStatus, Usage } from "@/lib/catalog/types";

export const USAGE_LABELS: Record<Usage, string> = {
  ville: "Ville",
  route: "Route",
  gravel: "Gravel",
  vtt: "VTT",
  cargo: "Cargo",
};

export const USAGE_HINTS: Record<Usage, string> = {
  ville: "trajets quotidiens",
  route: "sorties longues",
  gravel: "chemins et pistes",
  vtt: "sentiers",
  cargo: "charges du quotidien",
};

export const ASSISTANCE_LABELS: Record<Assistance, string> = {
  aucune: "Musculaire",
  electrique: "Électrique",
};

export const CONDITION_LABELS: Record<Condition, string> = {
  "comme-neuf": "Comme neuf",
  "tres-bon": "Très bon état",
  bon: "Bon état",
};

export const PICKUP_LABELS: Record<Pickup, string> = {
  atelier: "Retrait à l'atelier",
  livraison: "Livraison",
};

export const REVISION_STATUS_LABELS: Record<RevisionStatus, string> = {
  controle: "Contrôlé",
  regle: "Réglé",
  remplace: "Remplacé",
};

export const PRICE_BANDS = [
  { value: "-500", label: "Moins de 500 €" },
  { value: "500-1000", label: "500 à 1 000 €" },
  { value: "1000+", label: "Plus de 1 000 €" },
] as const;

export type PriceBand = (typeof PRICE_BANDS)[number]["value"];

export function sizeShort(size: FrameSize): string {
  return size === "TU" ? "unique" : size;
}
