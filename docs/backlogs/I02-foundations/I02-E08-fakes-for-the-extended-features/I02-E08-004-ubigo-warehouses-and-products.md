# I02-E08-004 — Ubigo warehouses and products

| Field | Value |
| --- | --- |
| ID | `I02-E08-004` |
| Parent | [I02-E08 — Fakes for the extended features](I02-E08-fakes-for-the-extended-features-backlog.md) |
| Status | Done |
| Priority | High |
| Evidence | Approved; Implemented; Planned |
| Created | 2026-12-04 |
| Last updated | 2026-12-04 |
| Completed | 2026-12-04 |

## Scope

Ubigo's own products from its own warehouses (FND-97): a port and fake for the warehouses, their
stock and the products; Ubigo's own store, browsed like any shop; suggestions of products to add in
the cart, at checkout and on the tracking screen; and choosing the warehouse that serves an order.
The warehouse stop on the route is I02-E08-013, adding products from tracking I02-E08-014, and the
flat fee I02-E08-005.

Module: Restaurants, which holds Ubigo's store, a shop of Ubigo's kind, with its products and its
warehouses as the store's locations with stock (FND-99); the warehouse stop is in Orders.

## Acceptance criteria

- There are several warehouses in different areas and cities, each with its own stock of Ubigo
  products (FND-97).
- Ubigo's own store is listed and browsed like any shop, and its products can be ordered on their
  own, without a restaurant (FND-97).
- The port gives product suggestions for the cart, checkout and tracking screens (FND-97).
- An order with Ubigo products uses the warehouse nearest the driver's route that has the products
  in stock (FND-97).
- The warehouse is only a stop on the route: the products are reserved from its stock when the
  order is placed, it neither accepts nor declines and has no status, and reserved stock goes back
  when an order or part does not go ahead (FND-100, U161, U197).
- Ubigo's store is listed with the other shops in discovery and search and is open around the clock
  (FND-100, U197).
- How "nearest the driver's route" is measured and what happens when no one warehouse has every
  product in stock are the builder's call, Proposed; which products are suggested where is left to
  I03-E30.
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

- [I02-E08-001 — Modules and graph edges for the extended features](I02-E08-001-modules-and-graph-edges-for-the-extended-features.md)
- [I02-E08-002 — Shops catalogue: kinds, packs, 18+, over the counter, dietary tags and price levels](I02-E08-002-shops-catalogue.md)
- [I02-E04-005 — Synthetic map](../I02-E04-fake-backend/I02-E04-005-synthetic-map.md)

## Sources and evidence

- [Project foundation: FND-97](../../../design/decisions/project-foundation.md#fnd-97--ubigos-own-products-from-its-warehouse)
- [Project foundation: FND-86](../../../design/decisions/project-foundation.md#fnd-86--a-marketplace-of-any-kind-of-shop)
- [Project foundation: FND-99](../../../design/decisions/project-foundation.md#fnd-99--module-map-for-the-extended-features)
- [Module: Restaurants](../../../design/modules/restaurants.md)
- [Module: Orders](../../../design/modules/orders.md)
- [Fake backend](../../../design/integrations/fake-backend.md)
- [Project foundation: FND-100](../../../design/decisions/project-foundation.md#fnd-100--rules-the-extended-features-need)

## Status history

- 2026-12-04 — Created as Proposed.
- 2026-12-04 — Scope updated for FND-99.
- 2026-12-04 — In Progress. Its fake was built in the first wave of I02-E08, as the module and
  fake-backend pages describe; the questions it needed answered were settled by FND-100, and its
  criteria now state the answers. Joining it to the other fakes is being finished.
- 2026-12-04 — Still In Progress. Missing: no port has a call for suggesting Ubigo products. Needs
  a decision: the warehouse part has the Preparing status, while U161 gives it no status of its
  own.
- 2026-12-04 — Still In Progress. Added in wave 5: the restaurants port's `ubigoSuggestions`
  gives the products to suggest on the cart, checkout and tracking screens, those a warehouse in
  range has in stock; which ones each screen shows stays with I03-E30. Still needs a decision:
  the warehouse part's Preparing status against U161.
- 2026-12-04 — Done. Every criterion that needs no screen holds: `ubigoSuggestions` gives the
  products to suggest, and the warehouse part has no status of its own (U217), its ready time being
  `null`. How the warehouse nearest the route is measured, and what happens when no one warehouse
  has every product, stay the builder's call, for approval at I02-E09. The screens are I03-E30-002
  (the store), I03-E30-003 (suggestions in the cart and checkout) and I03-E30-004 (adding from
  tracking). From a clean `npm ci` under Node 22.21.0 (npm 10.9.4), the full `npm run check` passes
  in 413 s: 4,905 unit tests in 287 files, coverage 99.09% of statements, 96.17% of branches,
  99.38% of functions and 99.08% of lines, no architecture violation in 1,094 modules, and 110
  end-to-end tests passing in the installed Chrome, 25 skipped by viewport design; committed
  locally as `172c8bb`.
