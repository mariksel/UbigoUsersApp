# Cart

Owns what the customer is about to order: one restaurant's items, with their quantities, options
and notes, kept on the device.

## Version and status

- **Design version:** `D0.2.0`.
- **Status:** The cart's domain and its store are Implemented in I02; the use cases and screens
  are Planned for I03. The step is approved in
  [FND-7](../decisions/project-foundation.md#fnd-7--first-release-scope)
  ([P-1](../decisions/project-foundation.md#p-1--customer-journey-for-the-first-release) step 5);
  the module's boundary is approved in the [module map](README.md). Its store is built in the
  foundations initiative (I02), the screens and use cases in I03
  ([P-4](../decisions/project-foundation.md#p-4--epics-of-the-first-two-initiatives)). Details
  first settled in the I02 code are marked **Proposed (builder's call)**, pending the I02 stage
  gate
  ([open decisions](../governance/open-decisions.md#builders-calls-pending-the-i02-stage-gate)).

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
- **Proposed (builder's call):** the failure codes are `cart.otherRestaurant`, for an item from
  another restaurant, and `storage.full`, when the device cannot keep the change. They keep the
  names the code uses
  ([FND-49](../decisions/project-foundation.md#fnd-49--failure-codes-keep-the-names-the-code-uses)).
- **Proposed (builder's call):** `IndexedDbCartStore` keeps the cart in the `ubigo-device`
  database through System's fake-backend engine, which also holds the fakes' database. When the
  fakes go in I04, the part of the engine that serves `ubigo-device` stays
  ([persistence](../data/persistence.md#current-design)).

## Dependencies

From the [dependency graph](README.md#dependency-graph):

- **Uses:** [Restaurants](restaurants.md) (items, options and prices), and [System](system.md).
- **Used by:** [Orders](orders.md) (the cart checked out, and reorder).

## Ports

| Port | What it stands for | Fake now | Real adapter |
|---|---|---|---|
| `CartStore` | Keeping the cart on the device | `IndexedDbCartStore` | The same; the cart stays device data with the real backend |

The port name is **Approved (FND-44)**. The cart calls no outside
service. The port's methods, as built in I02 (Implemented):

```ts
abstract class CartStore {
    load(): Promise<Cart | undefined>;
    save(cart: Cart): Promise<Result<Cart, CartStoreFailure>>; // storage.full
    clear(): Promise<void>;
}
```

## Code map

| Path | Purpose | Status |
|---|---|---|
| `src/domain/cart/` | The cart, its lines, and the one-restaurant rule | Implemented |
| `src/application-core/cart/` | The `CartStore` port | Implemented |
| `src/application/cart/` | Use cases: add, change, remove, empty; the cart service | Planned for I03 |
| `src/infrastructure/cart/` | `IndexedDbCartStore`, its persisted record and its mapping | Implemented |
| `src/ui/cart/` | The cart page; a placeholder until I03. The "view cart" bar is a design-system component in `src/ui/system/components/cart-bar/` | Planned for I03; the bar is Implemented |
