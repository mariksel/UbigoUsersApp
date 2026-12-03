# Cart

Owns what the customer is about to order: one restaurant's items, with their quantities, options
and notes, kept on the device.

## Version and status

- **Design version:** `D0.1.0`.
- **Status:** Planned: no source exists. The step is approved in
  [FND-7](../decisions/project-foundation.md#fnd-7--first-release-scope)
  ([P-1](../decisions/project-foundation.md#p-1--customer-journey-for-the-first-release) step 5);
  the module's boundary is approved in the [module map](README.md). Its store is built in the
  foundations initiative (I02), the screens and use cases in I03
  ([P-4](../decisions/project-foundation.md#p-4--epics-of-the-first-two-initiatives)).

## Current and approved responsibilities

Serves [cart](../requirements.md#cart).

- The cart: one restaurant, items with chosen options, quantities, and a note for the restaurant
  ([P-1](../decisions/project-foundation.md#p-1--customer-journey-for-the-first-release) step 5).
- Keeping it on the device, so it survives closing the app.
- It leaves checkout and the final price to [Orders](orders.md).

## Key business rules

- One restaurant per cart
  ([P-1](../decisions/project-foundation.md#p-1--customer-journey-for-the-first-release) step 5,
  approved in [FND-7](../decisions/project-foundation.md#fnd-7--first-release-scope)).
- The cart can be filled without signing in
  ([FND-14](../decisions/project-foundation.md#fnd-14--when-sign-in-is-required)).
- **Approved (FND-44):** the cart is on the device only; it is not sent
  to the backend until the order is placed.
- The cart holds one note for the restaurant, sent with the order
  ([requirements](../requirements.md#cart), REQ-CART-4).
- The cart shows the items subtotal, the delivery fee and the total, as the mockup does
  ([FND-39](../decisions/project-foundation.md#fnd-39--cart-totals), REQ-CART-5). The fee is the
  restaurant's fee to the current address's position, which [Restaurants](restaurants.md) returns;
  checkout shows the same breakdown and confirms it before placing.
- **Approved (FND-44):**
  - Adding an item from another restaurant asks whether to empty the cart and start a new one
    (REQ-CART-2).
  - The cart is kept on the device without sign-in and survives closing the app (REQ-CART-6).
  - The same item with the same options is one line with a quantity; different options make
    separate lines.
  - Prices in the cart are those the menu showed; checkout gets the current prices from the backend
    and says if any changed or an item is no longer available.
  - The cart is emptied when its order is placed, and kept if placing fails.

## Dependencies

From the [dependency graph](README.md#dependency-graph):

- **Uses:** [Restaurants](restaurants.md) (items, options and prices), and [System](system.md).
- **Used by:** [Orders](orders.md) (the cart checked out, and reorder).

## Ports

| Port | What it stands for | Fake now | Real adapter |
|---|---|---|---|
| `CartStore` | Keeping the cart on the device | `IndexedDbCartStore` | The same; the cart stays device data with the real backend |

The port name is **Approved (FND-44)**. The cart calls no outside
service.

## Code map

| Path | Purpose | Status |
|---|---|---|
| `src/domain/cart/` | The cart, its lines, and the one-restaurant rule | Planned |
| `src/application-core/cart/` | The `CartStore` port | Planned |
| `src/application/cart/` | Use cases: add, change, remove, empty; the cart service | Planned |
| `src/infrastructure/cart/` | `IndexedDbCartStore` and its persisted record | Planned |
| `src/ui/cart/` | The cart page and the "view cart" bar | Planned |
