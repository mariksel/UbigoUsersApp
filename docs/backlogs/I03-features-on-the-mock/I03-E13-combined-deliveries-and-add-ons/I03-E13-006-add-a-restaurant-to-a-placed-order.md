# I03-E13-006 — Add a restaurant to a placed order

| Field | Value |
| --- | --- |
| ID | `I03-E13-006` |
| Parent | [I03-E13 — Combined deliveries and add-ons](I03-E13-combined-deliveries-and-add-ons-backlog.md) |
| Status | Proposed |
| Priority | High |
| Evidence | Approved; Planned |
| Created | 2026-12-04 |
| Last updated | 2026-12-04 |
| Completed | Not completed |

## Scope

After placing an order, add items from another restaurant to the same delivery until the driver
picks up the first restaurant's food, under the limits of FND-57 measured from the placed order's
restaurant and the fee of FND-58 (FND-60).

The added items are paid the same way as the order, by card (FND-79) or cash, and credits (FND-67)
can be applied if the customer chooses. An addition that makes the delivery arrive up to 5 minutes
later is added without asking; more than 5 minutes later needs the customer's confirmation
(FND-100).

## Acceptance criteria

- Items from another restaurant can be added only until the driver picks up the first restaurant's
  food; if the pickup happens before the addition is confirmed, nothing is added and the customer
  is told why.
- A fourth restaurant, or one more than 2 km in a straight line from the placed order's restaurant,
  is refused with a reason.
- The delivery fee becomes the base fee plus 100 ALL for each extra restaurant.
- When the addition makes the delivery arrive up to 5 minutes later, it is added without asking and
  the new arrival time is shown (FND-100, answering U160).
- When the addition makes the delivery arrive more than 5 minutes later, the app shows the new,
  later arrival time; only if the customer confirms is the whole delivery re-timed, otherwise
  nothing is added (FND-60; FND-100, answering U160).
- Added items are paid the same way as the order: a card order charges the same card for the
  extra, a cash order adds it to the cash due, and credits can be applied if the customer chooses
  (FND-100, answering U158).
- The added part waits for its restaurant like any part, and can be declined (FND-59) or cancelled
  (FND-61).
- Loading and error states are shown, and empty states where a list can be empty; when a call
  fails, as the fake's "fail the next call" switch makes it, the customer is told and can try
  again.
- The screens work at the phone and tablet sizes, meet WCAG 2.2 AA, give every control an
  accessible name (REQ-PLAT-13), and take their words from the text catalogue.

## Dependencies

- [I03-E13-005 — Cancel one part of a combined delivery](I03-E13-005-cancel-one-part-of-a-combined-delivery.md)
- [I03-E07-002 — Order status from waiting to delivered](../I03-E07-order-tracking/I03-E07-002-order-status-from-waiting-to-delivered.md)
- [I02-E08-014 — Adding to a placed delivery, with re-timing](../../I02-foundations/I02-E08-fakes-for-the-extended-features/I02-E08-014-adding-to-a-placed-delivery-with-re-timing.md)

## Sources and evidence

- [Project foundation: FND-60](../../../design/decisions/project-foundation.md#fnd-60--adding-a-restaurant-to-a-placed-order)
- [Project foundation: FND-57](../../../design/decisions/project-foundation.md#fnd-57--at-most-three-restaurants-close-together)
- [Project foundation: FND-58](../../../design/decisions/project-foundation.md#fnd-58--delivery-fee-for-a-delivery-from-several-restaurants)
- [Project foundation: FND-59](../../../design/decisions/project-foundation.md#fnd-59--one-restaurant-declining-does-not-stop-the-others)
- [Project foundation: FND-61](../../../design/decisions/project-foundation.md#fnd-61--cancelling-a-part-of-a-combined-delivery)
- [Project foundation: FND-67](../../../design/decisions/project-foundation.md#fnd-67--spending-credits-at-checkout)
- [Project foundation: FND-79](../../../design/decisions/project-foundation.md#fnd-79--orders-can-be-paid-by-card-or-cash)
- [Project foundation: FND-54](../../../design/decisions/project-foundation.md#fnd-54--the-finished-app-has-more-features-all-production-ready)
- [Project foundation: FND-100](../../../design/decisions/project-foundation.md#fnd-100--rules-the-extended-features-need)
- [Requirements: Platforms and layout](../../../design/requirements.md#platforms-and-layout)
- [Orders module](../../../design/modules/orders.md)

## Status history

- 2026-12-04 — Created as Proposed.
- 2026-12-04 — Questions answered by FND-100 (U158, U160); criteria updated.
