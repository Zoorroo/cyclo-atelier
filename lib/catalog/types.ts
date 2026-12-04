export const USAGES = ["ville", "route", "gravel", "vtt", "cargo"] as const;
export type Usage = (typeof USAGES)[number];

export const FRAME_SIZES = ["XS", "S", "M", "L", "XL", "TU"] as const;
export type FrameSize = (typeof FRAME_SIZES)[number];

export const ASSISTANCES = ["aucune", "electrique"] as const;
export type Assistance = (typeof ASSISTANCES)[number];

export const CONDITIONS = ["comme-neuf", "tres-bon", "bon"] as const;
export type Condition = (typeof CONDITIONS)[number];

export const PICKUPS = ["atelier", "livraison"] as const;
export type Pickup = (typeof PICKUPS)[number];

export const ORDER_STATUSES = ["pending", "processing", "cancelled"] as const;
export type OrderStatus = (typeof ORDER_STATUSES)[number];

export type RevisionStatus = "controle" | "regle" | "remplace";

export interface RevisionItem {
  category: string;
  label: string;
  status: RevisionStatus;
}

export interface Product {
  id: number;
  slug: string;
  name: string;
  summary: string;
  description: string;
  usage: Usage;
  size: FrameSize;
  riderHeightMin: number;
  riderHeightMax: number;
  assistance: Assistance;
  condition: Condition;
  priceCents: number;
  newPriceCents?: number;
  stock: number;
  frameMaterial: string;
  drivetrain: string;
  brakeType: string;
  wheelSize: string;
  weightKg: number;
  color: string;
  background: string;
  revisedAt: string;
  cardDetail: string;
  warrantyMonths: number;
  pickup: Pickup[];
  checklist: RevisionItem[];
}

export interface OrderLine {
  productId: number;
  slug: string;
  name: string;
  qty: number;
  unitCents: number;
}

export interface PostalAddress {
  line1: string;
  postcode: string;
  city: string;
}

export interface Order {
  id: number;
  number: string;
  accessToken: string;
  email: string;
  firstName: string;
  lastName: string;
  phone?: string;
  fulfillment: Pickup;
  address?: PostalAddress;
  lines: OrderLine[];
  subtotalCents: number;
  shippingCents: number;
  totalCents: number;
  status: OrderStatus;
  payment: "demo" | "stripe";
  stripeSessionId?: string;
  createdAt: string;
}

export interface CreateOrderInput {
  email: string;
  firstName: string;
  lastName: string;
  phone?: string;
  fulfillment: Pickup;
  address?: PostalAddress;
  lines: Array<{ productId: number; qty: number }>;
  status: OrderStatus;
  payment: Order["payment"];
  stripeSessionId?: string;
  accessToken: string;
}

export class StockConflictError extends Error {
  readonly productId: number;

  constructor(productId: number) {
    super(`Stock insuffisant pour le produit ${productId}`);
    this.name = "StockConflictError";
    this.productId = productId;
  }
}

export interface CatalogRepository {
  readonly mode: "mock" | "woocommerce";
  listProducts(): Promise<Product[]>;
  getProductBySlug(slug: string): Promise<Product | null>;
  getProductById(id: number): Promise<Product | null>;
  updateStock(productId: number, stock: number): Promise<boolean>;
  createOrder(input: CreateOrderInput): Promise<Order>;
  getOrder(id: number): Promise<Order | null>;
  markOrderPaid(id: number, stripeSessionId?: string): Promise<Order | null>;
  cancelOrder(id: number): Promise<Order | null>;
}
