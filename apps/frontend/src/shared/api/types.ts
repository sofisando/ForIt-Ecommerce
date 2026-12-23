export type Role = "ADMIN" | "CLIENT";

export interface User {
  id: string;
  name: string;
  email: string;
  role: Role;
}

export interface Product {
  id: string;
  name: string;
  description: string;
  imageUrl: string;
  price: number;
  stock: number;
  categoryId: string;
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

export interface CartItem {
  productId: string;
  name: string;
  imageUrl: string;
  price: number;
  stock: number;
  quantity: number;
  subtotal: number;
}

export interface Cart {
  id: string;
  userId: string;
  totalItems: number;
  total: number;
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
  quantity: number;
  subtotal: number;
}

export interface Order {
  id: string;
  userId: string;
  customerName: string;
  customerEmail: string;
  state: OrderState;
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
