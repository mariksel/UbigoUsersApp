# I03-E13-007 — Track a combined delivery

| Field | Value |
| --- | --- |
| ID | `I03-E13-007` |
| Parent | [I03-E13 — Combined deliveries and add-ons](I03-E13-combined-deliveries-and-add-ons-backlog.md) |
| Status | Proposed |
| Priority | High |
| Evidence | Approved; Planned |
| Created | 2026-12-04 |
| Last updated | 2026-12-04 |
| Completed | Not completed |

## Scope

Track a delivery from several restaurants on one screen, with one arrival time, the driver's route
through each restaurant to the customer, and each part's own status (FND-62). One driver collects
from each restaurant in turn and delivers everything in one drop (FND-56).

## Acceptance criteria

- One screen shows the whole delivery with one arrival time.
- The map shows the driver's route through each restaurant, in the order the driver visits them, to
  the customer.
- The stops are visited in the order that makes the route shortest, and each restaurant is told
  when to start preparing so its food is ready as the driver arrives (FND-100, answering U159).
- A Ubigo warehouse on the route is shown only as a stop, with no status of its own (FND-100,
  answering U161).
- Each restaurant's part shows its own status: waiting, preparing, picked up, declined or
  cancelled.
- Loading and error states are shown, and empty states where a list can be empty; when a call
  fails, as the fake's "fail the next call" switch makes it, the customer is told and can try
  again.
- The screens work at the phone and tablet sizes, meet WCAG 2.2 AA, give every control an
  accessible name (REQ-PLAT-13), and take their words from the text catalogue.

## Dependencies

- [I03-E13-003 — Delivery fee and checkout for a combined delivery](I03-E13-003-delivery-fee-and-checkout-for-a-combined-delivery.md)
- [I03-E07-002 — Order status from waiting to delivered](../I03-E07-order-tracking/I03-E07-002-order-status-from-waiting-to-delivered.md)
- [I03-E07-004 — Driver on the map and arrival time](../I03-E07-order-tracking/I03-E07-004-driver-on-the-map-and-arrival-time.md)
- [I02-E08-013 — Multi-stop route and timed preparation](../../I02-foundations/I02-E08-fakes-for-the-extended-features/I02-E08-013-multi-stop-route-and-timed-preparation.md)

## Sources and evidence

- [Project foundation: FND-62](../../../design/decisions/project-foundation.md#fnd-62--tracking-a-combined-delivery)
- [Project foundation: FND-56](../../../design/decisions/project-foundation.md#fnd-56--one-driver-collects-every-part-of-a-delivery)
- [Project foundation: FND-54](../../../design/decisions/project-foundation.md#fnd-54--the-finished-app-has-more-features-all-production-ready)
- [Requirements: Platforms and layout](../../../design/requirements.md#platforms-and-layout)
- [Tracking module](../../../design/modules/tracking.md)
- [Project foundation: FND-100](../../../design/decisions/project-foundation.md#fnd-100--rules-the-extended-features-need)

## Status history

- 2026-12-04 — Created as Proposed.
- 2026-12-04 — Rules of FND-100 added (U159, U161).
