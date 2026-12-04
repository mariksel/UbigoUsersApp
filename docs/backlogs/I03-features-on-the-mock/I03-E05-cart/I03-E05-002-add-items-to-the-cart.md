# I03-E05-002 — Add items to the cart

| Field | Value |
| --- | --- |
| ID | `I03-E05-002` |
| Parent | [I03-E05 — Cart](I03-E05-cart-backlog.md) |
| Status | Proposed |
| Priority | High |
| Evidence | Approved; Planned |
| Created | 2026-12-03 |
| Last updated | 2026-12-04 |
| Completed | Not completed |

## Scope

Add items to the cart, kept on the device without sign-in. The cart may hold items from several
restaurants and is checked out once as one delivery, which one driver collects (FND-55, FND-56);
this replaces the one-restaurant cart. It combines at most three restaurants, each within 2 km in a
straight line of the first restaurant in the cart (FND-57). A shop counts as a restaurant here
(FND-86), and Ubigo's own products do not count toward the three or the 2 km (FND-97). Grouping the
cart by restaurant and the combined delivery after the cart are built in I03-E13.

## Acceptance criteria

- Added items appear in the cart with their options and add-ons.
- The cart survives a restart, also without sign-in.
- A cart button shows the item count and subtotal while the cart has items.
- Ubigo products in the cart do not count toward the three restaurants or the 2 km (FND-97).
- The rules for a cart from several restaurants, its limits and a refused item are in
  [I03-E13-002 — Cart with items from up to three restaurants](../I03-E13-combined-deliveries-and-add-ons/I03-E13-002-cart-with-items-from-up-to-three-restaurants.md).
- Loading and error states are shown, and empty states where a list can be empty; when a call
  fails, as the fake's "fail the next call" switch makes it, the customer is told and can try again
  (FND-54).
- The screens work at the phone and tablet sizes, meet WCAG 2.2 AA, give every control an
  accessible name (REQ-PLAT-13), and take their words from the text catalogue.

## Dependencies

- [I03-E05-001 — Design the cart screens](I03-E05-001-design-the-cart-screens.md)
- [I03-E04-003 — Item details with options and add-ons](../I03-E04-restaurant-and-menu/I03-E04-003-item-details-with-options-and-add-ons.md)
- [I02-E04-001 — Fake storage engine](../../I02-foundations/I02-E04-fake-backend/I02-E04-001-fake-storage-engine.md)
- [I02-E08-012 — Combined deliveries: parts, answers and cancelling](../../I02-foundations/I02-E08-fakes-for-the-extended-features/I02-E08-012-combined-deliveries-parts-answers-and-cancelling.md)

## Sources and evidence

- [Project foundation: FND-7](../../../design/decisions/project-foundation.md#fnd-7--first-release-scope)
- [Project foundation: FND-14](../../../design/decisions/project-foundation.md#fnd-14--when-sign-in-is-required)
- [Project foundation: FND-54](../../../design/decisions/project-foundation.md#fnd-54--the-finished-app-has-more-features-all-production-ready)
- [Project foundation: FND-55](../../../design/decisions/project-foundation.md#fnd-55--building-a-delivery-from-several-restaurants)
- [Project foundation: FND-56](../../../design/decisions/project-foundation.md#fnd-56--one-driver-collects-every-part-of-a-delivery)
- [Project foundation: FND-57](../../../design/decisions/project-foundation.md#fnd-57--at-most-three-restaurants-close-together)
- [Project foundation: FND-86](../../../design/decisions/project-foundation.md#fnd-86--a-marketplace-of-any-kind-of-shop)
- [Project foundation: FND-97](../../../design/decisions/project-foundation.md#fnd-97--ubigos-own-products-from-its-warehouse)
- [Requirements: Cart](../../../design/requirements.md#cart)
- [Requirements: Platforms and layout](../../../design/requirements.md#platforms-and-layout)

## Status history

- 2026-12-03 — Created as Proposed.
- 2026-12-04 — Scope updated for FND-54, FND-55, FND-56, FND-57, FND-86 and FND-97 (FND-98); title
  changed from "Add items to a one-restaurant cart".
- 2026-12-04 — Criteria shared with I03-E13-002 moved there, so each rule lives in one item; its
  open question went with them.
