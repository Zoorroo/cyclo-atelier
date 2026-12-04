import { loadProduct } from "@/lib/catalog/load";
import { renderBikeSvg } from "@/lib/media/bike-svg";

const SLUG = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

export async function GET(_request: Request, context: { params: Promise<{ slug: string }> }) {
  const { slug } = await context.params;
  if (!SLUG.test(slug)) return new Response("Introuvable", { status: 404 });
  const product = await loadProduct(slug);
  if (!product) return new Response("Introuvable", { status: 404 });
  return new Response(renderBikeSvg({ color: product.color, background: product.background }), {
    headers: {
      "Content-Type": "image/svg+xml; charset=utf-8",
      "Cache-Control": "public, max-age=86400",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
