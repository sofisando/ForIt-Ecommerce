import type {
  DiscountFilters,
  OrderFilters,
  ProductFilters,
} from "@/shared/api/types";

export const queryKeys = {
  me: ["me"] as const,
  cart: ["cart"] as const,
  favorites: ["favorites"] as const,
  myOrders: (filters: OrderFilters) => ["orders", "my", filters] as const,
  order: (id: string) => ["orders", "detail", id] as const,
  adminOrders: (filters: OrderFilters) =>
    ["admin", "orders", filters] as const,
  products: (filters: ProductFilters) => ["products", filters] as const,
  bestSellers: (limit: number) => ["products", "best-sellers", limit] as const,
  product: (id: string) => ["product", id] as const,
  categories: ["categories"] as const,
  adminProducts: (filters: ProductFilters) =>
    ["admin", "products", filters] as const,
  adminProduct: (id: string) => ["admin", "product", id] as const,
  adminCategories: ["admin", "categories"] as const,
  publicOffers: (filters: DiscountFilters) =>
    ["discounts", "offers", filters] as const,
  publicCoupons: (filters: DiscountFilters) =>
    ["discounts", "coupons", filters] as const,
  adminDiscounts: (filters: DiscountFilters) =>
    ["admin", "discounts", filters] as const,
  adminDiscount: (id: string) => ["admin", "discount", id] as const,
};
