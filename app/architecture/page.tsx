import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Architecture",
  description: "Architecture cible de la refonte headless cyclo.atelier : WooCommerce, Next.js, Meilisearch, Stripe.",
  alternates: { canonical: "/architecture" },
};

const BEFORE = [
  ["Thème WordPress + 34 extensions", "Chaque page assemblée à la demande, scripts tiers chargés partout"],
  ["Hébergement mutualisé", "Base de données sollicitée à chaque visite"],
  ["Images non optimisées", "Photos d'atelier en pleine résolution"],
  ["Mises à jour repoussées", "Peur de casser le site en production"],
] as const;

function Box({
  title,
  detail,
  tone = "neutral",
}: {
  title: string;
  detail: string;
  tone?: "neutral" | "bad" | "good" | "edge";
}) {
  const tones = {
    neutral: "border-[#333b49] bg-[#1b212b]",
    bad: "border-[#5a2c2c] bg-[#221819]",
    good: "border-[#24533f] bg-[#14211c]",
    edge: "border-[#2d4570] bg-[#151e2e]",
  };
  const detailColor = tone === "bad" ? "text-[#e7b4b4]" : "text-[#b7c0ce]";
  return (
    <div className={`rounded-[10px] border px-3.5 py-3 text-sm ${tones[tone]}`}>
      <b className="block">{title}</b>
      <small className={detailColor}>{detail}</small>
    </div>
  );
}

export default function ArchitecturePage() {
  return (
    <div className="px-4 pt-4 pb-28 md:px-12">
      <h1 className="text-[1.625rem] font-semibold">Refonte cyclo.atelier — architecture cible</h1>
      <p className="mt-2 max-w-3xl text-[#b7c0ce]">
        WooCommerce reste le back-office (catalogue, stocks, commandes) ; la vitrine devient une application Next.js rapide, servie en périphérie.
      </p>
      <div className="mt-8 grid gap-7 lg:grid-cols-[1fr_1.35fr]">
        <section className="rounded-2xl border border-[#262d39] bg-[#151a22] p-5">
          <h2 className="text-[13px] font-medium tracking-[0.1em] text-[#b7c0ce] uppercase">Avant — tout dans WordPress</h2>
          <div className="mt-4 space-y-2.5">
            {BEFORE.map(([title, detail]) => (
              <Box key={title} title={title} detail={detail} tone="bad" />
            ))}
          </div>
        </section>
        <section className="rounded-2xl border border-[#262d39] bg-[#151a22] p-5">
          <h2 className="text-[13px] font-medium tracking-[0.1em] text-[#b7c0ce] uppercase">Après — vitrine découplée</h2>
          <div className="mt-4 space-y-2">
            <div className="grid items-center gap-2 md:grid-cols-[1fr_auto_1fr_auto_1fr]">
              <Box title="Visiteur" detail="Mobile d'abord" tone="edge" />
              <span className="text-center text-[#5d6676]" aria-hidden="true">→</span>
              <Box title="CDN Vercel" detail="Pages pré-rendues + revalidation" tone="edge" />
              <span className="text-center text-[#5d6676]" aria-hidden="true">→</span>
              <Box title="Next.js" detail="App Router, images optimisées" tone="good" />
            </div>
            <div className="grid items-center gap-2 md:grid-cols-[1fr_auto_1fr_auto_1fr]">
              <Box title="Recherche" detail="Index produits (Meilisearch)" tone="good" />
              <span className="text-center text-[#5d6676]" aria-hidden="true">←</span>
              <Box title="Synchronisation" detail="Webhooks stock et prix → revalidation" tone="good" />
              <span className="text-center text-[#5d6676]" aria-hidden="true">←</span>
              <Box title="WooCommerce" detail="Back-office conservé, API REST" />
            </div>
            <div className="grid gap-2 md:grid-cols-3">
              <Box title="Paiement" detail="Stripe Checkout, commande écrite dans WooCommerce" />
              <Box title="Mesure" detail="Analytics respectueux + Web Vitals réels" />
              <Box title="Supervision" detail="Alertes erreurs et disponibilité" />
            </div>
          </div>
          <h2 className="mt-6 text-[13px] font-medium tracking-[0.1em] text-[#b7c0ce] uppercase">Budget de performance — objectifs du projet</h2>
          <table className="mt-2 w-full text-left text-sm">
            <thead>
              <tr className="border-b border-[#262d39] text-[#b7c0ce]">
                <th scope="col" className="py-2.5 pr-2 font-medium">Indicateur</th>
                <th scope="col" className="py-2.5 pr-2 font-medium">Objectif</th>
                <th scope="col" className="py-2.5 font-medium">Comment</th>
              </tr>
            </thead>
            <tbody>
              <tr className="border-b border-[#262d39]">
                <td className="py-2.5 pr-2">LCP (affichage principal)</td>
                <td className="py-2.5 pr-2 font-[family-name:var(--font-jetbrains)] text-xs">&lt; 2,5 s mobile</td>
                <td className="py-2.5">
                  Titre dans le HTML pré-rendu, illustration SVG inline{" "}
                  <span className="rounded-md bg-[#1f2a3a] px-1.5 py-0.5 text-[11px] text-[#c5d6f5]">seuil « bon » Google</span>
                </td>
              </tr>
              <tr className="border-b border-[#262d39]">
                <td className="py-2.5 pr-2">INP (réactivité)</td>
                <td className="py-2.5 pr-2 font-[family-name:var(--font-jetbrains)] text-xs">&lt; 200 ms</td>
                <td className="py-2.5">Pages serveur, formulaire natif, peu de JavaScript</td>
              </tr>
              <tr className="border-b border-[#262d39]">
                <td className="py-2.5 pr-2">CLS (stabilité)</td>
                <td className="py-2.5 pr-2 font-[family-name:var(--font-jetbrains)] text-xs">&lt; 0,1</td>
                <td className="py-2.5">Dimensions d'images réservées</td>
              </tr>
              <tr>
                <td className="py-2.5 pr-2">Poids JS page d'accueil</td>
                <td className="py-2.5 pr-2 font-[family-name:var(--font-jetbrains)] text-xs">&lt; 170 Ko</td>
                <td className="py-2.5">Composants serveur, panier en cookie HttpOnly</td>
              </tr>
            </tbody>
          </table>
        </section>
      </div>
      <ol className="mt-8 max-w-3xl list-decimal space-y-2 pl-5 text-sm leading-relaxed text-[#d5dbe6]">
        <li>WooCommerce reste le back-office. En démo, un adaptateur en mémoire sert le même contrat.</li>
        <li>La vitrine lit le catalogue et le met en cache (`use cache`, tag `products`, durée « hours »).</li>
        <li>Un webhook signé met à jour le stock puis invalide le tag et les pages.</li>
        <li>Le panier vit dans un cookie signé. Stripe Checkout, ou le mode démo, crée la commande côté WooCommerce.</li>
      </ol>
      <p className="mt-6 max-w-3xl text-xs text-[#b7c0ce]">
        Projet démo : objectifs de conception, contrôlés à chaque commit par Lighthouse CI sur la vitrine. Pas des mesures chez un client. Seuils Core Web Vitals : web.dev/vitals.
      </p>
    </div>
  );
}
