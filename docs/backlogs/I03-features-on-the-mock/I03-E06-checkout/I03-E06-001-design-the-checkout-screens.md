# I03-E06-001 — Design the checkout screens

| Field | Value |
| --- | --- |
| ID | `I03-E06-001` |
| Parent | [I03-E06 — Checkout](I03-E06-checkout-backlog.md) |
| Status | Proposed |
| Priority | High |
| Evidence | Approved; Planned |
| Created | 2026-12-03 |
| Last updated | 2026-12-04 |
| Completed | Not completed |

## Scope

Design the checkout screens on phone and tablet from the design system, building on the key
mockups (cart and checkout). Screens not covered by the key mockups are designed inside the epic
(FND-23).

Checkout now holds delivery or pickup (FND-74), as soon as possible or a time slot (FND-73), card
or cash (FND-79), "Use credits" (FND-67), the tip (FND-80), the service fee (FND-81), the promo
code (FND-65), "leave at the door" (FND-89), the 18+ confirmation (FND-87) and suggested Ubigo
products (FND-97), for a delivery from one or several restaurants (FND-55), and refuses a sixth
order in progress (FND-64). The epics that build each feature design its own details; this item
designs the checkout they share.

## Acceptance criteria

- Every screen and state the checkout requirements need, including loading, empty and error states,
  has a phone and a tablet mockup (FND-54).
- The mockups use only the design system's tokens and components and meet WCAG 2.2 AA
  (REQ-PLAT-13).
- The mockups show every choice of the scope on one checkout, the price breakdown with all its
  lines, and the refusal of a sixth order in progress (FND-64).
- The user has approved the mockups, and the approval is recorded here.

## Dependencies

- [I02-E09-001 — Second I02 stage gate](../../I02-foundations/I02-E09-second-stage-gate/I02-E09-001-second-i02-stage-gate.md)
- [I02-E05-001 — I02 stage gate](../../I02-foundations/I02-E05-stage-gate/I02-E05-001-i02-stage-gate.md)
- [I01-E03-002 — Key screen mockups on phone and tablet](../../I01-design-and-requirements/I01-E03-visual-design/I01-E03-002-key-screen-mockups-on-phone-and-tablet.md)

## Sources and evidence

- [Project foundation: FND-23](../../../design/decisions/project-foundation.md#fnd-23--visual-design-in-the-design-initiative)
- [Project foundation: FND-8](../../../design/decisions/project-foundation.md#fnd-8--payment)
- [Project foundation: FND-54](../../../design/decisions/project-foundation.md#fnd-54--the-finished-app-has-more-features-all-production-ready)
- [Project foundation: FND-55](../../../design/decisions/project-foundation.md#fnd-55--building-a-delivery-from-several-restaurants)
- [Project foundation: FND-64](../../../design/decisions/project-foundation.md#fnd-64--up-to-five-orders-in-progress-at-once)
- [Project foundation: FND-65](../../../design/decisions/project-foundation.md#fnd-65--kinds-of-promotions-and-earned-credits)
- [Project foundation: FND-67](../../../design/decisions/project-foundation.md#fnd-67--spending-credits-at-checkout)
- [Project foundation: FND-73](../../../design/decisions/project-foundation.md#fnd-73--scheduled-orders-same-day)
- [Project foundation: FND-74](../../../design/decisions/project-foundation.md#fnd-74--pickup)
- [Project foundation: FND-79](../../../design/decisions/project-foundation.md#fnd-79--orders-can-be-paid-by-card-or-cash)
- [Project foundation: FND-80](../../../design/decisions/project-foundation.md#fnd-80--tipping-the-driver)
- [Project foundation: FND-81](../../../design/decisions/project-foundation.md#fnd-81--a-service-fee-and-no-other-extra-fees)
- [Project foundation: FND-87](../../../design/decisions/project-foundation.md#fnd-87--age-restricted-products)
- [Project foundation: FND-89](../../../design/decisions/project-foundation.md#fnd-89--delivery-instructions-and-leave-at-the-door)
- [Project foundation: FND-97](../../../design/decisions/project-foundation.md#fnd-97--ubigos-own-products-from-its-warehouse)
- [Requirements: Checkout](../../../design/requirements.md#checkout)
- [UI shell and layout](../../../design/ui/README.md)
- [Requirements: Platforms and layout](../../../design/requirements.md#platforms-and-layout)

## Status history

- 2026-12-03 — Created as Proposed.
- 2026-12-04 — Scope updated for FND-54, FND-55, FND-64, FND-65, FND-67, FND-73, FND-74, FND-79,
  FND-80, FND-81, FND-87, FND-89 and FND-97 (FND-98).
