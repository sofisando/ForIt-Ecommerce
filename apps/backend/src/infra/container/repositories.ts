import { prisma } from "@infra/prisma/prisma.js";
import {
  CartRepositoryPrisma,
  CategoryRepositoryPrisma,
  DiscountRepositoryPrisma,
  FavoriteRepositoryPrisma,
  ImageUploadRepositoryPrisma,
  OrderRepositoryPrisma,
  ProductRepositoryPrisma,
  VariantRepositoryPrisma,
} from "@infra/repos/index.js";

export const cartRepository = new CartRepositoryPrisma(prisma);
export const categoryRepository = new CategoryRepositoryPrisma(prisma);
export const productRepository = new ProductRepositoryPrisma(prisma);
export const orderRepository = new OrderRepositoryPrisma(prisma);
export const discountRepository = new DiscountRepositoryPrisma(prisma);
export const favoriteRepository = new FavoriteRepositoryPrisma(prisma);
export const variantRepository = new VariantRepositoryPrisma(prisma);
export const imageUploadRepository = new ImageUploadRepositoryPrisma(prisma);
