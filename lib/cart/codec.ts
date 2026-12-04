import { z } from "zod";

import { safeEqual, signHmacSha256 } from "@/lib/security/signature";

export const CART_COOKIE = "cyclo_cart";

const cartSchema = z.object({
  lines: z
    .array(
      z.object({
        productId: z.number().int().positive(),
        qty: z.number().int().positive().max(5),
      }),
    )
    .max(20),
});

export type Cart = z.infer<typeof cartSchema>;

export const emptyCart: Cart = { lines: [] };

export function encodeCart(cart: Cart, secret: string): string {
  const body = Buffer.from(JSON.stringify(cartSchema.parse(cart))).toString("base64url");
  const signature = signHmacSha256(body, secret, "base64url");
  return `${body}.${signature}`;
}

export function decodeCart(raw: string | undefined, secret: string): Cart {
  if (!raw) return emptyCart;
  const dot = raw.lastIndexOf(".");
  if (dot <= 0) return emptyCart;
  const body = raw.slice(0, dot);
  const signature = raw.slice(dot + 1);
  const expected = signHmacSha256(body, secret, "base64url");
  if (!safeEqual(expected, signature)) return emptyCart;
  try {
    const json: unknown = JSON.parse(Buffer.from(body, "base64url").toString("utf8"));
    const parsed = cartSchema.safeParse(json);
    return parsed.success ? parsed.data : emptyCart;
  } catch {
    return emptyCart;
  }
}

export function cartCount(cart: Cart): number {
  return cart.lines.reduce((sum, line) => sum + line.qty, 0);
}

export function upsertLine(cart: Cart, productId: number, qty: number, stock: number): Cart {
  const nextQty = Math.min(Math.max(qty, 0), Math.min(stock, 5));
  const lines = cart.lines.filter((line) => line.productId !== productId);
  if (nextQty < 1) return { lines };
  return { lines: [...lines, { productId, qty: nextQty }] };
}

export function removeLine(cart: Cart, productId: number): Cart {
  return { lines: cart.lines.filter((line) => line.productId !== productId) };
}

export function cartCookie(value: string, secure: boolean) {
  return {
    name: CART_COOKIE,
    value,
    options: {
      httpOnly: true,
      sameSite: "lax" as const,
      secure,
      path: "/",
      maxAge: 60 * 60 * 24 * 30,
    },
  };
}
