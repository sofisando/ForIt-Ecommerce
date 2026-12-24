import type { Variant } from "../entities/variant.js";
import type { Repository } from "../utils/types/repository.js";

export interface VariantRepository extends Repository<Variant> {
  getByIds: (ids: string[]) => Promise<Variant[]>;
  getByProductId: (productId: string) => Promise<Variant[]>;
  getByProductIds: (productIds: string[]) => Promise<Variant[]>;
}
