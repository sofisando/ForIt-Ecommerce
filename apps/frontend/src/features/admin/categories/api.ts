import { api } from "@/shared/api/client";
import type { Category, Paginated } from "@/shared/api/types";

export function getAdminCategories(): Promise<Paginated<Category>> {
  return api.get<Paginated<Category>>("/categories?limit=100");
}

export function createCategory(name: string): Promise<Category> {
  return api.post<Category>("/categories/create", { name });
}

export function updateCategory(id: string, name: string): Promise<Category> {
  return api.patch<Category>(
    `/categories/update/${encodeURIComponent(id)}`,
    { name },
  );
}

export function deleteCategory(id: string): Promise<void> {
  return api.delete<void>(`/categories/delete/${encodeURIComponent(id)}`);
}
