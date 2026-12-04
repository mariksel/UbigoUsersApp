# I02-E08-005 — Pricing engine

| Field | Value |
| --- | --- |
| ID | `I02-E08-005` |
| Parent | [I02-E08 — Fakes for the extended features](I02-E08-fakes-for-the-extended-features-backlog.md) |
| Status | Done |
| Priority | High |
| Evidence | Approved; Implemented; Planned |
| Created | 2026-12-04 |
| Last updated | 2026-12-04 |
| Completed | 2026-12-04 |

## Scope

Works out an order's price parts on the fake's side, as the backend will: the food total; the
delivery fee with the surcharges for extra stops (FND-58); the service fee (FND-81); the tip
(FND-80); the member's free delivery (FND-78); no delivery fee for pickup (FND-74); and the flat
fee for Ubigo products alone (FND-97); recalculated when a part drops (FND-59, FND-61). Promotions
(I02-E08-006) and credits (I02-E08-007) feed it; the quote that puts them together is I02-E08-011.

Module: Orders.

## Acceptance criteria

- The delivery fee is the first restaurant's normal delivery fee to the address, plus 100 ALL for
  each extra restaurant or shop, so three add 200 ALL (FND-58, FND-86).
- A Ubigo warehouse stop in a restaurant or shop order adds no surcharge (FND-97).
- An order of Ubigo products alone pays a flat delivery fee of 100 ALL plus the service fee
  (FND-97).
- The service fee is 5% of the food total, at least 50 ALL and at most 200 ALL; there is no
  small-order, busy-time or long-distance fee (FND-81).
- The tip's quick choices are 5, 10 and 15% of the food total, or a custom amount, and the whole
  tip goes to the driver (FND-80).
- For a member, the base delivery fee is free when the food total before discounts is above 700
  ALL, and the surcharges for extra stops still apply (FND-78); for Ubigo products alone, the flat
  fee is free when the products total more than 700 ALL (FND-97).
- A pickup order has no delivery fee (FND-74).
- When a part drops, its items and its surcharge come off the total; when the first restaurant
  drops, the next becomes the base, and the fee is its normal fee to the customer plus 100 ALL for
  each remaining extra restaurant, which may go up or down (FND-59, FND-61).
- Tests cover the limits: a service fee at 50 and 200 ALL, and a member's food total of exactly 700
  ALL (not free) and just above it (free).
- The service fee and the tip percentages are taken from the food total after promotions and
  rounded up to the next 10 ALL, then the service fee's 50 and 200 ALL bounds apply (FND-100,
  U149).
- A pickup order pays no service fee and offers no tip; Ubigo products added to a restaurant or
  shop order count toward the food total, for the service fee, the tip percentages and the member's
  700 ALL (FND-100, U150).
- A member's free delivery earned when ordering stays free when a part later drops and the food
  total falls to 700 ALL or below; a free-delivery promotion removes only the base delivery fee,
  not the surcharges (FND-100, U185, U186).
- When a part drops, the service fee is worked out again on the remaining food, with the same
  rounding and 50 to 200 ALL bounds, and the difference is refunded (FND-100, U203).
- The fee when only a Ubigo warehouse stop remains is not decided, so it stays out of this item
  until the user decides it; it is on the open decisions page.
- The rules the server owns stay in the fake, in Infrastructure, as the layers page says; unit
  tests cover every rule named here, including the limits on each side.
- The architecture check passes: no import that the module graph does not show.
- The module page and the fake-backend page describe the rules as built.

## Dependencies

- [I02-E08-001 — Modules and graph edges for the extended features](I02-E08-001-modules-and-graph-edges-for-the-extended-features.md)
- [I02-E08-002 — Shops catalogue: kinds, packs, 18+, over the counter, dietary tags and price levels](I02-E08-002-shops-catalogue.md)
- [I02-E08-004 — Ubigo warehouses and products](I02-E08-004-ubigo-warehouses-and-products.md)
- [I02-E04-008 — Orders fake with accept, decline, cancel and progress](../I02-E04-fake-backend/I02-E04-008-orders-fake.md)

## Sources and evidence

- [Project foundation: FND-58](../../../design/decisions/project-foundation.md#fnd-58--delivery-fee-for-a-delivery-from-several-restaurants)
- [Project foundation: FND-59](../../../design/decisions/project-foundation.md#fnd-59--one-restaurant-declining-does-not-stop-the-others)
- [Project foundation: FND-61](../../../design/decisions/project-foundation.md#fnd-61--cancelling-a-part-of-a-combined-delivery)
- [Project foundation: FND-74](../../../design/decisions/project-foundation.md#fnd-74--pickup)
- [Project foundation: FND-78](../../../design/decisions/project-foundation.md#fnd-78--paid-membership)
- [Project foundation: FND-80](../../../design/decisions/project-foundation.md#fnd-80--tipping-the-driver)
- [Project foundation: FND-81](../../../design/decisions/project-foundation.md#fnd-81--a-service-fee-and-no-other-extra-fees)
- [Project foundation: FND-97](../../../design/decisions/project-foundation.md#fnd-97--ubigos-own-products-from-its-warehouse)
- [Module: Orders](../../../design/modules/orders.md)
- [Architecture layers](../../../design/architecture/layers.md)
- [Fake backend](../../../design/integrations/fake-backend.md)
- [Project foundation: FND-100](../../../design/decisions/project-foundation.md#fnd-100--rules-the-extended-features-need)

## Status history

- 2026-12-04 — Created as Proposed.
- 2026-12-04 — In Progress. Its fake was built in the first wave of I02-E08, as the module and
  fake-backend pages describe; the questions it needed answered were settled by FND-100, and its
  criteria now state the answers. Joining it to the other fakes is being finished.
- 2026-12-04 — Rule of FND-100 added (U203).
- 2026-12-04 — Still In Progress. Missing: the Orders fake's `pricesOfParts` prices a Ubigo
  warehouse part like a restaurant, so the delivery's own prices (placing through
  `DeliveryPartsApi`, a part dropping, adding on) add 100 ALL for it, against FND-97; checkout's
  bill is right. The fee when only Ubigo products remain was since settled (U205) and is built.
- 2026-12-04 — Still In Progress. Closed: `pricesOfParts` adds nothing for a warehouse part, so
  a delivery placed directly, through checkout, after a part drops, and with Ubigo products
  added has the fee of checkout's bill, with tests. The warehouse part has no status of its own
  (U217), and Ubigo's store refuses pickup as `order.pickupNotOffered` (U220).
- 2026-12-04 — Done. Every criterion that needs no screen holds: `pricesOfParts` adds nothing for a
  warehouse part, so every way of placing gives checkout's fee; the fee when only Ubigo products
  remain was settled by U205 and is built; Ubigo's store refuses pickup (U220). Showing the fees
  and the tip's choices is I03-E23. From a clean `npm ci` under Node 22.21.0 (npm 10.9.4), the full
  `npm run check` passes in 413 s: 4,905 unit tests in 287 files, coverage 99.09% of statements,
  96.17% of branches, 99.38% of functions and 99.08% of lines, no architecture violation in 1,094
  modules, and 110 end-to-end tests passing in the installed Chrome, 25 skipped by viewport design;
  committed locally as `172c8bb`.
