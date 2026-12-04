# I03-E13-002 — Cart with items from up to three restaurants

| Field | Value |
| --- | --- |
| ID | `I03-E13-002` |
| Parent | [I03-E13 — Combined deliveries and add-ons](I03-E13-combined-deliveries-and-add-ons-backlog.md) |
| Status | Proposed |
| Priority | High |
| Evidence | Approved; Planned |
| Created | 2026-12-04 |
| Last updated | 2026-12-04 |
| Completed | Not completed |

## Scope

The cart holds items from several restaurants and is checked out once as one delivery, replacing
the one-restaurant cart rule (FND-55). It holds at most three restaurants, each within 2 km,
measured in a straight line from the first restaurant in the cart (FND-57).

Not decided, so this item needs the user's decision before it is Ready: whether a refused item
offers to start a new cart, as the one-restaurant cart did.

## Acceptance criteria

- Items from a second and a third restaurant join the same cart, grouped by restaurant, and the
  cart is checked out once as one delivery.
- An item from a fourth restaurant is not added, and the customer is told why.
- An item from a restaurant more than 2 km in a straight line from the first restaurant in the cart
  is not added, and the customer is told why.
- When every item of the first restaurant is removed, the next restaurant becomes the first, and
  any restaurant then more than 2 km from it is flagged for the customer to remove (FND-57,
  answering U56).
- The cart, with all its restaurants, survives a restart, also without sign-in (FND-14).
- Loading and error states are shown, and empty states where a list can be empty; when a call
  fails, as the fake's "fail the next call" switch makes it, the customer is told and can try
  again.
- The screens work at the phone and tablet sizes, meet WCAG 2.2 AA, give every control an
  accessible name (REQ-PLAT-13), and take their words from the text catalogue.

## Dependencies

- [I03-E13-001 — Design the combined delivery screens](I03-E13-001-design-the-combined-delivery-screens.md)
- [I03-E05-002 — Add items to the cart](../I03-E05-cart/I03-E05-002-add-items-to-the-cart.md)
- [I02-E08-012 — Combined deliveries: parts, answers and cancelling](../../I02-foundations/I02-E08-fakes-for-the-extended-features/I02-E08-012-combined-deliveries-parts-answers-and-cancelling.md)

## Sources and evidence

- [Project foundation: FND-55](../../../design/decisions/project-foundation.md#fnd-55--building-a-delivery-from-several-restaurants)
- [Project foundation: FND-57](../../../design/decisions/project-foundation.md#fnd-57--at-most-three-restaurants-close-together)
- [Project foundation: FND-14](../../../design/decisions/project-foundation.md#fnd-14--when-sign-in-is-required)
- [Project foundation: FND-86](../../../design/decisions/project-foundation.md#fnd-86--a-marketplace-of-any-kind-of-shop)
- [Project foundation: FND-54](../../../design/decisions/project-foundation.md#fnd-54--the-finished-app-has-more-features-all-production-ready)
- [Requirements: Platforms and layout](../../../design/requirements.md#platforms-and-layout)
- [Cart module](../../../design/modules/cart.md)

## Status history

- 2026-12-04 — Created as Proposed.
- 2026-12-04 — Question answered by FND-57 (U56); criteria updated. The cart criteria shared with
  I03-E05-002 now live here only.
