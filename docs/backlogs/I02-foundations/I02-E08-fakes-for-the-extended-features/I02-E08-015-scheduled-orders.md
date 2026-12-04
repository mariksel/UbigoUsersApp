# I02-E08-015 — Scheduled orders

| Field | Value |
| --- | --- |
| ID | `I02-E08-015` |
| Parent | [I02-E08 — Fakes for the extended features](I02-E08-fakes-for-the-extended-features-backlog.md) |
| Status | Done |
| Priority | High |
| Evidence | Approved; Implemented; Planned |
| Created | 2026-12-04 |
| Last updated | 2026-12-04 |
| Completed | 2026-12-04 |

## Scope

Extends the orders fake so an order can be scheduled for a delivery slot later the same day
(FND-73), answered by the restaurant close to its preparation time, and cancelled until then
(FND-16).

Module: Orders.

## Acceptance criteria

- Besides "as soon as possible", an order can be placed for a delivery slot later the same day,
  within the restaurant's opening hours, in Tirana time (FND-73, FND-11).
- Slots are 15 minutes wide, such as 19:30 to 19:45 (FND-73).
- A slot on another day or outside the opening hours is refused with its own failure code (FND-73).
- The restaurant accepts a scheduled order close to its preparation time, on the simulated clock,
  and the customer can cancel it until then (FND-73, FND-16).
- Every kind of order can be scheduled: delivery, pickup, combined deliveries and group orders; a
  combined delivery's slots fall within every one of its restaurants' opening hours (FND-100,
  U153).
- The earliest slot starts at least 30 minutes from now, and the restaurant is asked to accept 15
  minutes before it would start preparing; until then the customer can cancel (FND-100, U154).
- A restaurant closed now but opening later today takes scheduled orders for slots after it opens
  (FND-100, U155).
- A scheduled order counts toward the five in progress only once its restaurant accepts it, and is
  planned to arrive at the start of its slot, any time within the slot counting as on time
  (FND-100, U152, U195).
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
- [I02-E04-002 — Simulated clock and speed](../I02-E04-fake-backend/I02-E04-002-simulated-clock-and-speed.md)

## Sources and evidence

- [Project foundation: FND-73](../../../design/decisions/project-foundation.md#fnd-73--scheduled-orders-same-day)
- [Project foundation: FND-16](../../../design/decisions/project-foundation.md#fnd-16--customer-cancellation)
- [Project foundation: FND-11](../../../design/decisions/project-foundation.md#fnd-11--launch-market)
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
