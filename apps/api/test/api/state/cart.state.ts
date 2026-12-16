import { randomUUID } from "node:crypto";
import { Product } from "@prisma/client";
import { CartOwner, CartService, CartView } from "@src/cart/cart.service";
import { UserProfile } from "@src/users/users.service";
import { getService } from "@test/api/setup/app";
import { registerCleanup } from "@test/api/state/cleanup";
import { deleteGuestCart } from "@test/api/state/sql/cart.sql";

/** A signed-out visitor: a cart token of their own, whose cart is removed after the test. */
export function guestOwner(): CartOwner {
  const guestToken = randomUUID();
  registerCleanup(`guest cart ${guestToken}`, () => deleteGuestCart(guestToken));
  return { userId: null, guestToken };
}

/** A signed-in visitor. Their cart is removed with the user (FK cascade). */
export function userOwner(user: Pick<UserProfile, "id">): CartOwner {
  return { userId: user.id, guestToken: null };
}

/** Puts `quantity` of `product` in the owner's cart through CartService.addItem. */
export function addToCart(owner: CartOwner, product: Pick<Product, "id">, quantity = 1): Promise<CartView> {
  return getService(CartService).addItem(owner, { productId: product.id, quantity });
}

/** Native read: CartService.getCart. */
export function findCart(owner: CartOwner): Promise<CartView> {
  return getService(CartService).getCart(owner);
}
