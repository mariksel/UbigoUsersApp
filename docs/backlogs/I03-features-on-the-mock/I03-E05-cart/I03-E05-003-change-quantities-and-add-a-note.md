# I03-E05-003 — Change quantities and add a note

| Field | Value |
| --- | --- |
| ID | `I03-E05-003` |
| Parent | [I03-E05 — Cart](I03-E05-cart-backlog.md) |
| Status | Proposed |
| Priority | High |
| Evidence | Approved; Planned |
| Created | 2026-12-03 |
| Last updated | 2026-12-04 |
| Completed | Not completed |

## Scope

Change quantities, remove items, add a note for the restaurant, and see the items subtotal, the
delivery fee to the current address and the total in ALL (FND-39).

With several restaurants, the delivery fee is the first restaurant's normal fee to the address plus
a fixed surcharge of 100 ALL for each extra restaurant (FND-58).

## Acceptance criteria

- Quantities change and items are removed, and the subtotal and total follow.
- The cart shows the items subtotal, the delivery fee to the current address and the total
  (REQ-CART-5).
- The note is kept with the cart.
- With items from two restaurants the delivery fee is the first restaurant's normal fee plus 100
  ALL, and with three plus 200 ALL (FND-58).
- Removing every item of an extra restaurant takes its 100 ALL surcharge off (FND-58).
- Loading and error states are shown, and empty states where a list can be empty; when a call
  fails, as the fake's "fail the next call" switch makes it, the customer is told and can try again
  (FND-54).
- The screens work at the phone and tablet sizes, meet WCAG 2.2 AA, give every control an
  accessible name (REQ-PLAT-13), and take their words from the text catalogue.

## Dependencies

- [I03-E05-002 — Add items to the cart](I03-E05-002-add-items-to-the-cart.md)
- [I03-E02-004 — Choose the current delivery address](../I03-E02-delivery-address/I03-E02-004-choose-the-current-delivery-address.md)
- [I02-E08-005 — Pricing engine](../../I02-foundations/I02-E08-fakes-for-the-extended-features/I02-E08-005-pricing-engine.md)

## Sources and evidence

- [Project foundation: FND-7](../../../design/decisions/project-foundation.md#fnd-7--first-release-scope)
- [Project foundation: FND-11](../../../design/decisions/project-foundation.md#fnd-11--launch-market)
- [Project foundation: FND-39](../../../design/decisions/project-foundation.md#fnd-39--cart-totals)
- [Project foundation: FND-54](../../../design/decisions/project-foundation.md#fnd-54--the-finished-app-has-more-features-all-production-ready)
- [Project foundation: FND-58](../../../design/decisions/project-foundation.md#fnd-58--delivery-fee-for-a-delivery-from-several-restaurants)
- [Requirements: Cart](../../../design/requirements.md#cart)
- [Requirements: Platforms and layout](../../../design/requirements.md#platforms-and-layout)

## Status history

- 2026-12-03 — Created as Proposed.
- 2026-12-04 — Scope updated for FND-54 and FND-58 (FND-98).
