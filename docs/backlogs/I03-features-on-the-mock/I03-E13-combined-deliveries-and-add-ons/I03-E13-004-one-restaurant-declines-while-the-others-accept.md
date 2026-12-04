# I03-E13-004 — One restaurant declines while the others accept

| Field | Value |
| --- | --- |
| ID | `I03-E13-004` |
| Parent | [I03-E13 — Combined deliveries and add-ons](I03-E13-combined-deliveries-and-add-ons-backlog.md) |
| Status | Proposed |
| Priority | High |
| Evidence | Approved; Planned |
| Created | 2026-12-04 |
| Last updated | 2026-12-04 |
| Completed | Not completed |

## Scope

When one restaurant in a combined delivery declines while others accept, the accepted parts go
ahead and the declined part is dropped (FND-59). The service fee, 5% of the food total (FND-81),
is worked out again when a part drops (FND-100, answering U203).

## Acceptance criteria

- The accepted parts go ahead; the declined part's items and its surcharge are taken off the total,
  and the customer is told which restaurant declined and why.
- When the first restaurant declines, the next restaurant becomes the base: the fee is its normal
  fee to the customer plus 100 ALL for each remaining extra restaurant, and the customer sees the
  new fee whether it went up or down.
- When every restaurant declines, the order is declined as any order is (FND-15). When every part
  drops, some declined and some cancelled, the order ends as declined, since at least one
  restaurant declined (FND-100, answering U162).
- When a part drops, the service fee is worked out again on the remaining food, with the same
  rounding and 50 to 200 ALL bounds, and the difference is refunded (FND-100, answering U203).
- A member's free delivery earned when ordering stays free when a part drops and the food total
  falls to 700 ALL or below (FND-100, answering U185).
- Loading and error states are shown, and empty states where a list can be empty; when a call
  fails, as the fake's "fail the next call" switch makes it, the customer is told and can try
  again.
- The screens work at the phone and tablet sizes, meet WCAG 2.2 AA, give every control an
  accessible name (REQ-PLAT-13), and take their words from the text catalogue.

## Dependencies

- [I03-E13-003 — Delivery fee and checkout for a combined delivery](I03-E13-003-delivery-fee-and-checkout-for-a-combined-delivery.md)
- [I03-E07-002 — Order status from waiting to delivered](../I03-E07-order-tracking/I03-E07-002-order-status-from-waiting-to-delivered.md)
- [I02-E08-012 — Combined deliveries: parts, answers and cancelling](../../I02-foundations/I02-E08-fakes-for-the-extended-features/I02-E08-012-combined-deliveries-parts-answers-and-cancelling.md)

## Sources and evidence

- [Project foundation: FND-59](../../../design/decisions/project-foundation.md#fnd-59--one-restaurant-declining-does-not-stop-the-others)
- [Project foundation: FND-15](../../../design/decisions/project-foundation.md#fnd-15--restaurant-accepts-or-declines)
- [Project foundation: FND-81](../../../design/decisions/project-foundation.md#fnd-81--a-service-fee-and-no-other-extra-fees)
- [Project foundation: FND-54](../../../design/decisions/project-foundation.md#fnd-54--the-finished-app-has-more-features-all-production-ready)
- [Requirements: Platforms and layout](../../../design/requirements.md#platforms-and-layout)
- [Orders module](../../../design/modules/orders.md)
- [Project foundation: FND-100](../../../design/decisions/project-foundation.md#fnd-100--rules-the-extended-features-need)

## Status history

- 2026-12-04 — Created as Proposed.
- 2026-12-04 — Questions answered by FND-100 (U162, U185, U203); criteria updated.
