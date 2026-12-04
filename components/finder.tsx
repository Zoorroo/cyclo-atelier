import { ASSISTANCES, FRAME_SIZES, PICKUPS, USAGES } from "@/lib/catalog/types";
import { ASSISTANCE_LABELS, PICKUP_LABELS, USAGE_HINTS, USAGE_LABELS } from "@/lib/catalog/labels";
import { FRAME_RANGES } from "@/lib/catalog/sizing";
import { buttonSolid } from "@/components/button-styles";

export function Finder({ countLabel }: { countLabel: string }) {
  return (
    <form
      id="trouver"
      action="/catalogue"
      method="get"
      className="relative z-10 mx-4 -mt-8 scroll-mt-24 rounded-2xl bg-white p-3 shadow-[0_12px_40px_rgba(0,0,0,0.12)] md:mx-24 md:grid md:grid-cols-[1fr_1fr_1fr_1fr_auto] md:items-center md:gap-2 md:p-3.5"
    >
      <div className="grid grid-cols-2 gap-2 md:contents">
        <label className="px-3 py-2 md:border-r md:border-line">
          <span className="block text-[11px] tracking-[0.06em] text-muted uppercase">Usage</span>
          <select name="usage" defaultValue="ville" className="mt-1 w-full bg-transparent text-sm font-medium">
            {USAGES.map((usage) => (
              <option key={usage} value={usage}>
                {USAGE_LABELS[usage]} · {USAGE_HINTS[usage]}
              </option>
            ))}
          </select>
        </label>
        <label className="px-3 py-2 md:border-r md:border-line">
          <span className="block text-[11px] tracking-[0.06em] text-muted uppercase">Taille</span>
          <select name="taille" defaultValue="M" className="mt-1 w-full bg-transparent text-sm font-medium">
            {FRAME_SIZES.map((size) => (
              <option key={size} value={size}>
                {FRAME_RANGES[size].label}
              </option>
            ))}
          </select>
        </label>
        <label className="px-3 py-2 md:border-r md:border-line">
          <span className="block text-[11px] tracking-[0.06em] text-muted uppercase">Assistance</span>
          <select name="assistance" defaultValue="electrique" className="mt-1 w-full bg-transparent text-sm font-medium">
            {ASSISTANCES.map((assistance) => (
              <option key={assistance} value={assistance}>
                {ASSISTANCE_LABELS[assistance]}
              </option>
            ))}
          </select>
        </label>
        <label className="px-3 py-2">
          <span className="block text-[11px] tracking-[0.06em] text-muted uppercase">Retrait</span>
          <select name="retrait" defaultValue="" className="mt-1 w-full bg-transparent text-sm font-medium">
            <option value="">Atelier ou livraison</option>
            {PICKUPS.map((pickup) => (
              <option key={pickup} value={pickup}>
                {PICKUP_LABELS[pickup]}
              </option>
            ))}
          </select>
        </label>
      </div>
      <button type="submit" className={`${buttonSolid} mt-2 w-full md:mt-0 md:w-auto`}>
        {countLabel}
      </button>
    </form>
  );
}
