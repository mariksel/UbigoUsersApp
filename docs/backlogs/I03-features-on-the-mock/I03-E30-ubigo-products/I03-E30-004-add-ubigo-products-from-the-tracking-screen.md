# I03-E30-004 — Add Ubigo products from the tracking screen

| Field | Value |
| --- | --- |
| ID | `I03-E30-004` |
| Parent | [I03-E30 — Ubigo products](I03-E30-ubigo-products-backlog.md) |
| Status | Proposed |
| Priority | High |
| Evidence | Approved; Planned |
| Created | 2026-12-04 |
| Last updated | 2026-12-04 |
| Completed | Not completed |

## Scope

While the order is prepared, the tracking screen offers Ubigo products under "Add to your
delivery", brought by the same driver, until the driver picks up the first restaurant's food, as
FND-60 (FND-97). The added products are paid, and may move the arrival time, by the same rules as
items added to a placed order (FND-100).

## Acceptance criteria

- The tracking screen shows "Add to your delivery" until the driver picks up the first restaurant's
  food, and not after.
- Added products join the same delivery and its total, and the driver collects them from the
  warehouse on the way.
- Products added on tracking are paid, and may move the arrival time, by the same rules as items
  added to a placed order (FND-100, answering U158 and U160), which are in
  [I03-E13-006 — Add a restaurant to a placed order](../I03-E13-combined-deliveries-and-add-ons/I03-E13-006-add-a-restaurant-to-a-placed-order.md).
- Loading and error states are shown, and empty states where a list can be empty; when a call
  fails, as the fake's "fail the next call" switch makes it, the customer is told and can try again
  (FND-54).
- The screens work at the phone and tablet sizes, meet WCAG 2.2 AA, give every control an
  accessible name (REQ-PLAT-13), and take their words from the text catalogue.

## Dependencies

- [I03-E30-003 — Ubigo product suggestions in the cart and checkout](I03-E30-003-ubigo-product-suggestions-in-the-cart-and-checkout.md)
- [I03-E07-002 — Order status from waiting to delivered](../I03-E07-order-tracking/I03-E07-002-order-status-from-waiting-to-delivered.md)
- [I03-E13-006 — Add a restaurant to a placed order](../I03-E13-combined-deliveries-and-add-ons/I03-E13-006-add-a-restaurant-to-a-placed-order.md)
- [I02-E08-004 — Ubigo warehouses and products](../../I02-foundations/I02-E08-fakes-for-the-extended-features/I02-E08-004-ubigo-warehouses-and-products.md)
- [I02-E08-014 — Adding to a placed delivery, with re-timing](../../I02-foundations/I02-E08-fakes-for-the-extended-features/I02-E08-014-adding-to-a-placed-delivery-with-re-timing.md)

## Sources and evidence

- [Project foundation: FND-97](../../../design/decisions/project-foundation.md#fnd-97--ubigos-own-products-from-its-warehouse)
- [Project foundation: FND-60](../../../design/decisions/project-foundation.md#fnd-60--adding-a-restaurant-to-a-placed-order)
- [Project foundation: FND-54](../../../design/decisions/project-foundation.md#fnd-54--the-finished-app-has-more-features-all-production-ready)
- [Project foundation: FND-100](../../../design/decisions/project-foundation.md#fnd-100--rules-the-extended-features-need)
- [Requirements: Platforms and layout](../../../design/requirements.md#platforms-and-layout)
- [Requirements: Ubigo products](../../../design/requirements.md#ubigo-products)

## Status history

- 2026-12-04 — Created as Proposed.
- 2026-12-04 — Questions answered by FND-100 (U158, U160); criteria updated, pointing to the rules
  in I03-E13-006, which is added as a dependency.
