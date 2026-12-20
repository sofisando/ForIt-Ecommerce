export const DEFAULT_PAGE = 1;
export const DEFAULT_LIMIT = 20;
export const MAX_LIMIT = 100;

export interface PaginationQueryDTO {
  page: number;
  limit: number;
}

export interface PaginatedResponseDTO<T> {
  items: T[];
  total: number;
  page: number;
  limit: number;
}
