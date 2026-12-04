import { shippingCents } from "@/lib/catalog/shipping";
import { StockConflictError, type CatalogRepository, type CreateOrderInput, type Order, type OrderLine, type Product } from "@/lib/catalog/types";
import { WooCommerceClient, WooCommerceError } from "@/lib/catalog/woocommerce-client";
import { mapWooProduct, wooOrderPayload } from "@/lib/catalog/woocommerce-mapper";

function metaValue(order: Record<string, unknown>, key: string): string | undefined {
  const meta = order.meta_data;
  if (!Array.isArray(meta)) return undefined;
  const found = meta.find((item) => item && typeof item === "object" && "key" in item && item.key === key);
  if (!found || typeof found !== "object" || !("value" in found)) return undefined;
  return found.value === undefined || found.value === null ? undefined : String(found.value);
}

function mapOrder(raw: unknown, fallbackLines: OrderLine[]): Order | null {
  if (!raw || typeof raw !== "object") return null;
  const order = raw as Record<string, unknown>;
  const id = order.id;
  if (typeof id !== "number") return null;
  const billing = (order.billing ?? {}) as Record<string, unknown>;
  const fulfillment = metaValue(order, "fulfillment") === "livraison" ? "livraison" : "atelier";
  const payment = metaValue(order, "payment_channel") === "stripe" ? "stripe" : "demo";
  const status = order.status === "processing" || order.status === "completed" ? "processing" : order.status === "cancelled" ? "cancelled" : "pending";
  const lineItems = Array.isArray(order.line_items) ? order.line_items : [];
  const lines: OrderLine[] = lineItems.length
    ? lineItems.flatMap((item) => {
        if (!item || typeof item !== "object") return [];
        const row = item as Record<string, unknown>;
        const productId = Number(row.product_id);
        const qty = Number(row.quantity);
        const name = typeof row.name === "string" ? row.name : "Vélo";
        const total = typeof row.total === "string" ? row.total : "0";
        const unit = qty > 0 ? Math.round((Number(total) * 100) / qty) : 0;
        return [{ productId, slug: "", name, qty, unitCents: unit }];
      })
    : fallbackLines;
  const subtotalCents = lines.reduce((sum, line) => sum + line.unitCents * line.qty, 0);
  const shipping = shippingCents(fulfillment);
  const address1 = typeof billing.address_1 === "string" ? billing.address_1 : undefined;
  return {
    id,
    number: `CA-${id}`,
    accessToken: metaValue(order, "access_token") ?? "",
    email: typeof billing.email === "string" ? billing.email : "",
    firstName: typeof billing.first_name === "string" ? billing.first_name : "",
    lastName: typeof billing.last_name === "string" ? billing.last_name : "",
    ...(typeof billing.phone === "string" && billing.phone ? { phone: billing.phone } : {}),
    fulfillment,
    ...(fulfillment === "livraison" && address1
      ? {
          address: {
            line1: address1,
            postcode: typeof billing.postcode === "string" ? billing.postcode : "",
            city: typeof billing.city === "string" ? billing.city : "",
          },
        }
      : {}),
    lines,
    subtotalCents,
    shippingCents: shipping,
    totalCents: subtotalCents + shipping,
    status,
    payment,
    ...(typeof order.transaction_id === "string" ? { stripeSessionId: order.transaction_id } : {}),
    createdAt: typeof order.date_created === "string" ? order.date_created : new Date().toISOString(),
  };
}

export class WooCommerceCatalogRepository implements CatalogRepository {
  readonly mode = "woocommerce" as const;

  constructor(private readonly client: WooCommerceClient) {}

  async listProducts(): Promise<Product[]> {
    const products: Product[] = [];
    for (let page = 1; page <= 20; page += 1) {
      const batch = await this.client.listProducts(page);
      for (const item of batch) {
        const mapped = mapWooProduct(item);
        if (mapped) products.push(mapped);
      }
      if (batch.length < 100) break;
    }
    return products;
  }

  async getProductBySlug(slug: string): Promise<Product | null> {
    const rows = await this.client.getProductsBySlug(slug);
    const first = rows[0];
    return first ? mapWooProduct(first) : null;
  }

  async getProductById(id: number): Promise<Product | null> {
    try {
      return mapWooProduct(await this.client.getProduct(id));
    } catch (error) {
      if (error instanceof WooCommerceError && error.status === 404) return null;
      throw error;
    }
  }

  async updateStock(productId: number, stock: number): Promise<boolean> {
    if (stock < 0) return false;
    await this.client.updateProduct(productId, { manage_stock: true, stock_quantity: stock });
    return true;
  }

  async createOrder(input: CreateOrderInput): Promise<Order> {
    const resolved: Array<{ product: Product; qty: number }> = [];
    for (const line of input.lines) {
      const product = await this.getProductById(line.productId);
      if (!product || line.qty < 1 || line.qty > product.stock) throw new StockConflictError(line.productId);
      resolved.push({ product, qty: line.qty });
    }
    const delivery = shippingCents(input.fulfillment);
    const created = await this.client.createOrder(
      wooOrderPayload({
        status: input.status,
        payment: input.payment,
        email: input.email,
        firstName: input.firstName,
        lastName: input.lastName,
        ...(input.phone ? { phone: input.phone } : {}),
        fulfillment: input.fulfillment,
        ...(input.address ? { address: input.address } : {}),
        lines: input.lines,
        shippingCents: delivery,
        accessToken: input.accessToken,
        ...(input.stripeSessionId ? { stripeSessionId: input.stripeSessionId } : {}),
      }),
    );
    for (const line of resolved) {
      await this.updateStock(line.product.id, line.product.stock - line.qty);
    }
    const fallback: OrderLine[] = resolved.map((line) => ({
      productId: line.product.id,
      slug: line.product.slug,
      name: line.product.name,
      qty: line.qty,
      unitCents: line.product.priceCents,
    }));
    const order = mapOrder(created, fallback);
    if (!order) throw new Error("WooCommerce n'a pas renvoyé de commande lisible.");
    return order;
  }

  async getOrder(id: number): Promise<Order | null> {
    try {
      return mapOrder(await this.client.getOrder(id), []);
    } catch (error) {
      if (error instanceof WooCommerceError && error.status === 404) return null;
      throw error;
    }
  }

  async markOrderPaid(id: number, stripeSessionId?: string): Promise<Order | null> {
    const current = await this.getOrder(id);
    if (!current || current.status === "cancelled") return current;
    const updated = await this.client.updateOrder(id, {
      status: "processing",
      set_paid: true,
      ...(stripeSessionId ? { transaction_id: stripeSessionId } : {}),
    });
    return mapOrder(updated, current.lines);
  }

  async cancelOrder(id: number): Promise<Order | null> {
    const current = await this.getOrder(id);
    if (!current || current.status !== "pending") return current;
    for (const line of current.lines) {
      const product = await this.getProductById(line.productId);
      if (product) await this.updateStock(product.id, product.stock + line.qty);
    }
    const updated = await this.client.updateOrder(id, { status: "cancelled" });
    return mapOrder(updated, current.lines);
  }
}
