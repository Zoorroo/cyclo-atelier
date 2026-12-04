import type { Metadata, Viewport } from "next";
import { Bricolage_Grotesque, Inter } from "next/font/google";

import { DemoRibbon } from "@/components/demo-ribbon";
import { getEnv } from "@/lib/env";
import { shop } from "@/lib/shop";
import "./globals.css";

const sans = Inter({ subsets: ["latin"], variable: "--font-inter", display: "swap" });
const display = Bricolage_Grotesque({ subsets: ["latin"], variable: "--font-bricolage", display: "swap" });

const site = getEnv().siteUrl;

export const metadata: Metadata = {
  metadataBase: new URL(site),
  title: {
    default: `${shop.name} — vélos reconditionnés à Grenoble`,
    template: `%s · ${shop.name}`,
  },
  description:
    "Vélos reconditionnés contrôlés en 80 points dans l'atelier de Grenoble. Garantie 2 ans, essai en boutique ou livraison prête à rouler.",
  applicationName: shop.name,
  openGraph: {
    type: "website",
    locale: "fr_FR",
    siteName: shop.name,
  },
};

export const viewport: Viewport = {
  themeColor: "#fafaf7",
  colorScheme: "light",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="fr" className={`${sans.variable} ${display.variable} h-full`}>
      <body className="min-h-full bg-paper font-sans text-ink antialiased">
        <a className="skip-link" href="#contenu">
          Aller au contenu
        </a>
        {children}
        <DemoRibbon />
      </body>
    </html>
  );
}
