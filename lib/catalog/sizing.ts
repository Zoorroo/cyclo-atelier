import type { FrameSize } from "@/lib/catalog/types";

export interface FrameRange {
  min: number;
  max: number;
  label: string;
  short: string;
}

export const FRAME_RANGES = {
  XS: { min: 148, max: 158, label: "XS (148–158 cm)", short: "XS" },
  S: { min: 156, max: 168, label: "S (156–168 cm)", short: "S" },
  M: { min: 165, max: 178, label: "M (165–178 cm)", short: "M" },
  L: { min: 175, max: 188, label: "L (175–188 cm)", short: "L" },
  XL: { min: 185, max: 200, label: "XL (185–200 cm)", short: "XL" },
  TU: { min: 155, max: 195, label: "Taille unique", short: "unique" },
} as const satisfies Record<FrameSize, FrameRange>;

const SIZED: FrameSize[] = ["XS", "S", "M", "L", "XL"];

/**
 * Picks the frame whose midpoint is closest when several ranges overlap.
 * Returns null outside 140–210 cm, where the chart would only be a guess.
 */
export function recommendSize(heightCm: number): FrameSize | null {
  if (!Number.isInteger(heightCm) || heightCm < 140 || heightCm > 210) return null;
  if (heightCm < FRAME_RANGES.XS.min) return "XS";
  if (heightCm > FRAME_RANGES.XL.max) return "XL";

  const containing = SIZED.filter((size) => {
    const range = FRAME_RANGES[size];
    return heightCm >= range.min && heightCm <= range.max;
  });
  if (containing.length === 0) return heightCm < FRAME_RANGES.XS.min ? "XS" : "XL";

  return containing.reduce((best, size) => {
    const bestMid = (FRAME_RANGES[best].min + FRAME_RANGES[best].max) / 2;
    const mid = (FRAME_RANGES[size].min + FRAME_RANGES[size].max) / 2;
    return Math.abs(mid - heightCm) < Math.abs(bestMid - heightCm) ? size : best;
  });
}

export function heightFits(min: number, max: number, heightCm: number): boolean {
  return heightCm >= min && heightCm <= max;
}
