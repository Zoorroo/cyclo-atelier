import { z } from "zod";

import type { CatalogRepository } from "@/lib/catalog/types";
import { verifyWooWebhook } from "@/lib/security/signature";

const payloadSchema = z.object({
  id: z.number().int().positive().optional(),
  slug: z.string().optional(),
  stock_quantity: z.number().int().nullable().optional(),
  webhook_id: z.number().optional(),
});

export interface WebhookResult {
  status: number;
  body: Record<string, unknown>;
  tags: string[];
  paths: string[];
}

export async function handleWooWebhook(options: {
  rawBody: string;
  signature: string | null;
  topic: string | null;
  secret: string;
  repository: CatalogRepository;
}): Promise<WebhookResult> {
  if (!verifyWooWebhook(options.rawBody, options.signature, options.secret)) {
    return { status: 401, body: { error: "signature" }, tags: [], paths: [] };
  }

  let json: unknown;
  try {
    json = JSON.parse(options.rawBody) as unknown;
  } catch {
    return { status: 400, body: { error: "json" }, tags: [], paths: [] };
  }

  const parsed = payloadSchema.safeParse(json);
  if (!parsed.success) return { status: 400, body: { error: "payload" }, tags: [], paths: [] };
  const payload = parsed.data;
  const topic = options.topic ?? "";

  if (payload.webhook_id && payload.id === undefined) {
    return { status: 200, body: { ok: true, ping: true }, tags: [], paths: [] };
  }

  const productTopics = new Set(["product.created", "product.updated", "product.deleted", "product.restored"]);
  if (topic && !productTopics.has(topic)) {
    return { status: 200, body: { ok: true, ignored: topic }, tags: [], paths: [] };
  }

  if (!payload.id) return { status: 200, body: { ok: true, updated: false }, tags: [], paths: [] };

  let updated = false;
  if (topic === "product.deleted") {
    updated = await options.repository.updateStock(payload.id, 0);
  } else if (typeof payload.stock_quantity === "number") {
    updated = await options.repository.updateStock(payload.id, payload.stock_quantity);
  }

  const product = payload.slug ? null : await options.repository.getProductById(payload.id);
  const slug = payload.slug ?? product?.slug;
  const tags = ["products", ...(slug ? [`product:${slug}`] : [])];
  const paths = ["/", "/catalogue", ...(slug ? [`/produit/${slug}`] : [])];
  return { status: 200, body: { ok: true, updated }, tags, paths };
}
