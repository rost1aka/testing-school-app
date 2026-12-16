import { describe, expect, test } from "vitest";
import { ApiResponse, CartDto, findSetCookie, setCookieValue } from "@school/api-client";
import { createApi } from "@test/api/setup/app";
import { issueToken } from "@test/api/state/auth.state";
import { addToCart, findCart, guestOwner, userOwner } from "@test/api/state/cart.state";
import { createProduct } from "@test/api/state/catalogue.state";
import { registerCleanup } from "@test/api/state/cleanup";
import { deleteGuestCart } from "@test/api/state/sql/cart.sql";
import { createUser, TestUser } from "@test/api/state/users.state";

// Source of truth for docs/test-cases/cart/cart.md
async function signedIn(user: TestUser) {
  const api = createApi();
  api.setToken(await issueToken(user));
  return api;
}

/** A signed-out POST /cart/items may start a guest cart: register its removal before any expect. */
function cleanUpGuestCart(res: ApiResponse): void {
  if (!findSetCookie(res, "cart_token")) return;
  const token = setCookieValue(res, "cart_token");
  registerCleanup("guest cart", () => deleteGuestCart(token));
}

const pen = () => createProduct({ name: "Pen", priceCents: 350, stock: 40 });
const dock = () => createProduct({ name: "Docking station", priceCents: 1999, discountPercent: 25, stock: 9 });

describe("GET /cart", () => {
  test("CART-01: is empty for a visitor who has never added anything", async () => {
    const res = await createApi().request<CartDto>({ method: "GET", url: "/cart" });

    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({ itemCount: 0, lines: [], payableCents: 0 });
  });

  test("CART-02: a signed-in user's cart is kept apart from a signed-out visitor's", async () => {
    const user = await createUser();
    const dockProduct = await dock();
    const penProduct = await pen();
    const guest = guestOwner();
    await addToCart(userOwner(user), dockProduct);
    await addToCart(guest, penProduct);
    const api = await signedIn(user);

    const res = await api.request<CartDto>({ method: "GET", url: "/cart" });

    expect(res.status).toBe(200);
    expect(res.body.lines.map((line) => line.productId)).toEqual([dockProduct.id]);
    expect((await findCart(guest)).lines.map((line) => line.productId)).toEqual([penProduct.id]);
  });
});

describe("POST /cart/items", () => {
  describe("happy path", () => {
    test("CART-03: gives a signed-out visitor a cart of their own, and a cookie to find it again", async () => {
      const penProduct = await pen();

      const res = await createApi().request<CartDto>({
        method: "POST",
        url: "/cart/items",
        body: { productId: penProduct.id, quantity: 1 },
      });
      cleanUpGuestCart(res);

      expect(res.status).toBe(200);
      expect(res.body.itemCount).toBe(1);
      expect(res.body.lines).toMatchObject([{ productId: penProduct.id, name: "Pen", quantity: 1 }]);
      const guest = { userId: null, guestToken: setCookieValue(res, "cart_token") };
      expect((await findCart(guest)).lines.map((line) => line.productId)).toEqual([penProduct.id]);
    });

    test("CART-04: reports the line totals, the discount and what is payable", async () => {
      const user = await createUser();
      const dockProduct = await dock();
      const penProduct = await pen();
      await addToCart(userOwner(user), dockProduct, 1);
      const api = await signedIn(user);

      const res = await api.request<CartDto>({
        method: "POST",
        url: "/cart/items",
        body: { productId: penProduct.id, quantity: 2 },
      });

      expect(res.status).toBe(200);
      // 1 x 1999 at 25% off is 1999 less 500 (499.75 rounded) = 1499.
      // 2 x 350 at no discount is 700. Subtotal 2699, off 500, payable 2199.
      expect(res.body).toMatchObject({ itemCount: 3, subtotalCents: 2699, discountCents: 500, payableCents: 2199 });
      expect(res.body.lines.find((line) => line.productId === dockProduct.id)).toMatchObject({
        lineTotalCents: 1999,
        discountCents: 500,
        payableCents: 1499,
      });
    });
  });

  describe("validation", () => {
    test("CART-05: a quantity below one returns 400 and starts no cart", async () => {
      const penProduct = await pen();

      const res = await createApi().request<{ code: string; fieldErrors: Record<string, string[]> }>({
        method: "POST",
        url: "/cart/items",
        body: { productId: penProduct.id, quantity: 0 },
      });
      cleanUpGuestCart(res);

      expect(res.status).toBe(400);
      expect(res.body.code).toBe("VALIDATION_FAILED");
      expect(res.body.fieldErrors.quantity).toEqual(["Quantity must be at least 1"]);
      expect(findSetCookie(res, "cart_token")).toBeUndefined();
    });
  });

  describe("not found", () => {
    test("CART-06: a product that does not exist returns 404", async () => {
      const res = await createApi().request<{ code: string }>({
        method: "POST",
        url: "/cart/items",
        body: { productId: "prd_nope", quantity: 1 },
      });
      cleanUpGuestCart(res);

      expect(res.status).toBe(404);
      expect(res.body.code).toBe("NOT_FOUND");
    });
  });
});

describe("PATCH /cart/items/:id", () => {
  test("CART-07: changes a line's quantity", async () => {
    const user = await createUser();
    const owner = userOwner(user);
    const { lines } = await addToCart(owner, await pen(), 1);
    const api = await signedIn(user);

    const res = await api.request<CartDto>({ method: "PATCH", url: `/cart/items/${lines[0].id}`, body: { quantity: 2 } });

    expect(res.status).toBe(200);
    expect(res.body.itemCount).toBe(2);
    expect(res.body.lines[0]).toMatchObject({ quantity: 2, lineTotalCents: 700, payableCents: 700 });
    expect((await findCart(owner)).lines).toMatchObject([{ id: lines[0].id, quantity: 2 }]);
  });

  test("CART-08: a quantity of zero removes the line", async () => {
    const user = await createUser();
    const owner = userOwner(user);
    const { lines } = await addToCart(owner, await pen(), 1);
    const api = await signedIn(user);

    const res = await api.request<CartDto>({ method: "PATCH", url: `/cart/items/${lines[0].id}`, body: { quantity: 0 } });

    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({ lines: [], itemCount: 0 });
    expect((await findCart(owner)).lines).toEqual([]);
  });
});

describe("DELETE /cart/items/:id", () => {
  test("CART-09: deletes a line", async () => {
    const user = await createUser();
    const owner = userOwner(user);
    const { lines } = await addToCart(owner, await pen(), 1);
    const api = await signedIn(user);

    const res = await api.request<CartDto>({ method: "DELETE", url: `/cart/items/${lines[0].id}` });

    expect(res.status).toBe(200);
    expect(res.body.lines).toEqual([]);
    expect((await findCart(owner)).lines).toEqual([]);
  });

  test("CART-10: a line in somebody else's cart returns 404 and stays", async () => {
    const user = await createUser();
    const owner = userOwner(user);
    const { lines } = await addToCart(owner, await pen(), 1);

    const res = await createApi().request({ method: "DELETE", url: `/cart/items/${lines[0].id}` });

    expect(res.status).toBe(404);
    expect((await findCart(owner)).lines).toHaveLength(1);
  });
});
