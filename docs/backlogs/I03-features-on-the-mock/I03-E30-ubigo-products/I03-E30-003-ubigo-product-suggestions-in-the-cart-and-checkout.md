# I03-E30-003 — Ubigo product suggestions in the cart and checkout

| Field | Value |
| --- | --- |
| ID | `I03-E30-003` |
| Parent | [I03-E30 — Ubigo products](I03-E30-ubigo-products-backlog.md) |
| Status | Proposed |
| Priority | High |
| Evidence | Approved; Planned |
| Created | 2026-12-04 |
| Last updated | 2026-12-04 |
| Completed | Not completed |

## Scope

The cart and checkout suggest Ubigo products as add-ons. Added to a restaurant or shop order, the
warehouse is a free extra stop: it does not count toward the three stops or the 2 km rule of FND-57
and adds no surcharge; the driver collects from it on the way (FND-97).

## Acceptance criteria

- The cart and checkout show Ubigo product suggestions that can be added in one step.
- Adding Ubigo products to an order with three stops is allowed, and adds no surcharge.
- The price breakdown shows the added products and no extra delivery charge for them.
- Loading and error states are shown, and empty states where a list can be empty; when a call
  fails, as the fake's "fail the next call" switch makes it, the customer is told and can try again
  (FND-54).
- The screens work at the phone and tablet sizes, meet WCAG 2.2 AA, give every control an
  accessible name (REQ-PLAT-13), and take their words from the text catalogue.

## Dependencies

- [I03-E30-002 — Order from the Ubigo store](I03-E30-002-order-from-the-ubigo-store.md)
- [I03-E06-002 — Order summary and price breakdown](../I03-E06-checkout/I03-E06-002-order-summary-and-price-breakdown.md)
- [I03-E13 — Combined deliveries and add-ons](../I03-E13-combined-deliveries-and-add-ons/I03-E13-combined-deliveries-and-add-ons-backlog.md)
- [I02-E08-004 — Ubigo warehouses and products](../../I02-foundations/I02-E08-fakes-for-the-extended-features/I02-E08-004-ubigo-warehouses-and-products.md)

## Sources and evidence

- [Project foundation: FND-97](../../../design/decisions/project-foundation.md#fnd-97--ubigos-own-products-from-its-warehouse)
- [Project foundation: FND-57](../../../design/decisions/project-foundation.md#fnd-57--at-most-three-restaurants-close-together)
- [Project foundation: FND-58](../../../design/decisions/project-foundation.md#fnd-58--delivery-fee-for-a-delivery-from-several-restaurants)
- [Project foundation: FND-54](../../../design/decisions/project-foundation.md#fnd-54--the-finished-app-has-more-features-all-production-ready)
- [Requirements: Platforms and layout](../../../design/requirements.md#platforms-and-layout)
- [Requirements: Ubigo products](../../../design/requirements.md#ubigo-products)

## Status history

- 2026-12-04 — Created as Proposed.
