# /cart

Source of truth: `apps/api/test/api/domain/cart/cart.api.spec.ts`

| ID | Scenario | Expected | Covers |
|---|---|---|---|
| CART-01 | GET by a visitor who never added anything | 200; empty cart, nothing payable | |
| CART-02 | A user and a signed-out visitor each have a cart; the user reads theirs | 200; only the user's line; the visitor's cart still holds theirs | |
| CART-03 | A signed-out visitor adds a product | 200; one line; a `cart_token` cookie that finds the cart again | |
| CART-04 | Add 2 × 350 to a cart holding 1 × 1999 at 25% off | 200; item count 3, subtotal 2699, discount 500, payable 2199; the discounted line 1999 / 500 / 1499 | |
| CART-05 | Add with quantity 0 | 400 `VALIDATION_FAILED`; `fieldErrors.quantity`; no cart cookie | |
| CART-06 | Add a product that does not exist | 404 `NOT_FOUND` | |
| CART-07 | Set a line's quantity to 2 | 200; item count 2, line total 700; stored quantity 2 | |
| CART-08 | Set a line's quantity to 0 | 200; the line is gone | |
| CART-09 | Delete own line | 200; the cart is empty | |
| CART-10 | Delete a line in somebody else's cart | 404; the owner's line stays | |
