# I02-E08-012 — Combined deliveries: parts, answers and cancelling

| Field | Value |
| --- | --- |
| ID | `I02-E08-012` |
| Parent | [I02-E08 — Fakes for the extended features](I02-E08-fakes-for-the-extended-features-backlog.md) |
| Status | Done |
| Priority | High |
| Evidence | Approved; Implemented; Planned |
| Created | 2026-12-04 |
| Last updated | 2026-12-04 |
| Completed | 2026-12-04 |

## Scope

Extends the orders fake so one delivery holds parts from up to three restaurants or shops, checked
out once (FND-55, FND-57, FND-86), with each part answered and cancelled on its own (FND-59,
FND-61), and counted as one order (FND-64). The route and the timing are I02-E08-013; adding after
placing is I02-E08-014.

Module: Orders.

## Acceptance criteria

- One delivery can hold items from several restaurants and shops, checked out once (FND-55,
  FND-86).
- A delivery combines at most three restaurants or shops, each within 2 km in a straight line of
  the first restaurant in the cart; placing one with a fourth, or with one farther away, is refused
  with its own failure code (FND-57).
- A Ubigo warehouse stop does not count toward the three or the 2 km rule (FND-97).
- Each restaurant answers its own part: it accepts with a preparation time or declines with a
  reason (FND-15, FND-59).
- When one part is declined and others accept, the accepted parts go ahead; the declined part's
  items and surcharge come off the total, and the customer is told why; when the first restaurant
  declines, the next becomes the base and the fee is recalculated (FND-59).
- Each part can be cancelled on its own until its restaurant accepts it; the rest continues, with
  the total and fee recalculated as FND-59 (FND-61).
- Each part has its own status: waiting, preparing, picked up, declined or cancelled (FND-62).
- Credits come back as FND-69 says when a part drops.
- When every part drops, the order ends as declined if at least one restaurant declined, and as
  cancelled only when the customer cancelled every part (FND-100, U162).
- Its state is kept in the fake backend's IndexedDB stores, registered with System, so it survives
  a restart, and reset demo data restores its sample data (FND-30).
- Every call honours System's "fail the next call" switch, and every refusal is a typed failure
  with a dotted code under the module's prefix, as FND-49 names them.
- Its rules read the time from the `Clock` port and randomness from `RandomSource`; unit tests with
  a manual clock cover every rule and every refusal named here.
- The architecture check passes: no import that the module graph does not show, fakes included.
- The module page and the fake-backend page describe the port, the rules and the failure codes as
  built.

## Dependencies

- [I02-E08-002 — Shops catalogue: kinds, packs, 18+, over the counter, dietary tags and price levels](I02-E08-002-shops-catalogue.md)
- [I02-E08-004 — Ubigo warehouses and products](I02-E08-004-ubigo-warehouses-and-products.md)
- [I02-E08-005 — Pricing engine](I02-E08-005-pricing-engine.md)
- [I02-E08-011 — Checkout quote and placing with the new price parts](I02-E08-011-checkout-quote-and-placing-with-the-new-price-parts.md)
- [I02-E04-008 — Orders fake with accept, decline, cancel and progress](../I02-E04-fake-backend/I02-E04-008-orders-fake.md)

## Sources and evidence

- [Project foundation: FND-55](../../../design/decisions/project-foundation.md#fnd-55--building-a-delivery-from-several-restaurants)
- [Project foundation: FND-57](../../../design/decisions/project-foundation.md#fnd-57--at-most-three-restaurants-close-together)
- [Project foundation: FND-59](../../../design/decisions/project-foundation.md#fnd-59--one-restaurant-declining-does-not-stop-the-others)
- [Project foundation: FND-61](../../../design/decisions/project-foundation.md#fnd-61--cancelling-a-part-of-a-combined-delivery)
- [Project foundation: FND-62](../../../design/decisions/project-foundation.md#fnd-62--tracking-a-combined-delivery)
- [Project foundation: FND-64](../../../design/decisions/project-foundation.md#fnd-64--up-to-five-orders-in-progress-at-once)
- [Project foundation: FND-69](../../../design/decisions/project-foundation.md#fnd-69--credits-come-back-when-an-order-does-not-go-ahead)
- [Project foundation: FND-86](../../../design/decisions/project-foundation.md#fnd-86--a-marketplace-of-any-kind-of-shop)
- [Project foundation: FND-97](../../../design/decisions/project-foundation.md#fnd-97--ubigos-own-products-from-its-warehouse)
- [Project foundation: FND-15](../../../design/decisions/project-foundation.md#fnd-15--restaurant-accepts-or-declines)
- [Module: Orders](../../../design/modules/orders.md)
- [Fake backend](../../../design/integrations/fake-backend.md)
- [Project foundation: FND-100](../../../design/decisions/project-foundation.md#fnd-100--rules-the-extended-features-need)

## Status history

- 2026-12-04 — Created as Proposed.
- 2026-12-04 — In Progress. Its fake was built in the first wave of I02-E08, as the module and
  fake-backend pages describe; the questions it needed answered were settled by FND-100, and its
  criteria now state the answers. Joining it to the other fakes is being finished.
- 2026-12-04 — Done. Implemented; targeted checks pass; full npm run check by I02-E09.
- 2026-12-04 — Still Done; the full check it left to I02-E09 has run. From a clean `npm ci` under
  Node 22.21.0 (npm 10.9.4), the full `npm run check` passes in 413 s: 4,905 unit tests in 287
  files, coverage 99.09% of statements, 96.17% of branches, 99.38% of functions and 99.08% of
  lines, no architecture violation in 1,094 modules, and 110 end-to-end tests passing in the
  installed Chrome, 25 skipped by viewport design; committed locally as `172c8bb`.
