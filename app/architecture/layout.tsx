import Link from "next/link";
import { JetBrains_Mono } from "next/font/google";

import { Logo } from "@/components/logo";

const mono = JetBrains_Mono({ subsets: ["latin"], variable: "--font-jetbrains", display: "swap" });

export default function ArchitectureLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className={`${mono.variable} min-h-screen bg-[#0e1116] text-[#e7e9ee]`}>
      <header className="flex items-center justify-between px-4 py-5 md:px-12">
        <Logo tone="dark" />
        <Link href="/" className="text-sm text-[#b7c0ce] underline underline-offset-4">
          Retour à la boutique
        </Link>
      </header>
      <main id="contenu">{children}</main>
    </div>
  );
}
