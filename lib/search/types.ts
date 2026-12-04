import type { Assistance, Condition, FrameSize, Pickup, Product, Usage } from "@/lib/catalog/types";
import type { PriceBand } from "@/lib/catalog/labels";

export type SortKey = "recent" | "prix-asc" | "prix-desc";

export interface SearchQuery {
  q?: string;
  usage?: Usage;
  size?: FrameSize;
  assistance?: Assistance;
  pickup?: Pickup;
  condition?: Condition;
  price?: PriceBand;
  heightCm?: number;
  inStockOnly?: boolean;
  sort?: SortKey;
}

export interface ParsedSearch extends SearchQuery {
  heightError: boolean;
}

export interface SearchHitSource {
  products: readonly Product[];
}
