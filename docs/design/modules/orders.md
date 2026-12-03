# Orders

Owns an order from checkout to its end: placing it, the restaurant's answer, cancelling, its
status, and the history, receipt and reorder after it.

## Version and status

- **Design version:** `D0.1.0`.
- **Status:** Planned: no source exists. The steps are approved in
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
  [P-4](../decisions/project-foundation.md#p-4--epics-of-the-first-two-initiatives)).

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

The port name and fake are **Approved (FND-44)**.

## Code map

| Path | Purpose | Status |
|---|---|---|
| `src/domain/orders/` | The order, its lines, its statuses and their allowed changes, the price breakdown | Planned |
| `src/application-core/orders/` | The `OrdersApi` port | Planned |
| `src/application/orders/` | Use cases: quote, place, cancel, history, receipt, reorder | Planned |
| `src/infrastructure/orders/` | `FakeOrdersApi`, the order timeline rules, and the persisted order | Planned |
| `src/ui/orders/` | Checkout, the order page while it waits or is declined, the history and the receipt | Planned |
