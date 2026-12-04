import { Footer } from "@/components/footer";
import { Header } from "@/components/header";

export default function BoutiqueLayout({ children }: LayoutProps<"/">) {
  return (
    <>
      <Header />
      <main id="contenu">{children}</main>
      <Footer />
    </>
  );
}
