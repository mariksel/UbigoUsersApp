# Capability and Module Map

Owns the list of modules, the capabilities each holds, and how the modules depend on each other.
Each module has its own page, created from the [module template](_module-template.md).

## Version and status

- **Design version:** `D0.3.1`.
- **Status:** The capabilities are the first-release scope approved in
  [FND-7](../decisions/project-foundation.md#fnd-7--first-release-scope), from the journey in
  [P-1](../decisions/project-foundation.md#p-1--customer-journey-for-the-first-release), with the
  decisions that followed ([FND-8](../decisions/project-foundation.md#fnd-8--payment) to
  [FND-30](../decisions/project-foundation.md#fnd-30--fake-backend-state-is-kept-on-the-device)).
  The split into these modules and the dependency graph below follow DeliveriesSimulator's style
  ([FND-2](../decisions/project-foundation.md#fnd-2--stack-and-architecture-style)) and were
  approved at the I01 stage gate
  ([FND-44](../decisions/project-foundation.md#fnd-44--builders-proposals-approved-at-the-i01-gate)).
  Implemented in the foundations initiative (I02): every first-release module has its folders,
  and the architecture check enforces the graph below. The edge from Ratings to Restaurants was
  added in
  I02 and is **Approved (FND-53)** at the I02 stage gate
  ([FND-53](../decisions/project-foundation.md#fnd-53--i02-stage-gate-passed)).
  The [implementation roadmap](../roadmap/implementation-roadmap.md) says which initiative builds
  each part. The modules and edges for the features of FND-54 to FND-97, proposed on 2026-12-04
  as the builder's call, are **Approved (FND-99)**
  ([FND-99](../decisions/project-foundation.md#fnd-99--module-map-for-the-extended-features)) and
  are part of the lists and the graph below. Their fakes are Implemented in I02-E08 and their
  screens Planned for I03
  ([FND-96](../decisions/project-foundation.md#fnd-96--i02-reopens-for-the-devbox-migration-and-the-new-fakes),
  [FND-98](../decisions/project-foundation.md#fnd-98--backlog-shape-for-the-extended-features)).
  The new modules have no code yet.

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
  ([FND-37](../decisions/project-foundation.md#fnd-37--public-restaurant-ratings)), the restaurant
  page, its menu, items, options and add-ons. Implemented in the fakes in I02-E08, with the screens
  Planned for I03
  ([FND-99](../decisions/project-foundation.md#fnd-99--module-map-for-the-extended-features)):
  shops of any kind under the code word `restaurant`, with their 18+ marks, packs and dietary tags,
  and restaurants' price levels; the sorts and filters; public reviews, fed by Ratings; the
  promotion badges, fed by Promotions; Ubigo's own store, a shop of Ubigo's kind, with its
  products and its warehouses as the store's locations with stock (FND-83 to FND-88, FND-97); and
  the favourites that Favourites keeps.
- [Cart](cart.md) — One restaurant's cart, with quantities, options and notes, kept on the device.
  Planned for I03, on the fakes of I02-E08: up to three restaurants or shops within 2 km, and
  Ubigo products (FND-55, FND-57, FND-97).
- [Orders](orders.md) — Checkout with cash on delivery
  ([FND-8](../decisions/project-foundation.md#fnd-8--payment)), placing the order, the restaurant
  accepting or declining
  ([FND-15](../decisions/project-foundation.md#fnd-15--restaurant-accepts-or-declines)), cancelling
  until accepted ([FND-16](../decisions/project-foundation.md#fnd-16--customer-cancellation)), the
  status lifecycle, history, receipt and reorder. Implemented in the fakes in I02-E08, with the
  screens Planned for I03: combined deliveries and their parts, the limit of five, scheduled
  orders, pickup, the sold-out prompt, the service fee, tips, leave at the door, adding on after
  ordering, and the warehouse stop (FND-55 to FND-64, FND-73, FND-74, FND-77, FND-80, FND-81,
  FND-89, FND-97).
- [Tracking](tracking.md) — An order's live status, the driver's position on the map, and the
  estimated arrival. Implemented in the fakes in I02-E08, with the screens Planned for I03: the
  route through every stop and each part's status (FND-62).
- [Ratings](ratings.md) — Rating an order after delivery; the food scores make up each restaurant's
  public rating ([FND-37](../decisions/project-foundation.md#fnd-37--public-restaurant-ratings)).
  Implemented in the fakes in I02-E08, with the screens Planned for I03: rating each restaurant of
  a combined delivery, and sending the comment as a public review, which Restaurants keeps (FND-63,
  FND-85, FND-99).
- [Support](support.md) — The in-app chat with support, through the Ubigo backend
  ([FND-17](../decisions/project-foundation.md#fnd-17--contact-and-support)). Implemented in the
  fakes in I02-E08, with the screens Planned for I03: the text chat with the driver, a second kind
  of conversation tied to the order (FND-90, FND-99). Problem reports are not part of it.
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

The modules added for the extended features, **Approved (FND-99)**
([FND-99](../decisions/project-foundation.md#fnd-99--module-map-for-the-extended-features)), with
their domain, ports and fakes Implemented in I02-E08 and their screens Planned for I03:

- [Payments](payments.md) — The customer's saved cards and card payments for orders, tips after
  delivery, the membership and gift cards, and refunds to the card
  ([FND-79](../decisions/project-foundation.md#fnd-79--orders-can-be-paid-by-card-or-cash)).
- [Credits](credits.md) — Credit grants with their expiry, spending and returning them, and the
  wallet page
  ([FND-66](../decisions/project-foundation.md#fnd-66--how-credits-are-earned) to
  [FND-69](../decisions/project-foundation.md#fnd-69--credits-come-back-when-an-order-does-not-go-ahead)).
- [Promotions](promotions.md) — Promo codes, deals, campaigns, the first-order offer, loyalty
  stamps, the Offers page and Home's banners
  ([FND-65](../decisions/project-foundation.md#fnd-65--kinds-of-promotions-and-earned-credits),
  [FND-70](../decisions/project-foundation.md#fnd-70--combining-promotions) to
  [FND-72](../decisions/project-foundation.md#fnd-72--where-promotions-are-shown)).
- [Membership](membership.md) — The paid monthly membership, its trial, renewal and cancelling
  ([FND-78](../decisions/project-foundation.md#fnd-78--paid-membership)).
- [Gift Cards](gift-cards.md) — Buying a gift card by card and redeeming its code as credits
  ([FND-93](../decisions/project-foundation.md#fnd-93--gift-cards)).
- [Favourites](favourites.md) — The customer's favourite restaurants and dishes
  ([FND-76](../decisions/project-foundation.md#fnd-76--favourite-restaurants-and-dishes)).
- [Group Orders](group-orders.md) — A shared cart that friends join through a link, which the
  host checks out, with its own backend port; the personal cart stays on the device
  ([FND-75](../decisions/project-foundation.md#fnd-75--group-orders)).
- [Problem Reports](problem-reports.md) — Reporting a problem with a delivered order, support's
  review, and the refund
  ([FND-82](../decisions/project-foundation.md#fnd-82--reporting-a-problem-with-an-order-and-refunds)).

## Dependency graph

Each module, what it uses, and why. Proposed on 2026-12-03 and **Approved (FND-44)** at the I01
stage gate, except the Ratings ──> Restaurants edge, added in I02 and **Approved (FND-53)** at
the I02 stage gate, and the modules and edges for the extended features, proposed on 2026-12-04
and **Approved (FND-99)**
([FND-99](../decisions/project-foundation.md#fnd-99--module-map-for-the-extended-features)).
The architecture check reads this block, as
DeliveriesSimulator's does
([O-1](../decisions/project-foundation.md#o-1--deliveriessimulator-stack-and-style)), so keep its
format: a module's name on its own line, then one indented line per module it uses.

```text
Demo
  ──advances an order, or cancels it as support would──> Orders
  ──moves the driver on──> Tracking
  ──sends a support reply now──> Support
  ──shows the last SMS code, ends the session──> Account
  ──refuses the next card charge──> Payments
  ──grants and expires credits──> Credits
  ──adds codes and stamps──> Promotions
  ──starts and ends a membership──> Membership
  ──warehouse stock, review replies, sample shops──> Restaurants
  ──a friend joins and edits──> Group Orders
  ──reviews a report, grants goodwill──> Problem Reports
Notifications
  ──order status changes──> Orders
  ──support replies and driver messages──> Support
  ──report outcomes and refunds──> Problem Reports
  ──friends joining and the host placing──> Group Orders
  ──credits received and expiring──> Credits
  ──trial ending and renewals──> Membership
Problem Reports
  ──the customer who reports──> Account
  ──the delivered order and its items──> Orders
  ──a refund as credits──> Credits
  ──a refund to the card──> Payments
Support
  ──the signed-in customer──> Account
  ──the order a chat is about──> Orders
Ratings
  ──the delivered order it rates──> Orders
  ──the food score feeds the restaurant's public rating, the comment its public reviews──> Restaurants
Tracking
  ──the order and its timeline──> Orders
  ──positions and routes──> Maps
Orders
  ──the customer who orders──> Account
  ──the delivery address──> Addresses
  ──restaurants, items and prices──> Restaurants
  ──the cart checked out, and reorder──> Cart
  ──paying by card, and tips after delivery──> Payments
  ──spending credits, and returning them──> Credits
  ──promo codes and automatic promotions in the quote, cashback and stamps on delivery──> Promotions
  ──free delivery for members──> Membership
  ──the shared cart the host checks out──> Group Orders
Group Orders
  ──the host and the friends who join──> Account
  ──items, options and prices──> Restaurants
  ──the lines and limits of a cart──> Cart
Cart
  ──items, options and prices──> Restaurants
Addresses
  ──the location picked on the map──> Maps
Promotions
  ──the customer's codes, offers and stamps──> Account
  ──the restaurants, items and categories a deal applies to, and their badges──> Restaurants
  ──cashback and rewards paid as credits──> Credits
  ──member-only deals──> Membership
Restaurants
  ──the hearts on cards and dishes, and the favourites row on Home──> Favourites
Gift Cards
  ──the buyer and the customer who redeems──> Account
  ──paying for the gift card──> Payments
  ──redeeming adds credits──> Credits
Membership
  ──the member──> Account
  ──the monthly charge by card──> Payments
Favourites
  ──the customer whose favourites they are──> Account
Credits
  ──the customer whose credits they are──> Account
Payments
  ──the customer and their saved cards──> Account
Every module
  ──IDs, money, time, positions, validation, results, text, storage and reset──> System
```

Every module uses System. Besides it, System, Account and Maps use no other module. Restaurants
used no other module until Favourites was added, which it uses to show the favourites
([FND-99](../decisions/project-foundation.md#fnd-99--module-map-for-the-extended-features)).

The graph stays acyclic. In an order where each module uses only those before it: System,
Account, Maps, Payments, Credits, Favourites, Membership, Gift Cards, Restaurants, Promotions,
Addresses, Cart, Group Orders, Orders, Tracking, Ratings, Support, Problem Reports,
Notifications, Demo. Notifications and Demo gained their edges to the new modules with the
notification events and the demo controls the extended features need
([FND-99](../decisions/project-foundation.md#fnd-99--module-map-for-the-extended-features)).

Three consequences of the graph. The first two are **Approved (FND-44)**; the third applies
[FND-37](../decisions/project-foundation.md#fnd-37--public-restaurant-ratings) and is
**Approved (FND-53)** at the I02 stage gate:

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

The extended features bring four more consequences, **Approved (FND-99)** with the edges they
follow from:

- **Restaurants no longer uses System only.** It uses Favourites, which holds the IDs of the
  customer's favourite restaurants and dishes and uses Account; Restaurants' screens show the
  hearts, the row on Home and the favourites list.
- **Badges and reviews follow the rating tally.** Promotions and Ratings feed stores that
  Restaurants owns, each restaurant's offer summary and its public reviews, so Restaurants never
  reads either; the backend returns them with the restaurant
  ([fake backend](../integrations/fake-backend.md#extended-features-i02-e08)).
- **Pages that need parts of modules they may not use get them through slots,** as the order
  page and the profile do ([UI](../ui/README.md#parts-from-other-modules)): Credits' wallet shows
  Promotions' saved codes and stamps and Gift Cards' redeem form; Restaurants' Home shows
  Promotions' banners; Orders' order page shows Problem Reports' report form; Account's profile
  links the wallet and the favourites list (FND-72, FND-76).
- **Orders' fake drives the money fakes.** On placing, declining, cancelling and delivery, the
  Orders fake asks Payments, Credits and Promotions, through the edges above, as the backend
  would do in one place.

The graph describes conceptual dependencies; exact calls are in the code.
Cross-cutting designs: [architecture layers](../architecture/layers.md), [UI](../ui/README.md),
[data](../data/persistence.md), [integrations](../integrations/README.md). Any dependency not shown
here does not exist; add it here, with the user's approval, before code relies on it. The
architecture check fails on an import this graph does not show, in every layer, fakes included.
A module with no code yet, such as the new ones, has no folders; the check already forbids
imports of it that the graph does not show, and applies its own rule once its code exists.
