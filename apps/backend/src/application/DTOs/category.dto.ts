import type { PaginationQueryDTO } from "./pagination.dto.js";

export interface CreateCategoryDTO {
  name: string;
}

export interface CategoryResponseDTO {
  id: string;
  name: string;
}

export interface UpdateCategoryDTO {
  name?: string | undefined;
}

export interface GetCategoryDTO extends PaginationQueryDTO {
  search?: string | undefined;
}

export interface GetCategoryByIdDTO {
  id: string;
}

export interface DeleteCategoryDTO {
  id: string;
}
