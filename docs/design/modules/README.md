# Capability and Module Map

Owns the list of modules, the capabilities each holds, and how the modules depend on each other.
Each module has its own page, created from the [module template](_module-template.md).

## Version and status

- **Design version:** `D0.2.0`.
- **Status:** The capabilities are the first-release scope approved in
  [FND-7](../decisions/project-foundation.md#fnd-7--first-release-scope), from the journey in
  [P-1](../decisions/project-foundation.md#p-1--customer-journey-for-the-first-release), with the
  decisions that followed ([FND-8](../decisions/project-foundation.md#fnd-8--payment) to
  [FND-30](../decisions/project-foundation.md#fnd-30--fake-backend-state-is-kept-on-the-device)).
  The split into these modules and the dependency graph below follow DeliveriesSimulator's style
  ([FND-2](../decisions/project-foundation.md#fnd-2--stack-and-architecture-style)) and were
  approved at the I01 stage gate
  ([FND-44](../decisions/project-foundation.md#fnd-44--builders-proposals-approved-at-the-i01-gate)).
  Implemented in the foundations initiative (I02): every module has its folders, and the
  architecture check enforces the graph below. The edge from Ratings to Restaurants was added in
  I02 and is **Proposed (builder's call)**, pending the I02 stage gate
  ([open decisions](../governance/open-decisions.md#builders-calls-pending-the-i02-stage-gate)).
  The [implementation roadmap](../roadmap/implementation-roadmap.md) says which initiative builds
  each part.

## Modules

Each module is a folder of the same name in each layer it has code in
([layers](../architecture/layers.md)). The [requirements](../requirements.md) say what each
capability must do.

- [System](system.md) — What every module shares: branded IDs, money in ALL, the clock and time in
  Europe/Tirane, validation, typed results, the text catalogue
  ([FND-10](../decisions/project-foundation.md#fnd-10--languages)), Albanian phone numbers with
  +355 and the 16 cities ([FND-11](../decisions/project-foundation.md#fnd-11--launch-market)), a
  position (`GeoPoint`) and the straight-line distance between two, and the fake backend's storage
  registry, its reset and its "fail the next call" switch
  ([FND-30](../decisions/project-foundation.md#fnd-30--fake-backend-state-is-kept-on-the-device)).
- [Account](account.md) — Sign-up and sign-in by phone number and SMS code
  ([FND-9](../decisions/project-foundation.md#fnd-9--sign-up-and-sign-in-method)), the session, the
  profile, signing out, and deleting the account.
- [Addresses](addresses.md) — The customer's delivery addresses, the current address, and picking a
  location on the map or from the device
  ([FND-25](../decisions/project-foundation.md#fnd-25--maps),
  [FND-27](../decisions/project-foundation.md#fnd-27--outside-services-are-fakes-for-now)).
- [Restaurants](restaurants.md) — Discovery for an address, search, categories, open or closed,
  delivery fee and time, public ratings
  ([FND-37](../decisions/project-foundation.md#fnd-37--public-restaurant-ratings)), the
  restaurant page, its menu, items, options and add-ons.
- [Cart](cart.md) — One restaurant's cart, with quantities, options and notes, kept on the device.
- [Orders](orders.md) — Checkout with cash on delivery
  ([FND-8](../decisions/project-foundation.md#fnd-8--payment)), placing the order, the restaurant
  accepting or declining
  ([FND-15](../decisions/project-foundation.md#fnd-15--restaurant-accepts-or-declines)), cancelling
  until accepted ([FND-16](../decisions/project-foundation.md#fnd-16--customer-cancellation)), the
  status lifecycle, history, receipt and reorder.
- [Tracking](tracking.md) — An order's live status, the driver's position on the map, and the
  estimated arrival.
- [Ratings](ratings.md) — Rating an order after delivery; the food scores make up each
  restaurant's public rating
  ([FND-37](../decisions/project-foundation.md#fnd-37--public-restaurant-ratings)).
- [Support](support.md) — The in-app chat with support, through the Ubigo backend
  ([FND-17](../decisions/project-foundation.md#fnd-17--contact-and-support)).
- [Notifications](notifications.md) — Push notifications about orders and support replies, shown as
  in-app banners for now
  ([FND-27](../decisions/project-foundation.md#fnd-27--outside-services-are-fakes-for-now)), and
  the list of past notifications behind the home bell
  ([FND-40](../decisions/project-foundation.md#fnd-40--notifications-list)).
- [Maps](maps.md) — The map model, streets and routes, on a synthetic map for now
  ([FND-25](../decisions/project-foundation.md#fnd-25--maps)).
- [Demo](demo.md) — Developer controls for the fake backend: reset the demo data
  ([FND-30](../decisions/project-foundation.md#fnd-30--fake-backend-state-is-kept-on-the-device)),
  advance an order, the clock's speed, and the other controls on its page; reset and "fail the
  next call" go through System.

## Dependency graph

Each module, what it uses, and why. Proposed on 2026-12-03 and **Approved (FND-44)** at the I01
stage gate, except the Ratings ──> Restaurants edge, added in I02 and **Proposed (builder's
call)** until the I02 stage gate. The architecture check reads this block, as
DeliveriesSimulator's does
([O-1](../decisions/project-foundation.md#o-1--deliveriessimulator-stack-and-style)), so keep its
format: a module's name on its own line, then one indented line per module it uses.

```text
Demo
  ──advances an order, or cancels it as support would──> Orders
  ──moves the driver on──> Tracking
  ──sends a support reply now──> Support
  ──shows the last SMS code, ends the session──> Account
Notifications
  ──order status changes──> Orders
  ──support replies──> Support
Support
  ──the signed-in customer──> Account
  ──the order a chat is about──> Orders
Ratings
  ──the delivered order it rates──> Orders
  ──the food score feeds the restaurant's public rating──> Restaurants
Tracking
  ──the order and its timeline──> Orders
  ──positions and routes──> Maps
Orders
  ──the customer who orders──> Account
  ──the delivery address──> Addresses
  ──restaurants, items and prices──> Restaurants
  ──the cart checked out, and reorder──> Cart
Cart
  ──items, options and prices──> Restaurants
Addresses
  ──the location picked on the map──> Maps
Every module
  ──IDs, money, time, positions, validation, results, text, storage and reset──> System
```

Every module uses System. Besides it, System, Account, Restaurants and Maps use no other module.

Three consequences of the graph. The first two are **Approved (FND-44)**; the third applies
[FND-37](../decisions/project-foundation.md#fnd-37--public-restaurant-ratings) and is
**Proposed (builder's call)**, pending the I02 stage gate:

- **A place is a System value.** Restaurants finds the restaurants that deliver to an address, but
  may use neither Addresses nor Maps. So the plain position, latitude and longitude, is a System
  value (`GeoPoint`) that any module can name, and the straight-line distance between two positions
  is a System helper. Maps keeps the map model, the synthetic map and routes.
- **Reset is a System service.** Resetting the demo data touches every fake, including Addresses,
  Restaurants and Ratings, which Demo does not use. So the fake backend's database and its reset
  belong to System, each module's fake registers its stores and sample data with it, and Demo calls
  System's reset ([fake backend](../integrations/fake-backend.md#storage-and-reset)). The "fail
  the next call" control works the same way: every fake asks System's fake-backend registry before
  answering.
- **A restaurant's rating tally belongs to Restaurants, fed by Ratings.** Ratings' food scores
  make up the public rating that Restaurants shows, so Ratings uses Restaurants (Ratings ──>
  Restaurants), and Restaurants never reads ratings. The backend returns the rating with the
  restaurant; in the fakes, the Ratings fake adds each food score to the restaurant's tally,
  which the Restaurants fake owns in its `rating-tallies` store, and the Restaurants fake adds
  that tally to its seeded ratings ([fake backend](../integrations/fake-backend.md#sample-data),
  [persistence](../data/persistence.md#data-ownership)). The I01 design had put the tally in
  System, because neither module could use the other then; it is Superseded by this edge.

The graph describes conceptual dependencies; exact calls are in the code.
Cross-cutting designs: [architecture layers](../architecture/layers.md), [UI](../ui/README.md),
[data](../data/persistence.md), [integrations](../integrations/README.md). Any dependency not shown
here does not exist; add it here, with the user's approval, before code relies on it. The
architecture check fails on an import this graph does not show, in every layer, fakes included.
