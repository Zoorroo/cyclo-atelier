export class WooCommerceError extends Error {
  readonly status: number;
  readonly body: string;

  constructor(message: string, status: number, body: string) {
    super(message);
    this.name = "WooCommerceError";
    this.status = status;
    this.body = body;
  }
}

export interface WooClientOptions {
  baseUrl: string;
  consumerKey: string;
  consumerSecret: string;
  fetchImpl?: typeof fetch;
}

export class WooCommerceClient {
  constructor(private readonly options: WooClientOptions) {}

  listProducts(page: number): Promise<unknown[]> {
    return this.request<unknown[]>(`/products?per_page=100&page=${page}&status=publish`);
  }

  getProductsBySlug(slug: string): Promise<unknown[]> {
    return this.request<unknown[]>(`/products?slug=${encodeURIComponent(slug)}`);
  }

  getProduct(id: number): Promise<unknown> {
    return this.request<unknown>(`/products/${id}`);
  }

  updateProduct(id: number, payload: unknown): Promise<unknown> {
    return this.request<unknown>(`/products/${id}`, {
      method: "PUT",
      body: JSON.stringify(payload),
    });
  }

  createOrder(payload: unknown): Promise<unknown> {
    return this.request<unknown>("/orders", {
      method: "POST",
      body: JSON.stringify(payload),
    });
  }

  getOrder(id: number): Promise<unknown> {
    return this.request<unknown>(`/orders/${id}`);
  }

  updateOrder(id: number, payload: unknown): Promise<unknown> {
    return this.request<unknown>(`/orders/${id}`, {
      method: "PUT",
      body: JSON.stringify(payload),
    });
  }

  private async request<T>(path: string, init?: RequestInit): Promise<T> {
    const base = this.options.baseUrl.replace(/\/$/, "");
    const url = new URL(`${base}/wp-json/wc/v3${path}`);
    const token = Buffer.from(`${this.options.consumerKey}:${this.options.consumerSecret}`).toString("base64");
    const fetchImpl = this.options.fetchImpl ?? fetch;
    const response = await fetchImpl(url, {
      ...init,
      headers: {
        Accept: "application/json",
        Authorization: `Basic ${token}`,
        ...(init?.body ? { "Content-Type": "application/json" } : {}),
        ...init?.headers,
      },
    });
    const text = await response.text();
    if (!response.ok) {
      throw new WooCommerceError(`WooCommerce a répondu ${response.status} pour ${path}`, response.status, text);
    }
    return (text ? JSON.parse(text) : null) as T;
  }
}
