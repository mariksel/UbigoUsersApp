# Orders

Owns an order from checkout to its end: placing it, the restaurant's answer, cancelling, its
status, and the history, receipt and reorder after it.

## Version and status

- **Design version:** `D0.2.2`.
- **Status:** The port, its fake with the simulated progress, and reorder are Implemented in I02
  ([I02-E04-008](../../backlogs/I02-foundations/I02-E04-fake-backend/I02-E04-008-orders-fake.md));
  checkout, the orders list, the order page and the receipt are Implemented read-only in I02
  ([FND-50](../decisions/project-foundation.md#fnd-50--read-only-key-screens-in-the-foundations),
  [I02-E06-002](../../backlogs/I02-foundations/I02-E06-read-only-key-screens/I02-E06-002-cart-and-checkout-screens.md),
  [I02-E06-003](../../backlogs/I02-foundations/I02-E06-read-only-key-screens/I02-E06-003-orders-and-tracking-screens.md));
  the other use cases, and the screens' actions, are Planned for I03. The steps are approved in
  [FND-7](../decisions/project-foundation.md#fnd-7--first-release-scope)
  ([P-1](../decisions/project-foundation.md#p-1--customer-journey-for-the-first-release) steps 6 to
  8), payment in [FND-8](../decisions/project-foundation.md#fnd-8--payment), sign-in at checkout in
  [FND-14](../decisions/project-foundation.md#fnd-14--when-sign-in-is-required), the restaurant's
  answer in [FND-15](../decisions/project-foundation.md#fnd-15--restaurant-accepts-or-declines) and
  cancelling in [FND-16](../decisions/project-foundation.md#fnd-16--customer-cancellation); the
  module's boundary and the status names are Approved (FND-44). The port and its fake, with the
  simulated progress, are built in the foundations initiative (I02), the screens and use cases in
  I03
  ([FND-22](../decisions/project-foundation.md#fnd-22--backend-contract-timing-and-the-mock-in-foundations),
  [P-4](../decisions/project-foundation.md#p-4--epics-of-the-first-two-initiatives)). Details first
  settled in the I02 code were the builder's call and are marked **Approved (FND-53)**: the user
  approved them at the I02 stage gate
  ([FND-53](../decisions/project-foundation.md#fnd-53--i02-stage-gate-passed)).

## Current and approved responsibilities

Serves [checkout](../requirements.md#checkout), [order tracking](../requirements.md#order-tracking)
(the status) and [after delivery](../requirements.md#after-delivery) (history, receipt, reorder).

- Checkout: the address, the price breakdown (items and delivery fee), the payment method, and
  placing the order
  ([P-1](../decisions/project-foundation.md#p-1--customer-journey-for-the-first-release) step 6).
- The order's status lifecycle, from waiting for the restaurant to delivered, declined or
  cancelled.
- Cancelling while the order waits for the restaurant
  ([FND-16](../decisions/project-foundation.md#fnd-16--customer-cancellation)).
- Order history, the receipt, and reorder
  ([P-1](../decisions/project-foundation.md#p-1--customer-journey-for-the-first-release) step 8).
- It leaves the driver's position and the arrival estimate to [Tracking](tracking.md), rating to
  [Ratings](ratings.md), and help to [Support](support.md).

## Key business rules

- Payment is cash on delivery only, in ALL; checkout confirms the order and shows what to pay in
  cash ([FND-8](../decisions/project-foundation.md#fnd-8--payment)).
- Placing an order needs sign-in by phone and SMS code; checkout interrupts for it
  ([FND-14](../decisions/project-foundation.md#fnd-14--when-sign-in-is-required),
  [FND-9](../decisions/project-foundation.md#fnd-9--sign-up-and-sign-in-method)).
- A placed order waits for the restaurant. The customer sees that it waits, then that it was
  accepted, with the preparation time, or declined, with a reason
  ([FND-15](../decisions/project-foundation.md#fnd-15--restaurant-accepts-or-declines)).
- The customer can cancel only while the order waits for the restaurant. After acceptance, the
  customer contacts support
  ([FND-16](../decisions/project-foundation.md#fnd-16--customer-cancellation),
  [FND-17](../decisions/project-foundation.md#fnd-17--contact-and-support)).
- **Approved (FND-44):**
  - The statuses are `awaitingAcceptance`, `preparing` (accepted), `onTheWay` (the driver has
    picked it up), `delivered`, `declined` and `cancelled`. The last three end the order. Each
    change is kept with its time, which the history and receipt show.
  - The customer sees each status under the label the
    [requirements](../requirements.md#order-tracking) give it (REQ-TRK-4), from the text
    catalogue:

    | Code | Customer-facing label |
    |---|---|
    | `awaitingAcceptance` | Waiting for the restaurant |
    | `preparing` | Preparing |
    | `onTheWay` | On the way |
    | `delivered` | Delivered |
    | `declined` | Declined |
    | `cancelled` | Cancelled |

  - Checkout asks the backend for a quote (items at current prices, delivery fee, total) before
    placing, so the backend's prices are the ones charged.
  - Placing sends an `idempotencyKey`, as the backend's commands do
    ([O-3](../decisions/project-foundation.md#o-3--backend-api-conventions)), so a retried place
    cannot make two orders.
  - Checkout shows the cart's note for the restaurant ([Cart](cart.md), REQ-CART-4) and the
    address's instructions for the driver ([Addresses](addresses.md), REQ-ADDR-6), and sends both
    with the order.
  - Checkout lets the customer say which amount they will pay with, so the driver brings change
    (REQ-CHK-6).
  - Cancelling races the restaurant's answer: the backend decides, and a cancel that arrives after
    acceptance is refused as `order.cannotCancel`.
  - Reorder copies a past order's items and options into a new cart, replacing the current cart
    after asking, and leaves out what is no longer on the menu, saying so.
  - The history lists active orders first, then past ones, newest first (REQ-AFT-1); it is
    paged, as the backend's results are
    ([O-3](../decisions/project-foundation.md#o-3--backend-api-conventions)).
  - The receipt shows the restaurant, the items with options, the delivery fee, the total paid in
    cash, the address and the times.
  - Several orders can be in progress at once; the app does not limit it.
- **Approved (FND-53):**
  - The quote also gives the delivery time as a range counted from acceptance, such as 25–35
    min, as discovery shows it ([Restaurants](restaurants.md)).
  - Reorder is a pure step, `reorderCart(order, restaurant, menu)`, which gives the new cart at
    the menu's current prices and the lines left out; the use case asks before it replaces the
    current cart.
  - A placed order keeps its own copy of the delivery address, so editing or removing the saved
    address does not change it.
  - Deleting the account keeps the customer's orders, as the restaurant's records
    ([Account](account.md#key-business-rules)).
  - `watchOrders` tells each change of the signed-in customer's orders after it is placed. A
    change that happened while no one was watching, such as while the app was closed, arrives
    marked `isCatchUp`, to be listed without a banner.
  - In the fake, the order's rides follow the synthetic streets. Orders may not use Maps, so the
    Orders fake asks a `RidePlanner`, an abstract class in its own Infrastructure folder, which
    the composition root binds to `MapRidePlanner` in Tracking's, the same route the driver
    follows.
  - The failure codes are `order.noItems`, `order.itemUnavailable`, `order.payWithTooLow` (the
    amount to pay with is less than the total), `order.notFound`, `order.cannotCancel` and, for
    Demo, `order.nothingToAdvance`; `restaurant.notFound`, `restaurant.closed` and
    `restaurant.outOfRange` for the restaurant; and Account's `session.ended`. They keep the names
    the code uses
    ([FND-49](../decisions/project-foundation.md#fnd-49--failure-codes-keep-the-names-the-code-uses)).
- Checkout asks for a full delivery address even while the other screens browse at the device's
  location
  ([FND-52](../decisions/project-foundation.md#fnd-52--with-no-address-chosen-browse-at-the-devices-location)).
- **Approved (FND-53)**, the read-only screens of I02
  ([FND-50](../decisions/project-foundation.md#fnd-50--read-only-key-screens-in-the-foundations)),
  where they differ from the approved mockups or the mockups leave them open:
  - Checkout shows no map above the address, as the mockup does, since Orders may not use Maps.
  - Checkout's actions, such as "Place order", are shown but do nothing until I03; they are not
    drawn disabled, so the page keeps the mockup's look.
  - The screens read Orders' and the other modules' ports themselves and shape what they show
    with pure view functions; there are no application services until I03's use cases.
  - The orders list loads 20 orders at a time, with a "Show more orders" button for the next 20.
    The list rows, the receipt and the order page around the tracking panel and the rating are
    the builder's design, since no mockup draws them. A delivered order also shows an "Order
    again" button, inactive until reorder is built in I03.
  - The order page is Orders', and draws its tracking panel and its rating form from Tracking
    and Ratings through `OrderParts`, which the route binds
    ([UI](../ui/README.md#parts-from-other-modules)), since Orders may use neither.

## Dependencies

From the [dependency graph](README.md#dependency-graph):

- **Uses:** [Account](account.md) (the customer who orders), [Addresses](addresses.md) (the
  delivery address), [Restaurants](restaurants.md) (restaurants, items and prices), [Cart](cart.md)
  (the cart checked out, and reorder), and [System](system.md).
- **Used by:** [Tracking](tracking.md), [Ratings](ratings.md), [Support](support.md),
  [Notifications](notifications.md), and [Demo](demo.md).

## Ports

| Port | What it stands for | Fake now | Real adapter |
|---|---|---|---|
| `OrdersApi` | The backend's orders: quote, place, cancel, read one, history, and changes to the customer's orders | `FakeOrdersApi`: stores orders in IndexedDB ([FND-30](../decisions/project-foundation.md#fnd-30--fake-backend-state-is-kept-on-the-device)) and works out each order's status from its timeline and the clock ([fake backend](../integrations/fake-backend.md#order-progression)) | HTTP adapter in I04 ([FND-22](../decisions/project-foundation.md#fnd-22--backend-contract-timing-and-the-mock-in-foundations)); the backend has no restaurant accept step or customer orders today ([O-2](../decisions/project-foundation.md#o-2--the-backend-excludes-a-customer-facing-app-in-v0)) |

The port name and fake are **Approved (FND-44)**. The port's methods, as built in I02
(Implemented):

```ts
abstract class OrdersApi {
    quote(request: IQuoteRequest): Promise<Result<OrderQuote, QuoteFailure>>;
    placeOrder(request: IPlaceOrderRequest): Promise<Result<IOrderSnapshot, PlaceOrderFailure>>;
    cancelOrder(orderId: OrderId): Promise<Result<IOrderSnapshot, CancelOrderFailure>>;
    getOrder(orderId: OrderId): Promise<Result<IOrderSnapshot, ReadOrderFailure>>;
    listOrders(request: IOrderPageRequest): Promise<Result<IOrderPage, ReadOrderFailure>>;
    watchOrders(listener: (change: IOrderChange) => void): ISubscription;
}
// IQuoteRequest: restaurantId, items, deliveryAddress. IPlaceOrderRequest adds
// noteForRestaurant, payWith (Money | null) and idempotencyKey.
// IOrderSnapshot: order (what was placed) and version (its status and changes).
// IOrderPageRequest: pageNumber, pageSize. IOrderPage adds items and totalCount.
// IOrderChange: status, at, isCatchUp, snapshot.
```

## Code map

| Path | Purpose | Status |
|---|---|---|
| `src/domain/orders/` | The order and its version, its lines, its statuses and their changes, decline reasons, who cancelled, the quote and the price breakdown | Implemented |
| `src/application-core/orders/` | The `OrdersApi` port, its requests and results, and `reorderCart` | Implemented |
| `src/application/orders/` | Use cases: quote, place, cancel, history, receipt, reorder | Planned for I03 |
| `src/infrastructure/orders/` | `FakeOrdersApi`, the timeline and pricing rules, `RidePlanner`, the sample past order, the `orders` store and the persisted order | Implemented |
| `src/ui/orders/` | Read-only: checkout, the orders list, the order page with its `OrderParts` slot for the tracking panel and the rating form, the receipt, their view functions, and `OrderStripFeed`, which fills the shell's order strip with the newest order in progress; the shell's `App` starts it as the app opens, and starting it again does nothing; `order-format.ts`, with `orderNumberText`, the `UB-…` number the orders screens and the Demo page show | Implemented read-only; actions Planned for I03 |
| `src/ui/system/text/checkout-text.ts`, `order-screens-text.ts` | The checkout's and the order screens' words, two of the text catalogue's per-module files | Implemented |
