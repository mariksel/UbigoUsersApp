# I03-E08-003 — Reorder

| Field | Value |
| --- | --- |
| ID | `I03-E08-003` |
| Parent | [I03-E08 — After delivery](I03-E08-after-delivery-backlog.md) |
| Status | Proposed |
| Priority | High |
| Evidence | Approved; Planned; Undecided |
| Created | 2026-12-03 |
| Last updated | 2026-12-04 |
| Completed | Not completed |

## Scope

Put a past order's items into the cart, leaving out items no longer available, and asking before
replacing a cart that has items.

Reordering a delivery from several restaurants puts the available items of each of its restaurants
into the cart, which may hold several restaurants (FND-55).

## Acceptance criteria

- Available items go into the cart with their options and add-ons.
- Unavailable items are left out with a message.
- A cart with items is replaced only after the customer confirms.
- Reordering a delivery from several restaurants puts the available items of each of its
  restaurants into the cart (FND-55).
- **Undecided**, for the user before this item is Ready: whether reordering a delivery from several
  restaurants brings back the items of a part that was declined or cancelled.
- Loading and error states are shown, and empty states where a list can be empty; when a call
  fails, as the fake's "fail the next call" switch makes it, the customer is told and can try again
  (FND-54).
- The screens work at the phone and tablet sizes, meet WCAG 2.2 AA, give every control an
  accessible name (REQ-PLAT-13), and take their words from the text catalogue.

## Dependencies

- [I03-E08-002 — Order history and receipt](I03-E08-002-order-history-and-receipt.md)
- [I03-E05-002 — Add items to the cart](../I03-E05-cart/I03-E05-002-add-items-to-the-cart.md)
- [I02-E08-012 — Combined deliveries: parts, answers and cancelling](../../I02-foundations/I02-E08-fakes-for-the-extended-features/I02-E08-012-combined-deliveries-parts-answers-and-cancelling.md)

## Sources and evidence

- [Project foundation: FND-7](../../../design/decisions/project-foundation.md#fnd-7--first-release-scope)
- [Project foundation: FND-54](../../../design/decisions/project-foundation.md#fnd-54--the-finished-app-has-more-features-all-production-ready)
- [Project foundation: FND-55](../../../design/decisions/project-foundation.md#fnd-55--building-a-delivery-from-several-restaurants)
- [Requirements: After delivery](../../../design/requirements.md#after-delivery)
- [Requirements: Cart](../../../design/requirements.md#cart)
- [Requirements: Platforms and layout](../../../design/requirements.md#platforms-and-layout)

## Status history

- 2026-12-03 — Created as Proposed.
- 2026-12-04 — Scope updated for FND-54 and FND-55 (FND-98).
