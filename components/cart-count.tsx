import { cookies } from "next/headers";

import { cartCount, CART_COOKIE, decodeCart } from "@/lib/cart/codec";
import { getEnv } from "@/lib/env";

export async function CartCount() {
  const jar = await cookies();
  const cart = decodeCart(jar.get(CART_COOKIE)?.value, getEnv().cartSecret);
  return <>Panier ({cartCount(cart)})</>;
}
