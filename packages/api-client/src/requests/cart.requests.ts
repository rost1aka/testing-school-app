import type { AddToCartInput } from "@school/shared";
import type { ApiClient, RequestOptions } from "#client/api-client";

export interface CartLineDto {
  id: string;
  productId: string;
  slug: string;
  name: string;
  imageUrl: string;
  unitPriceCents: number;
  discountPercent: number;
  quantity: number;
  lineTotalCents: number;
  discountCents: number;
  payableCents: number;
}

export interface CartDto {
  id: string | null;
  itemCount: number;
  lines: CartLineDto[];
  subtotalCents: number;
  discountCents: number;
  payableCents: number;
}

// A signed-out visitor's cart is found through the `cart_token` cookie: pass it in `opts.cookies`.

export const getCart = (api: ApiClient, opts?: RequestOptions) => api.get<CartDto>("/cart", opts);

export const addCartItem = (api: ApiClient, input: AddToCartInput, opts?: RequestOptions) =>
  api.post<CartDto>("/cart/items", input, opts);

export const setCartLineQuantity = (api: ApiClient, lineId: string, quantity: number, opts?: RequestOptions) =>
  api.patch<CartDto>(`/cart/items/${lineId}`, { quantity }, opts);

export const removeCartLine = (api: ApiClient, lineId: string, opts?: RequestOptions) =>
  api.delete<CartDto>(`/cart/items/${lineId}`, opts);
