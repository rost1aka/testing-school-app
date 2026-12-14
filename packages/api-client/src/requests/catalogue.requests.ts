import type { ApiClient } from "#client/api-client";

export interface CategoryDto {
  id: string;
  slug: string;
  name: string;
}

export interface ProductDto {
  id: string;
  slug: string;
  name: string;
  description: string;
  priceCents: number;
  discountPercent: number;
  effectivePriceCents: number;
  imageUrl: string;
  stock: number;
  categories: CategoryDto[];
}

export interface CataloguePageDto {
  items: ProductDto[];
  page: number;
  pageSize: number;
  total: number;
  totalPages: number;
}

/** The query string GET /products accepts. */
export interface ProductListQuery {
  q?: string;
  category?: string;
  minPrice?: number;
  maxPrice?: number;
  sort?: "name_asc" | "price_asc" | "price_desc";
  page?: number;
}

export const listProducts = (api: ApiClient, query: ProductListQuery = {}) =>
  api.get<CataloguePageDto>("/products", { query: { ...query } });

export const listCategories = (api: ApiClient) => api.get<CategoryDto[]>("/categories");
