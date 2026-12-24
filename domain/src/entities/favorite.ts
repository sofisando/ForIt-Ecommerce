import { Entity } from "../utils/types/entity";

export class Favorite extends Entity {
  constructor(params: {
    id: string;
    userId: string;
    productId: string;
    createdAt?: Date;
  }) {
    super(params.id);

    if (!params.userId || !params.productId) {
      throw new Error("Favorite is invalid");
    }

    this.userId = params.userId;
    this.productId = params.productId;
    this.createdAt = params.createdAt ?? new Date();
  }

  public readonly userId: string;
  public readonly productId: string;
  public readonly createdAt: Date;
}
