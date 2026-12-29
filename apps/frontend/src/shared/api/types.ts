export type Role = "ADMIN" | "CLIENT";

export interface User {
  id: string;
  name: string;
  email: string;
  role: Role;
}

export type DiscountType = "PERCENTAGE" | "FIXED_AMOUNT";

export interface ProductDiscount {
  id: string;
  name: string;
  type: DiscountType;
  value: number;
}

export interface ProductVariant {
  id: string;
  name: string;
  price: number | null;
  effectivePrice: number;
  finalPrice: number;
  discount: ProductDiscount | null;
  stock: number;
  imageUrl: string | null;
}

export interface Product {
  id: string;
  name: string;
  description: string;
  imageUrl: string;
  price: number;
  finalPrice: number;
  discount: ProductDiscount | null;
  stock: number;
  categoryId: string;
  variants?: ProductVariant[];
}

export interface ItemVariantSnapshot {
  id: string;
  name: string;
}

export interface Category {
  id: string;
  name: string;
}

export interface Paginated<T> {
  items: T[];
  total: number;
  page: number;
  limit: number;
}

export interface DiscountSnapshot {
  id: string;
  name: string;
  type: DiscountType | string;
  value: number;
  amount: number;
}

export interface CartItem {
  productId: string;
  name: string;
  imageUrl: string;
  originalPrice: number;
  price: number;
  stock: number;
  quantity: number;
  originalSubtotal: number;
  subtotal: number;
  discount: number;
  discountApplied: DiscountSnapshot | null;
  variantId?: string | null;
  variant?: ItemVariantSnapshot | null;
}

export interface CartCoupon {
  code: string;
  name: string;
  type: DiscountType;
  value: number;
  discount: number;
}

export interface Cart {
  id: string;
  userId: string;
  totalItems: number;
  subtotal: number;
  offerDiscount: number;
  couponDiscount: number;
  discountTotal: number;
  total: number;
  couponCode: string | null;
  coupon: CartCoupon | null;
  items: CartItem[];
  createdAt: string;
  updatedAt: string;
}

export type OrderState =
  | "PENDING"
  | "ACCEPTED"
  | "READY"
  | "CANCELED"
  | "DELIVERED";

export interface OrderItem {
  productId: string;
  name: string;
  imageUrl: string;
  unitPrice: number;
  originalUnitPrice: number;
  discount: number;
  discountApplied: DiscountSnapshot | null;
  variant?: ItemVariantSnapshot | null;
  quantity: number;
  subtotal: number;
}

export interface OrderCoupon {
  code: string;
  name: string;
  type: string;
  value: number;
  amount: number;
}

export interface Order {
  id: string;
  userId: string;
  customerName: string;
  customerEmail: string;
  state: OrderState;
  subtotal: number;
  offerDiscount: number;
  couponDiscount: number;
  discountTotal: number;
  couponCode: string | null;
  coupon: OrderCoupon | null;
  total: number;
  date: string;
  items: OrderItem[];
}

export interface OrderFilters {
  page?: number;
  limit?: number;
  state?: OrderState;
}

export interface LoginResponse {
  token: string;
  user: User;
}

export interface ProductFilters {
  page?: number;
  limit?: number;
  search?: string;
  categoryId?: string;
  minPrice?: number;
  maxPrice?: number;
}

export interface ProductListResponse {
  items: Product[];
}

export interface Discount {
  id: string;
  name: string;
  type: DiscountType;
  value: number;
  code: string | null;
  active: boolean;
  dateFrom: string;
  dateTo: string;
  productsApplied: string[];
  categoriesApplied: string[];
}

export interface DiscountFilters {
  page?: number;
  limit?: number;
  search?: string;
  kind?: "offer" | "coupon";
}

export interface CreateDiscountInput {
  name: string;
  type: DiscountType;
  value: number;
  code: string | null;
  active: boolean;
  dateFrom: string;
  dateTo: string;
  productsApplied: string[];
  categoriesApplied: string[];
}

export type UpdateDiscountInput = Partial<CreateDiscountInput>;
