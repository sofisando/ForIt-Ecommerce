import { Cart, CartRepository, type PaginatedResult, type PaginationOptions } from "@forit/domain";
import { PrismaClient } from "@infra/generated/prisma/client.js";
import { CartMapper } from "@infra/mappers/cart.mapper.js";


export class CartRepositoryPrisma implements CartRepository {
  private db: PrismaClient;

  constructor(db: PrismaClient) {
    //acá va el tipo de PrismaClient
    this.db = db;
  }

  async getById(id: string): Promise<Cart | null> {
    const result = await this.db.cart.findUnique({
      where: { id },
      include: {
        items: true,
      },
    });

    if (!result) return null;

    return CartMapper.toDomain(result);
  }

  async getAll(
    filters: any,
    { skip, take }: PaginationOptions,
  ): Promise<PaginatedResult<Cart>> {
    const [results, total] = await Promise.all([
      this.db.cart.findMany({
        where: filters,
        orderBy: [{ createdAt: "asc" }, { id: "asc" }],
        skip,
        take,
        include: {
          items: true,
        },
      }),
      this.db.cart.count({ where: filters }),
    ]);

    return {
      items: results.map(CartMapper.toDomain),
      total,
    };
  }

  async save(cart: Cart): Promise<void> {
    await this.db.cart.upsert({
      where: { id: cart.id },
      create: {
        id: cart.id,
        userId: cart.userId,
        couponCode: cart.couponCode,
        items: {
          create: cart.items.map((item) => ({
            id: item.id,
            productId: item.productId,
            variantId: item.variantId,
            quantity: item.quantity,
          })),
        },
      },
      update: {
        couponCode: cart.couponCode,
        items: {
          //borra todo y vuelve a llenar con los que trae el carrito, esto se puede cambiar despues pero mientras que quede así
          deleteMany: {},
          create: cart.items.map((item) => ({
            id: item.id,
            productId: item.productId,
            variantId: item.variantId,
            quantity: item.quantity,
          })),
        },
      },
    });
  }

  async delete(id: string): Promise<void> {
    await this.db.cart.delete({
      where: { id },
    });
  }

  async getCartByUserId(userId: string): Promise<Cart | null> {
    const result = await this.db.cart.findUnique({
      where: { userId },
      include: {
        items: true,
      },
    });

    if (!result) return null;

    return CartMapper.toDomain(result);
  }
}
