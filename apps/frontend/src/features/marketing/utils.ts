import type { Discount } from "@/shared/api/types";

interface NamedItem {
  id: string;
  name: string;
}

export function describeDiscountScope(
  discount: Pick<Discount, "categoriesApplied" | "productsApplied">,
  categories: NamedItem[],
  products: NamedItem[],
): string[] {
  if (
    discount.categoriesApplied.length === 0 &&
    discount.productsApplied.length === 0
  ) {
    return ["Todo el catálogo"];
  }

  const categoryNames = new Map(
    categories.map((category) => [category.id, category.name]),
  );
  const productNames = new Map(
    products.map((product) => [product.id, product.name]),
  );

  return [
    ...discount.categoriesApplied.map(
      (id) => categoryNames.get(id) ?? "Categoría",
    ),
    ...discount.productsApplied.map((id) => productNames.get(id) ?? "Producto"),
  ];
}
