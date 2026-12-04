# I03-E14-002 — Choose as soon as possible or a delivery slot

| Field | Value |
| --- | --- |
| ID | `I03-E14-002` |
| Parent | [I03-E14 — Scheduled orders](I03-E14-scheduled-orders-backlog.md) |
| Status | Proposed |
| Priority | High |
| Evidence | Approved; Planned |
| Created | 2026-12-04 |
| Last updated | 2026-12-04 |
| Completed | Not completed |

## Scope

At checkout the customer chooses "as soon as possible" or a delivery time slot later the same day,
within the restaurant's opening hours, 15 minutes wide (FND-73).

Every kind of order can be scheduled: delivery, pickup (FND-74), a delivery from several
restaurants (FND-55) and a group order; a delivery from several restaurants is offered only slots
within every one of its restaurants' opening hours. The earliest slot starts at least 30 minutes
from now, and a restaurant closed now but opening later today takes scheduled orders for slots
after it opens (FND-100).

## Acceptance criteria

- Checkout offers "as soon as possible" and delivery slots 15 minutes wide, such as 19:30 to 19:45,
  shown on a 24-hour clock (REQ-PLAT-10).
- Every slot offered lies later the same day and within the restaurant's opening hours; no slot is
  offered for another day.
- The earliest slot starts at least 30 minutes from now (FND-100, answering U154).
- A restaurant closed now but opening later today shows its opening time and takes scheduled
  orders for slots after it opens (FND-100, answering U155).
- Delivery, pickup, a delivery from several restaurants and a group order can all be scheduled
  (FND-100, answering U153).
- The slots offered for a delivery from several restaurants fall within every one of its
  restaurants' opening hours (FND-100, answering U153).
- The chosen slot is shown in the order summary and on the placed order.
- A slot that is no longer available when the order is placed refuses the order with a reason, and
  the customer can choose another.
- Loading and error states are shown, and empty states where a list can be empty; when a call
  fails, as the fake's "fail the next call" switch makes it, the customer is told and can try
  again.
- The screens work at the phone and tablet sizes, meet WCAG 2.2 AA, give every control an
  accessible name (REQ-PLAT-13), and take their words from the text catalogue.

## Dependencies

- [I03-E14-001 — Design the scheduled order screens](I03-E14-001-design-the-scheduled-order-screens.md)
- [I03-E06-002 — Order summary and price breakdown](../I03-E06-checkout/I03-E06-002-order-summary-and-price-breakdown.md)
- [I03-E06-003 — Place the order](../I03-E06-checkout/I03-E06-003-place-the-order.md)
- [I02-E08-015 — Scheduled orders](../../I02-foundations/I02-E08-fakes-for-the-extended-features/I02-E08-015-scheduled-orders.md)

## Sources and evidence

- [Project foundation: FND-73](../../../design/decisions/project-foundation.md#fnd-73--scheduled-orders-same-day)
- [Project foundation: FND-55](../../../design/decisions/project-foundation.md#fnd-55--building-a-delivery-from-several-restaurants)
- [Project foundation: FND-74](../../../design/decisions/project-foundation.md#fnd-74--pickup)
- [Project foundation: FND-54](../../../design/decisions/project-foundation.md#fnd-54--the-finished-app-has-more-features-all-production-ready)
- [Project foundation: FND-100](../../../design/decisions/project-foundation.md#fnd-100--rules-the-extended-features-need)
- [Requirements: Platforms and layout](../../../design/requirements.md#platforms-and-layout)
- [Orders module](../../../design/modules/orders.md)

## Status history

- 2026-12-04 — Created as Proposed.
- 2026-12-04 — Questions answered by FND-100 (U153, U154, U155); criteria updated. The time choice
  shared with I03-E06-005 now lives here only.
