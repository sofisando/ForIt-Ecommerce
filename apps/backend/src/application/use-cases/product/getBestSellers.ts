import type { GetBestSellersDTO } from "@app/DTOs/index.js";
import type { Product, ProductRepository } from "@forit/domain";

interface GetBestSellersDeps {
  productRepository: ProductRepository;
}

export async function getBestSellers(
  { productRepository }: GetBestSellersDeps,
  dto: GetBestSellersDTO,
): Promise<Product[]> {
  return productRepository.getBestSellers(dto.limit);
}
