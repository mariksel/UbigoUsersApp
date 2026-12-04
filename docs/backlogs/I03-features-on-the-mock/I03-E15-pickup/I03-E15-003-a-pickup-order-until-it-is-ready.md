# I03-E15-003 — A pickup order until it is ready

| Field | Value |
| --- | --- |
| ID | `I03-E15-003` |
| Parent | [I03-E15 — Pickup](I03-E15-pickup-backlog.md) |
| Status | Proposed |
| Priority | High |
| Evidence | Approved; Planned |
| Created | 2026-12-04 |
| Last updated | 2026-12-04 |
| Completed | Not completed |

## Scope

After placing a pickup order, the app shows the restaurant's address, a ready time and a "ready for
pickup" status (FND-74). The order waits for the restaurant to accept or decline it and can be
cancelled until then, like any order (FND-15, FND-16).

A pickup order ends when the restaurant marks it collected on handover, not by a driver as
deliveries do (FND-91); the customer then rates the food only (FND-100).

## Acceptance criteria

- The pickup order shows the restaurant's address and a ready time.
- When the food is ready, the order shows the status "ready for pickup".
- The order ends when the restaurant marks it collected on handover (FND-100, answering U156).
- A collected pickup order is rated for its food only, with no delivery stars (FND-100, answering
  U156).
- While the restaurant has not accepted it, the order can be cancelled after confirming.
- Loading and error states are shown, and empty states where a list can be empty; when a call
  fails, as the fake's "fail the next call" switch makes it, the customer is told and can try
  again.
- The screens work at the phone and tablet sizes, meet WCAG 2.2 AA, give every control an
  accessible name (REQ-PLAT-13), and take their words from the text catalogue.

## Dependencies

- [I03-E15-002 — Choose pickup at checkout](I03-E15-002-choose-pickup-at-checkout.md)
- [I03-E07-002 — Order status from waiting to delivered](../I03-E07-order-tracking/I03-E07-002-order-status-from-waiting-to-delivered.md)
- [I03-E07-003 — Cancel while waiting and get help](../I03-E07-order-tracking/I03-E07-003-cancel-while-waiting-and-get-help.md)
- [I03-E08-004 — Rate an order](../I03-E08-after-delivery/I03-E08-004-rate-an-order.md)
- [I02-E08-016 — Pickup](../../I02-foundations/I02-E08-fakes-for-the-extended-features/I02-E08-016-pickup.md)

## Sources and evidence

- [Project foundation: FND-74](../../../design/decisions/project-foundation.md#fnd-74--pickup)
- [Project foundation: FND-15](../../../design/decisions/project-foundation.md#fnd-15--restaurant-accepts-or-declines)
- [Project foundation: FND-16](../../../design/decisions/project-foundation.md#fnd-16--customer-cancellation)
- [Project foundation: FND-91](../../../design/decisions/project-foundation.md#fnd-91--the-driver-marks-a-delivery-delivered)
- [Project foundation: FND-54](../../../design/decisions/project-foundation.md#fnd-54--the-finished-app-has-more-features-all-production-ready)
- [Project foundation: FND-100](../../../design/decisions/project-foundation.md#fnd-100--rules-the-extended-features-need)
- [Requirements: Platforms and layout](../../../design/requirements.md#platforms-and-layout)
- [Orders module](../../../design/modules/orders.md)
- [Tracking module](../../../design/modules/tracking.md)

## Status history

- 2026-12-04 — Created as Proposed.
- 2026-12-04 — Questions answered by FND-100 (U156); criteria updated, and I03-E08-004 added as a
  dependency for rating. The pickup rating rule of I03-E08-004 lives here only.
