import { cookies } from "next/headers";

import { CART_COOKIE, cartCookie, decodeCart, emptyCart, encodeCart, removeLine, upsertLine, type Cart } from "@/lib/cart/codec";
import { getCatalogRepository } from "@/lib/catalog/repository";
import { getEnv, type Env } from "@/lib/env";
import { isSecureRequest, redirectToPath } from "@/lib/http";

function safeNext(value: FormDataEntryValue | null, fallback: string): string {
  if (typeof value !== "string" || !value.startsWith("/") || value.startsWith("//") || value.includes("\\")) return fallback;
  return value;
}

function redirectWith(request: Request, path: string, cart: Cart, env: Env) {
  const response = redirectToPath(request, path);
  const cookie = cartCookie(encodeCart(cart, env.cartSecret), isSecureRequest(request));
  response.cookies.set(cookie.name, cookie.value, cookie.options);
  return response;
}

export async function POST(request: Request) {
  const form = await request.formData();
  const intent = String(form.get("intent") ?? "");
  const productId = Number(form.get("productId"));
  const qty = Number(form.get("qty") ?? 1);
  const env = getEnv();
  const jar = await cookies();
  let cart = decodeCart(jar.get(CART_COOKIE)?.value, env.cartSecret);
  const repository = getCatalogRepository();
  const product = Number.isInteger(productId) ? await repository.getProductById(productId) : null;

  if (intent === "add") {
    if (!product || product.stock < 1) {
      const back = product ? `/produit/${product.slug}?erreur=stock` : "/catalogue?erreur=stock";
      return redirectWith(request, back, cart, env);
    }
    const current = cart.lines.find((line) => line.productId === product.id)?.qty ?? 0;
    const added = Number.isFinite(qty) && qty > 0 ? qty : 1;
    cart = upsertLine(cart, product.id, current + added, product.stock);
    return redirectWith(request, "/panier", cart, env);
  }

  if (intent === "set" && product) {
    cart = upsertLine(cart, product.id, Number.isFinite(qty) ? qty : 1, product.stock);
  } else if (intent === "remove" && Number.isInteger(productId)) {
    cart = removeLine(cart, productId);
  } else if (intent === "clear") {
    cart = emptyCart;
  }

  return redirectWith(request, safeNext(form.get("next"), "/panier"), cart, env);
}
