import type { Entity } from "./entity.js";

export interface PaginationOptions {
  skip: number;
  take: number;
}

export interface PaginatedResult<TEntity> {
  items: TEntity[];
  total: number;
}

export interface Repository<TEntity extends Entity>
  extends RepositoryQuery<TEntity>,
    RepositoryStorage<TEntity> {}

interface RepositoryQuery<TEntity extends Entity> {
  getById: (id: string) => Promise<TEntity | null>;
  getAll: (
    filters: any,
    pagination: PaginationOptions,
  ) => Promise<PaginatedResult<TEntity>>;
}

interface RepositoryStorage<TEntity extends Entity> {
  save(entity: TEntity): Promise<void>;
  delete: (id: string) => Promise<void>;
}
