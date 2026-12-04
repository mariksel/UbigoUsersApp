# I02-E08-013 — Multi-stop route and timed preparation

| Field | Value |
| --- | --- |
| ID | `I02-E08-013` |
| Parent | [I02-E08 — Fakes for the extended features](I02-E08-fakes-for-the-extended-features-backlog.md) |
| Status | Done |
| Priority | High |
| Evidence | Approved; Implemented; Planned |
| Created | 2026-12-04 |
| Last updated | 2026-12-04 |
| Completed | 2026-12-04 |

## Scope

Extends the tracking fake and the ride planner so one driver collects every part of a delivery in
turn and delivers everything in one drop, with each part's preparation timed so it is ready when
the driver arrives (FND-56), the warehouse collected on the way (FND-97), and the delivery tracked
on one screen (FND-62).

Module: Tracking.

## Acceptance criteria

- One driver picks up from each restaurant, shop and warehouse in turn and delivers everything in
  one drop (FND-56, FND-97).
- Each restaurant's preparation is timed so that its food is ready when the driver arrives, and
  food does not wait at the first stop: in the fake, each part's planned ready time is the driver's
  planned arrival at its stop (FND-56).
- Tracking gives one arrival time for the delivery, the driver's route through each stop to the
  customer, and each part's status (FND-62).
- When a part drops before its pick-up, the route leaves out its stop and the arrival time is
  worked out again (FND-59, FND-61).
- Several deliveries in progress at once each move on their own (FND-64).
- The stops are visited in the order that makes the route shortest, and each restaurant is told
  when to start preparing so its food is ready as the driver arrives (FND-100, U159).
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
- [I02-E08-004 — Ubigo warehouses and products](I02-E08-004-ubigo-warehouses-and-products.md)
- [I02-E04-005 — Synthetic map](../I02-E04-fake-backend/I02-E04-005-synthetic-map.md)
- [I02-E04-009 — Tracking fake with driver movement](../I02-E04-fake-backend/I02-E04-009-tracking-fake-with-driver-movement.md)

## Sources and evidence

- [Project foundation: FND-56](../../../design/decisions/project-foundation.md#fnd-56--one-driver-collects-every-part-of-a-delivery)
- [Project foundation: FND-59](../../../design/decisions/project-foundation.md#fnd-59--one-restaurant-declining-does-not-stop-the-others)
- [Project foundation: FND-61](../../../design/decisions/project-foundation.md#fnd-61--cancelling-a-part-of-a-combined-delivery)
- [Project foundation: FND-62](../../../design/decisions/project-foundation.md#fnd-62--tracking-a-combined-delivery)
- [Project foundation: FND-64](../../../design/decisions/project-foundation.md#fnd-64--up-to-five-orders-in-progress-at-once)
- [Project foundation: FND-97](../../../design/decisions/project-foundation.md#fnd-97--ubigos-own-products-from-its-warehouse)
- [Module: Tracking](../../../design/modules/tracking.md)
- [Module: Maps](../../../design/modules/maps.md)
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
