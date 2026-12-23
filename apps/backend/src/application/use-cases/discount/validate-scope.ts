import {
  CategoryNotFoundError,
  ProductNotFoundError,
  type CategoryRepository,
  type ProductRepository,
} from "@forit/domain";

function uniqueIds(ids: string[]): string[] {
  return [...new Set(ids)];
}

export async function validateDiscountScope(
  {
    productsApplied = [],
    categoriesApplied = [],
  }: {
    productsApplied?: string[];
    categoriesApplied?: string[];
  },
  {
    productRepository,
    categoryRepository,
  }: {
    productRepository: ProductRepository;
    categoryRepository: CategoryRepository;
  },
): Promise<{ productsApplied: string[]; categoriesApplied: string[] }> {
  const products = uniqueIds(productsApplied);
  const categories = uniqueIds(categoriesApplied);

  if (products.length > 0) {
    const foundProducts = await productRepository.getByIds(products);
    const foundIds = new Set(foundProducts.map((product) => product.id));

    for (const productId of products) {
      if (!foundIds.has(productId)) {
        throw new ProductNotFoundError(productId);
      }
    }
  }

  for (const categoryId of categories) {
    const category = await categoryRepository.getById(categoryId);

    if (!category) {
      throw new CategoryNotFoundError();
    }
  }

  return { productsApplied: products, categoriesApplied: categories };
}
