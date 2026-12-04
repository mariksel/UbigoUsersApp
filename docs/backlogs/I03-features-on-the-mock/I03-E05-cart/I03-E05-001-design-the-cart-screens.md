# I03-E05-001 — Design the cart screens

| Field | Value |
| --- | --- |
| ID | `I03-E05-001` |
| Parent | [I03-E05 — Cart](I03-E05-cart-backlog.md) |
| Status | Proposed |
| Priority | High |
| Evidence | Approved; Planned; Undecided |
| Created | 2026-12-03 |
| Last updated | 2026-12-04 |
| Completed | Not completed |

## Scope

Design the cart screens on phone and tablet from the design system, building on the key mockups
(cart and checkout). Screens not covered by the key mockups are designed inside the epic (FND-23).

The cart now holds items from up to three restaurants or shops (FND-55, FND-57, FND-86), with the
surcharges of FND-58, and suggests Ubigo's own products (FND-97), which I03-E30 builds.

## Acceptance criteria

- Every screen and state the cart requirements need, including loading, empty and error states, has
  a phone and a tablet mockup (FND-54).
- The cart shows the items subtotal, the delivery fee and the total, as the key mockup does
  (FND-39).
- The mockups use only the design system's tokens and components and meet WCAG 2.2 AA
  (REQ-PLAT-13).
- The mockups show a cart with items from up to three restaurants or shops, the refusal of a fourth
  or of one more than 2 km away (FND-57), the surcharges (FND-58) and the suggested Ubigo products
  (FND-97).
- **Undecided**, for the user before this item is Ready: whether the cart's total holds the service
  fee of FND-81 (REQ-CART-5), and whether the note for the restaurant is one per restaurant in a
  cart from several restaurants; the user settles both with these mockups.
- The user has approved the mockups, and the approval is recorded here.

## Dependencies

- [I02-E09-001 — Second I02 stage gate](../../I02-foundations/I02-E09-second-stage-gate/I02-E09-001-second-i02-stage-gate.md)
- [I02-E05-001 — I02 stage gate](../../I02-foundations/I02-E05-stage-gate/I02-E05-001-i02-stage-gate.md)
- [I01-E03-002 — Key screen mockups on phone and tablet](../../I01-design-and-requirements/I01-E03-visual-design/I01-E03-002-key-screen-mockups-on-phone-and-tablet.md)

## Sources and evidence

- [Project foundation: FND-23](../../../design/decisions/project-foundation.md#fnd-23--visual-design-in-the-design-initiative)
- [Project foundation: FND-7](../../../design/decisions/project-foundation.md#fnd-7--first-release-scope)
- [Project foundation: FND-39](../../../design/decisions/project-foundation.md#fnd-39--cart-totals)
- [Project foundation: FND-54](../../../design/decisions/project-foundation.md#fnd-54--the-finished-app-has-more-features-all-production-ready)
- [Project foundation: FND-55](../../../design/decisions/project-foundation.md#fnd-55--building-a-delivery-from-several-restaurants)
- [Project foundation: FND-57](../../../design/decisions/project-foundation.md#fnd-57--at-most-three-restaurants-close-together)
- [Project foundation: FND-58](../../../design/decisions/project-foundation.md#fnd-58--delivery-fee-for-a-delivery-from-several-restaurants)
- [Project foundation: FND-81](../../../design/decisions/project-foundation.md#fnd-81--a-service-fee-and-no-other-extra-fees)
- [Project foundation: FND-86](../../../design/decisions/project-foundation.md#fnd-86--a-marketplace-of-any-kind-of-shop)
- [Project foundation: FND-97](../../../design/decisions/project-foundation.md#fnd-97--ubigos-own-products-from-its-warehouse)
- [Requirements: Cart](../../../design/requirements.md#cart)
- [UI shell and layout](../../../design/ui/README.md)
- [Requirements: Platforms and layout](../../../design/requirements.md#platforms-and-layout)

## Status history

- 2026-12-03 — Created as Proposed.
- 2026-12-04 — Scope updated for FND-54, FND-55, FND-57, FND-58, FND-81, FND-86 and FND-97
  (FND-98).
