import { revalidateCatalog } from "@/lib/catalog/revalidate";
import { getCatalogRepository } from "@/lib/catalog/repository";
import { getEnv } from "@/lib/env";
import { invalidateMeiliSync } from "@/lib/search/meilisearch";
import { handleWooWebhook } from "@/lib/webhooks/woocommerce";

export async function POST(request: Request) {
  const env = getEnv();
  const result = await handleWooWebhook({
    rawBody: await request.text(),
    signature: request.headers.get("x-wc-webhook-signature"),
    topic: request.headers.get("x-wc-webhook-topic"),
    secret: env.woocommerceWebhookSecret,
    repository: getCatalogRepository(),
  });
  if (result.tags.length > 0 || result.paths.length > 0) {
    invalidateMeiliSync();
    revalidateCatalog(result.tags, result.paths);
  }
  return Response.json(result.body, { status: result.status });
}
