# I02-E08-014 — Adding to a placed delivery, with re-timing

| Field | Value |
| --- | --- |
| ID | `I02-E08-014` |
| Parent | [I02-E08 — Fakes for the extended features](I02-E08-fakes-for-the-extended-features-backlog.md) |
| Status | Done |
| Priority | High |
| Evidence | Approved; Implemented; Planned |
| Created | 2026-12-04 |
| Last updated | 2026-12-04 |
| Completed | 2026-12-04 |

## Scope

Extends the orders fake so that after placing, the customer can add items from another restaurant
or shop (FND-60) or Ubigo products from the tracking screen (FND-97) to the same delivery until the
driver picks up the first restaurant's food, with the whole delivery re-timed only when the
customer confirms.

Module: Orders.

## Acceptance criteria

- Items from another restaurant or shop can be added until the driver picks up the first
  restaurant's food; after that, adding is refused with its own failure code (FND-60).
- The added restaurant must lie within 2 km in a straight line of the placed order's restaurant,
  the delivery holds at most three, and the fee follows FND-58 (FND-57, FND-60).
- If the added restaurant cannot be ready by the planned pick-up, the fake returns the new, later
  arrival time; only when the customer confirms is the whole delivery re-timed, otherwise nothing
  is added (FND-60).
- Ubigo products can be added from the tracking screen until the driver picks up the first
  restaurant's food, brought by the same driver as a free extra stop (FND-97).
- An added part is answered and can be cancelled like any other part (FND-59, FND-61).
- An addition is paid the same way as the order: a card order charges the same card, a cash order
  adds it to the cash due, and credits can be applied if the customer chooses (FND-100, U158).
- The added restaurant's automatic deals apply, and the order's promo code extends to the added
  items when its conditions allow (FND-100, U163).
- An addition that makes the delivery arrive up to 5 minutes later is added without asking and the
  new time is shown; more than 5 minutes later needs the customer's confirmation (FND-100, U160).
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

- [I02-E08-012 — Combined deliveries: parts, answers and cancelling](I02-E08-012-combined-deliveries-parts-answers-and-cancelling.md)
- [I02-E08-013 — Multi-stop route and timed preparation](I02-E08-013-multi-stop-route-and-timed-preparation.md)
- [I02-E08-004 — Ubigo warehouses and products](I02-E08-004-ubigo-warehouses-and-products.md)

## Sources and evidence

- [Project foundation: FND-57](../../../design/decisions/project-foundation.md#fnd-57--at-most-three-restaurants-close-together)
- [Project foundation: FND-58](../../../design/decisions/project-foundation.md#fnd-58--delivery-fee-for-a-delivery-from-several-restaurants)
- [Project foundation: FND-59](../../../design/decisions/project-foundation.md#fnd-59--one-restaurant-declining-does-not-stop-the-others)
- [Project foundation: FND-60](../../../design/decisions/project-foundation.md#fnd-60--adding-a-restaurant-to-a-placed-order)
- [Project foundation: FND-61](../../../design/decisions/project-foundation.md#fnd-61--cancelling-a-part-of-a-combined-delivery)
- [Project foundation: FND-97](../../../design/decisions/project-foundation.md#fnd-97--ubigos-own-products-from-its-warehouse)
- [Module: Orders](../../../design/modules/orders.md)
- [Fake backend](../../../design/integrations/fake-backend.md)
- [Project foundation: FND-100](../../../design/decisions/project-foundation.md#fnd-100--rules-the-extended-features-need)

## Status history

- 2026-12-04 — Created as Proposed.
- 2026-12-04 — In Progress. Its fake was built in the first wave of I02-E08, as the module and
  fake-backend pages describe; the questions it needed answered were settled by FND-100, and its
  criteria now state the answers. Joining it to the other fakes is being finished.
- 2026-12-04 — Still In Progress. Missing tests: no add-on test for `order.restaurantTooFar`,
  `payment.cardNotFound`, `payment.cardExpired` or `credits.noAmount`, and none for the added
  restaurant's automatic deals (U163) or a code's exclusion. Needs a decision: adding is refused
  while the order awaits acceptance and closes at the route's first stop, the builder's reading of
  FND-60.
- 2026-12-04 — Still In Progress. Closed: tests for `order.restaurantTooFar`,
  `payment.cardNotFound` and `payment.cardExpired` when adding on, the added restaurant's
  automatic deals and a code's exclusion (U163), the 5-minute boundary, a refused later arrival
  leaving the parts as they were, and a warehouse addition leaving the fee. Adding is allowed
  from acceptance until the first pick-up in route order (U224). `credits.noAmount` cannot
  arise on an addition, as choosing no credits spends none; a test shows that.
- 2026-12-04 — Done. Every criterion that needs no screen holds: each refusal on adding, the added
  restaurant's deals, a code's exclusion and the 5-minute boundary have tests, and adding is
  allowed from acceptance until the first pick-up (U224). The screens are I03-E13-006 (the new
  time, and asking to confirm) and I03-E30-004 (Ubigo products from tracking). From a clean
  `npm ci` under Node 22.21.0 (npm 10.9.4), the full `npm run check` passes in 413 s: 4,905 unit
  tests in 287 files, coverage 99.09% of statements, 96.17% of branches, 99.38% of functions and
  99.08% of lines, no architecture violation in 1,094 modules, and 110 end-to-end tests passing in
  the installed Chrome, 25 skipped by viewport design; committed locally as `172c8bb`.
