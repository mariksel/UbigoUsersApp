# I02-E08-017 — Five orders in progress at once

| Field | Value |
| --- | --- |
| ID | `I02-E08-017` |
| Parent | [I02-E08 — Fakes for the extended features](I02-E08-fakes-for-the-extended-features-backlog.md) |
| Status | Done |
| Priority | High |
| Evidence | Approved; Implemented; Planned |
| Created | 2026-12-04 |
| Last updated | 2026-12-04 |
| Completed | 2026-12-04 |

## Scope

Extends the orders fake with the limit of FND-64: up to five orders in progress at once, each
tracked on its own. The orders page's rule that the app does not limit orders in progress (Approved
(FND-44)) is Superseded by FND-64.

Module: Orders.

## Acceptance criteria

- A customer can have up to five separate orders in progress at the same time, each tracked on its
  own (FND-64).
- Placing a sixth is refused with its own failure code until one is delivered, declined or
  cancelled (FND-64).
- A combined delivery counts as one (FND-64).
- The orders module page marks its "does not limit" rule Superseded and cites FND-64.
- Delivery, pickup and hosted group orders count toward the five, a combined delivery as one; a
  scheduled order counts only once its restaurant accepts it (FND-100, U152).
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

- [I02-E08-011 — Checkout quote and placing with the new price parts](I02-E08-011-checkout-quote-and-placing-with-the-new-price-parts.md)
- [I02-E08-012 — Combined deliveries: parts, answers and cancelling](I02-E08-012-combined-deliveries-parts-answers-and-cancelling.md)

## Sources and evidence

- [Project foundation: FND-64](../../../design/decisions/project-foundation.md#fnd-64--up-to-five-orders-in-progress-at-once)
- [Project foundation: FND-44](../../../design/decisions/project-foundation.md#fnd-44--builders-proposals-approved-at-the-i01-gate)
- [Module: Orders](../../../design/modules/orders.md)
- [Fake backend](../../../design/integrations/fake-backend.md)
- [Project foundation: FND-100](../../../design/decisions/project-foundation.md#fnd-100--rules-the-extended-features-need)

## Status history

- 2026-12-04 — Created as Proposed.
- 2026-12-04 — In Progress. Its fake was built in the first wave of I02-E08, as the module and
  fake-backend pages describe; the questions it needed answered were settled by FND-100, and its
  criteria now state the answers. Joining it to the other fakes is being finished.
- 2026-12-04 — Still In Progress. Missing: `DeliveryPartsApi.placeDelivery`, called directly rather
  than through checkout, does not check the limit of five, and no test covers it.
- 2026-12-04 — Still In Progress. Closed: `DeliveryPartsApi.placeDelivery` checks the limit of
  five like checkout (U152, U210), a retry under its key given back whatever the count, with
  tests.
- 2026-12-04 — Done. Every criterion holds: `DeliveryPartsApi.placeDelivery` checks the limit of
  five like checkout, with tests, and the orders page marks its old rule Superseded. The screens
  are I03-E06-003 (a sixth order refused) and I03-E07-006 (several orders in progress). From a
  clean `npm ci` under Node 22.21.0 (npm 10.9.4), the full `npm run check` passes in 413 s: 4,905
  unit tests in 287 files, coverage 99.09% of statements, 96.17% of branches, 99.38% of functions
  and 99.08% of lines, no architecture violation in 1,094 modules, and 110 end-to-end tests passing
  in the installed Chrome, 25 skipped by viewport design; committed locally as `172c8bb`.
