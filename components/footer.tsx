import Link from "next/link";

import { Logo } from "@/components/logo";
import { shop } from "@/lib/shop";

const LINKS = [
  { href: "/catalogue", label: "Catalogue" },
  { href: "/atelier", label: "Atelier" },
  { href: "/reprise", label: "Reprise" },
  { href: "/architecture", label: "Architecture" },
  { href: "/mentions-legales", label: "Mentions légales" },
] as const;

export function Footer() {
  return (
    <footer className="mt-16 border-t border-line px-4 pt-10 pb-24 md:px-12">
      <div className="flex flex-col gap-8 md:flex-row md:justify-between">
        <div>
          <Logo />
          <p className="mt-3 max-w-sm text-sm leading-relaxed text-muted">
            {shop.street}, {shop.postcode} {shop.city}. {shop.hours}. Projet de démonstration : l'atelier, les vélos et les commandes sont fictifs.
          </p>
        </div>
        <ul className="flex flex-col gap-2 text-sm">
          {LINKS.map((link) => (
            <li key={link.href}>
              <Link href={link.href} className="underline decoration-line underline-offset-4 hover:text-accent">
                {link.label}
              </Link>
            </li>
          ))}
        </ul>
        <address className="text-sm not-italic leading-relaxed">
          <a className="underline decoration-line underline-offset-4" href={shop.phoneHref}>
            {shop.phone}
          </a>
          <br />
          <a className="underline decoration-line underline-offset-4" href={`mailto:${shop.email}`}>
            {shop.email}
          </a>
        </address>
      </div>
    </footer>
  );
}
