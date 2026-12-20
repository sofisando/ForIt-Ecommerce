import type { PaginationQueryDTO } from "../pagination.dto.js";

export interface GetProductsDTO extends PaginationQueryDTO {
  search?: string | undefined;
  categoryId?: string | undefined;
  minPrice?: number | undefined;
  maxPrice?: number | undefined;
}
