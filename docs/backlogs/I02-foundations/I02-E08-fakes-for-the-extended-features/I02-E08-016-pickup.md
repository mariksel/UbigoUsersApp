# I02-E08-016 — Pickup

| Field | Value |
| --- | --- |
| ID | `I02-E08-016` |
| Parent | [I02-E08 — Fakes for the extended features](I02-E08-fakes-for-the-extended-features-backlog.md) |
| Status | Done |
| Priority | High |
| Evidence | Approved; Implemented; Planned |
| Created | 2026-12-04 |
| Last updated | 2026-12-04 |
| Completed | 2026-12-04 |

## Scope

Extends the orders fake so the customer can choose pickup instead of delivery at checkout (FND-74):
one restaurant only, no delivery fee, a ready time and a "ready for pickup" status, paid at the
counter.

Module: Orders.

## Acceptance criteria

- An order is placed for delivery or for pickup (FND-74).
- A pickup order holds one restaurant's items only; one with more is refused with its own failure
  code (FND-74).
- A pickup order has no delivery fee and no driver (FND-74).
- The order gives the restaurant's address and a ready time, and has a "ready for pickup" status
  (FND-74).
- The customer pays in cash at the counter, with any credits chosen at checkout taken off (FND-74).
- A pickup order ends when the restaurant marks it collected on handover, and is then rated for the
  food only (FND-100, U156).
- A pickup order is paid by card in the app or in cash at the counter, with any credits taken off;
  it pays no service fee and offers no tip (FND-100, U145, U150).
- Whether Ubigo's own store offers pickup is not decided, so it stays out of this item until the
  user decides it; it is on the open decisions page.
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

## Sources and evidence

- [Project foundation: FND-74](../../../design/decisions/project-foundation.md#fnd-74--pickup)
- [Project foundation: FND-79](../../../design/decisions/project-foundation.md#fnd-79--orders-can-be-paid-by-card-or-cash)
- [Project foundation: FND-81](../../../design/decisions/project-foundation.md#fnd-81--a-service-fee-and-no-other-extra-fees)
- [Module: Orders](../../../design/modules/orders.md)
- [Fake backend](../../../design/integrations/fake-backend.md)
- [Project foundation: FND-100](../../../design/decisions/project-foundation.md#fnd-100--rules-the-extended-features-need)

## Status history

- 2026-12-04 — Created as Proposed.
- 2026-12-04 — In Progress. Its fake was built in the first wave of I02-E08, as the module and
  fake-backend pages describe; the questions it needed answered were settled by FND-100, and its
  criteria now state the answers. Joining it to the other fakes is being finished.
- 2026-12-04 — Done. Implemented; targeted checks pass; full npm run check by I02-E09. Whether
  Ubigo's store offers pickup is still open and is now on the open decisions page.
- 2026-12-04 — Still Done; the full check it left to I02-E09 has run. From a clean `npm ci` under
  Node 22.21.0 (npm 10.9.4), the full `npm run check` passes in 413 s: 4,905 unit tests in 287
  files, coverage 99.09% of statements, 96.17% of branches, 99.38% of functions and 99.08% of
  lines, no architecture violation in 1,094 modules, and 110 end-to-end tests passing in the
  installed Chrome, 25 skipped by viewport design; committed locally as `172c8bb`. Whether Ubigo's
  store offers pickup was since settled by U220, delivery only, and is built: such a pickup is
  refused as `order.pickupNotOffered`, with tests.
