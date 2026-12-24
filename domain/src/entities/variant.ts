import { InvalidVariantError } from "../errors/types-errors.js";
import { Money } from "../ValueObjects/Money.js";
import { Entity } from "../utils/types/entity";

export class Variant extends Entity {
  private _name: string = "";
  private _price: Money | null = null;
  private _stock: number = 0;

  constructor(params: {
    id: string;
    productId: string;
    name: string;
    price?: Money | null;
    stock?: number;
  }) {
    super(params.id);

    this.productId = params.productId;
    this.changeName(params.name);
    this.changePrice(params.price ?? null);
    this.changeStock(params.stock ?? 0);
  }

  public readonly productId: string;

  get name(): string {
    return this._name;
  }

  get price(): Money | null {
    return this._price;
  }

  get stock(): number {
    return this._stock;
  }

  changeName(name: string): void {
    const normalized = name.trim();

    if (!normalized) {
      throw new InvalidVariantError("Variant name is required");
    }

    this._name = normalized;
  }

  changePrice(price: Money | null): void {
    this._price = price;
  }

  changeStock(stock: number): void {
    if (!Number.isInteger(stock) || stock < 0) {
      throw new InvalidVariantError(
        "Variant stock must be a non-negative integer",
      );
    }

    this._stock = stock;
  }
}
