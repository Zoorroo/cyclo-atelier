import Link from "next/link";

import { cx } from "@/lib/cx";

export function Logo({ tone = "light" }: { tone?: "light" | "dark" }) {
  return (
    <Link
      href="/"
      className={cx(
        "font-display text-2xl font-extrabold tracking-tight",
        tone === "dark" ? "text-hero-text" : "text-ink",
      )}
    >
      cyclo<span className="text-[#E4572E]">.</span>atelier
    </Link>
  );
}
