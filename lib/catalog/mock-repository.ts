import { shippingCents } from "@/lib/catalog/shipping";
import { seedProducts } from "@/lib/catalog/seed";
import { StockConflictError, type CatalogRepository, type CreateOrderInput, type Order, type Product } from "@/lib/catalog/types";

export class MockCatalogRepository implements CatalogRepository {
  readonly mode = "mock" as const;
  private products: Product[];
  private readonly orders = new Map<number, Order>();
  private nextOrderId = 4821;

  constructor(products: Product[] = seedProducts()) {
    this.products = products.map((product) => ({
      ...product,
      checklist: product.checklist.map((item) => ({ ...item })),
      pickup: [...product.pickup],
    }));
  }

  async listProducts(): Promise<Product[]> {
    return this.products.map((product) => this.clone(product));
  }

  async getProductBySlug(slug: string): Promise<Product | null> {
    const product = this.products.find((item) => item.slug === slug);
    return product ? this.clone(product) : null;
  }

  async getProductById(id: number): Promise<Product | null> {
    const product = this.products.find((item) => item.id === id);
    return product ? this.clone(product) : null;
  }

  async updateStock(productId: number, stock: number): Promise<boolean> {
    const index = this.products.findIndex((product) => product.id === productId);
    const current = this.products[index];
    if (!current || stock < 0) return false;
    this.products[index] = { ...current, stock };
    return true;
  }

  async createOrder(input: CreateOrderInput): Promise<Order> {
    const resolved = input.lines.map((line) => {
      const product = this.products.find((item) => item.id === line.productId);
      if (!product || line.qty < 1 || line.qty > product.stock) {
        throw new StockConflictError(line.productId);
      }
      return { product, qty: line.qty };
    });

    for (const line of resolved) {
      await this.updateStock(line.product.id, line.product.stock - line.qty);
    }

    const lines = resolved.map((line) => ({
      productId: line.product.id,
      slug: line.product.slug,
      name: line.product.name,
      qty: line.qty,
      unitCents: line.product.priceCents,
    }));
    const subtotalCents = lines.reduce((sum, line) => sum + line.unitCents * line.qty, 0);
    const delivery = shippingCents(input.fulfillment);
    const id = this.nextOrderId;
    this.nextOrderId += 1;
    const order: Order = {
      id,
      number: `CA-${id}`,
      accessToken: input.accessToken,
      email: input.email,
      firstName: input.firstName,
      lastName: input.lastName,
      ...(input.phone ? { phone: input.phone } : {}),
      fulfillment: input.fulfillment,
      ...(input.address ? { address: input.address } : {}),
      lines,
      subtotalCents,
      shippingCents: delivery,
      totalCents: subtotalCents + delivery,
      status: input.status,
      payment: input.payment,
      ...(input.stripeSessionId ? { stripeSessionId: input.stripeSessionId } : {}),
      createdAt: new Date().toISOString(),
    };
    this.orders.set(id, order);
    return structuredClone(order);
  }

  async getOrder(id: number): Promise<Order | null> {
    const order = this.orders.get(id);
    return order ? structuredClone(order) : null;
  }

  async markOrderPaid(id: number, stripeSessionId?: string): Promise<Order | null> {
    const order = this.orders.get(id);
    if (!order || order.status === "cancelled") return order ? structuredClone(order) : null;
    const next: Order = {
      ...order,
      status: "processing",
      ...(stripeSessionId ? { stripeSessionId } : {}),
    };
    this.orders.set(id, next);
    return structuredClone(next);
  }

  async cancelOrder(id: number): Promise<Order | null> {
    const order = this.orders.get(id);
    if (!order) return null;
    if (order.status !== "pending") return structuredClone(order);
    for (const line of order.lines) {
      const product = this.products.find((item) => item.id === line.productId);
      if (product) await this.updateStock(product.id, product.stock + line.qty);
    }
    const next: Order = { ...order, status: "cancelled" };
    this.orders.set(id, next);
    return structuredClone(next);
  }

  private clone(product: Product): Product {
    return {
      ...product,
      pickup: [...product.pickup],
      checklist: product.checklist.map((item) => ({ ...item })),
    };
  }
}
