import { createHmac, timingSafeEqual } from "node:crypto";

export function signHmacSha256(payload: string, secret: string, encoding: "base64" | "base64url"): string {
  return createHmac("sha256", secret).update(payload).digest(encoding);
}

export function safeEqual(left: string, right: string): boolean {
  const a = Buffer.from(left);
  const b = Buffer.from(right);
  if (a.length !== b.length) return false;
  return timingSafeEqual(a, b);
}

/** WooCommerce sends a base64 HMAC-SHA256 of the raw request body. */
export function signWooWebhook(rawBody: string, secret: string): string {
  return signHmacSha256(rawBody, secret, "base64");
}

export function verifyWooWebhook(rawBody: string, signature: string | null, secret: string): boolean {
  if (!signature) return false;
  const expected = signWooWebhook(rawBody, secret);
  return safeEqual(expected, signature);
}
