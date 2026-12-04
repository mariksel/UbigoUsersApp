# I03-E07-004 — Driver on the map and arrival time

| Field | Value |
| --- | --- |
| ID | `I03-E07-004` |
| Parent | [I03-E07 — Order tracking](I03-E07-order-tracking-backlog.md) |
| Status | Proposed |
| Priority | High |
| Evidence | Approved; Planned |
| Created | 2026-12-03 |
| Last updated | 2026-12-04 |
| Completed | Not completed |

## Scope

While the order is on the way, the synthetic map shows the driver's live position and the delivery
address, with an estimated arrival time that updates (FND-25).

For a delivery from several restaurants, one driver picks up from each restaurant in turn and
delivers everything in one drop, and the map shows the driver's route through each restaurant to
the customer (FND-56, FND-62); a Ubigo warehouse added to the delivery is a stop on the way
(FND-97).

## Acceptance criteria

- The driver moves on the map while the order is on the way.
- The arrival time updates as the driver moves.
- A delivery from several restaurants shows the driver's route through each restaurant, in the
  order the driver visits them, to the customer, with one arrival time (FND-56, FND-62).
- A Ubigo warehouse in the delivery shows as a stop on the route (FND-97).
- Loading and error states are shown, and empty states where a list can be empty; when a call
  fails, as the fake's "fail the next call" switch makes it, the customer is told and can try again
  (FND-54).
- The screens work at the phone and tablet sizes, meet WCAG 2.2 AA, give every control an
  accessible name (REQ-PLAT-13), and take their words from the text catalogue.

## Dependencies

- [I03-E07-002 — Order status from waiting to delivered](I03-E07-002-order-status-from-waiting-to-delivered.md)
- [I02-E04-009 — Tracking fake with driver movement](../../I02-foundations/I02-E04-fake-backend/I02-E04-009-tracking-fake-with-driver-movement.md)
- [I02-E08-013 — Multi-stop route and timed preparation](../../I02-foundations/I02-E08-fakes-for-the-extended-features/I02-E08-013-multi-stop-route-and-timed-preparation.md)

## Sources and evidence

- [Project foundation: FND-7](../../../design/decisions/project-foundation.md#fnd-7--first-release-scope)
- [Project foundation: FND-25](../../../design/decisions/project-foundation.md#fnd-25--maps)
- [Project foundation: FND-54](../../../design/decisions/project-foundation.md#fnd-54--the-finished-app-has-more-features-all-production-ready)
- [Project foundation: FND-56](../../../design/decisions/project-foundation.md#fnd-56--one-driver-collects-every-part-of-a-delivery)
- [Project foundation: FND-62](../../../design/decisions/project-foundation.md#fnd-62--tracking-a-combined-delivery)
- [Project foundation: FND-97](../../../design/decisions/project-foundation.md#fnd-97--ubigos-own-products-from-its-warehouse)
- [Requirements: Order tracking](../../../design/requirements.md#order-tracking)
- [Requirements: Platforms and layout](../../../design/requirements.md#platforms-and-layout)

## Status history

- 2026-12-03 — Created as Proposed.
- 2026-12-04 — Scope updated for FND-54, FND-56, FND-62 and FND-97 (FND-98).
