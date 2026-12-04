# Cart

Owns what the customer is about to order: one restaurant's items, with their quantities, options
and notes, kept on the device.

## Version and status

- **Design version:** `D0.2.3`.
- **Status:** The cart's domain, its store and the cart page, read-only, are Implemented in I02
  ([FND-50](../decisions/project-foundation.md#fnd-50--read-only-key-screens-in-the-foundations),
  [I02-E06-002](../../backlogs/I02-foundations/I02-E06-read-only-key-screens/I02-E06-002-cart-and-checkout-screens.md));
  the use cases, and the page's actions, are Planned for I03. The step is approved in
  [FND-7](../decisions/project-foundation.md#fnd-7--first-release-scope)
  ([P-1](../decisions/project-foundation.md#p-1--customer-journey-for-the-first-release) step 5);
  the module's boundary is approved in the [module map](README.md). Its store is built in the
  foundations initiative (I02), the screens and use cases in I03
  ([P-4](../decisions/project-foundation.md#p-4--epics-of-the-first-two-initiatives)). Details
  first settled in the I02 code were the builder's call and are marked **Approved (FND-53)**: the
  user approved them at the I02 stage gate
  ([FND-53](../decisions/project-foundation.md#fnd-53--i02-stage-gate-passed)).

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
  **Superseded** by
  [FND-55](../decisions/project-foundation.md#fnd-55--building-a-delivery-from-several-restaurants)
  and [FND-57](../decisions/project-foundation.md#fnd-57--at-most-three-restaurants-close-together):
  a cart holds up to three restaurants or shops within 2 km, and Ubigo products. The cart's code
  keeps the one-restaurant rule until I03-E13 changes it, while the fakes of I02-E08 already
  place a delivery from several; the module's new shape is in the
  [module map](README.md#modules), **Approved (FND-99)**.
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
- Until the customer chooses a delivery address, the cart's fee is to the device's location, as
  the map names it; checkout still asks for a full address
  ([FND-52](../decisions/project-foundation.md#fnd-52--with-no-address-chosen-browse-at-the-devices-location)).
  Cart may not use Addresses, so the shell resolves the place and gives it to the cart page
  ([UI](../ui/README.md#delivery-place)).
- **Approved (FND-44):**
  - Adding an item from another restaurant asks whether to empty the cart and start a new one
    (REQ-CART-2). **Superseded** by FND-55, as above.
  - The cart is kept on the device without sign-in and survives closing the app (REQ-CART-6).
  - The same item with the same options is one line with a quantity; different options make
    separate lines.
  - Prices in the cart are those the menu showed; checkout gets the current prices from the backend
    and says if any changed or an item is no longer available.
  - The cart is emptied when its order is placed, and kept if placing fails.
- **Approved (FND-53):** the failure codes are `cart.otherRestaurant`, for an item from
  another restaurant, and `storage.full`, when the device cannot keep the change. They keep the
  names the code uses
  ([FND-49](../decisions/project-foundation.md#fnd-49--failure-codes-keep-the-names-the-code-uses)).
- **Approved (FND-53):** `IndexedDbCartStore` keeps the cart in the `ubigo-device`
  database through System's fake-backend engine, which also holds the fakes' database. When the
  fakes go in I04, the part of the engine that serves `ubigo-device` stays
  ([persistence](../data/persistence.md#current-design)).
- **Approved (FND-53)**, the read-only cart page of I02
  ([FND-50](../decisions/project-foundation.md#fnd-50--read-only-key-screens-in-the-foundations)),
  where it differs from the approved cart mockup or the mockup leaves it open:
  - The quantity stepper shows a trash icon at quantity 1, since a tap there removes the line;
    the mockup draws a minus.
  - Each line's thumbnail is a tinted square, not the dish's illustration.
  - The actions (the steppers, the note, "Go to checkout") are shown but do nothing until I03;
    they are not drawn disabled, so the page keeps the mockup's look.
  - The page reads the cart store and Restaurants' port itself and shapes what it shows with pure
    view functions; there is no application service until I03's use cases.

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
| `src/ui/cart/` | The cart page at `/cart`, read-only, and its view functions. The "view cart" bar is a design-system component in `src/ui/system/components/cart-bar/` | Implemented read-only; actions Planned for I03 |
| `src/ui/system/text/cart-text.ts` | The cart page's words, one of the text catalogue's per-module files | Implemented |
