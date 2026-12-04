import type { Condition } from "@/lib/catalog/types";
import { CONDITION_LABELS } from "@/lib/catalog/labels";

const STYLES: Record<Condition, string> = {
  "comme-neuf": "bg-[#e5f4ea] text-[#145c32]",
  "tres-bon": "bg-grade text-grade-ink",
  bon: "bg-[#f6f1e4] text-[#5c4314]",
};

export function GradeBadge({ condition }: { condition: Condition }) {
  return (
    <span className={`inline-flex rounded-full px-2 py-0.5 text-[11px] font-semibold ${STYLES[condition]}`}>
      {CONDITION_LABELS[condition]}
    </span>
  );
}
