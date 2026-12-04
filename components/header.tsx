import Link from "next/link";
import { Suspense } from "react";

import { CartCount } from "@/components/cart-count";
import { Logo } from "@/components/logo";

const LINKS = [
  { href: "/catalogue?usage=ville", label: "Vélos de ville" },
  { href: "/catalogue?assistance=electrique", label: "Électriques" },
  { href: "/catalogue?usage=gravel", label: "Gravel" },
  { href: "/atelier", label: "Atelier & réparation" },
  { href: "/reprise", label: "Reprise" },
] as const;

export function Header() {
  return (
    <header className="px-4 pt-4 md:px-12">
      <div className="flex items-center justify-between gap-4">
        <Logo />
        <nav aria-label="Rayons" className="hidden items-center gap-7 text-sm lg:flex">
          {LINKS.map((link) => (
            <Link key={link.href} href={link.href} className="py-2 hover:text-accent">
              {link.label}
            </Link>
          ))}
        </nav>
        <div className="flex items-center gap-4 text-sm">
          <Link href="/catalogue#filtres" className="hidden py-2 md:inline">
            Rechercher
          </Link>
          <Link href="/compte" className="hidden py-2 md:inline">
            Compte
          </Link>
          <Link href="/panier" className="inline-flex min-h-11 items-center tabular-nums">
            <Suspense fallback={<>Panier (0)</>}>
              <CartCount />
            </Suspense>
          </Link>
        </div>
      </div>
      <nav aria-label="Rayons" className="mt-2 flex gap-4 overflow-x-auto pb-1 text-sm lg:hidden">
        {LINKS.map((link) => (
          <Link key={link.href} href={link.href} className="inline-flex min-h-11 shrink-0 items-center">
            {link.label}
          </Link>
        ))}
      </nav>
    </header>
  );
}
