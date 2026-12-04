# I03-E07-001 — Design the order tracking screens

| Field | Value |
| --- | --- |
| ID | `I03-E07-001` |
| Parent | [I03-E07 — Order tracking](I03-E07-order-tracking-backlog.md) |
| Status | Proposed |
| Priority | High |
| Evidence | Approved; Planned |
| Created | 2026-12-03 |
| Last updated | 2026-12-04 |
| Completed | Not completed |

## Scope

Design the order tracking screens on phone and tablet from the design system, building on the key
mockups (tracking). Screens not covered by the key mockups are designed inside the epic (FND-23).

The screens now also cover a delivery from several restaurants with each part's status (FND-62),
several orders in progress at once (FND-64), a scheduled order (FND-73), a pickup order (FND-74),
adding a restaurant to the placed order (FND-60), "Add to your delivery" for Ubigo products
(FND-97), the driver chat (FND-90) and the sold-out prompt (FND-77). The epics that build each
feature design its own details.

## Acceptance criteria

- Every screen and state the order tracking requirements need, including loading, empty and error
  states, has a phone and a tablet mockup (FND-54).
- The mockups use only the design system's tokens and components and meet WCAG 2.2 AA
  (REQ-PLAT-13).
- The mockups show a delivery from several restaurants with each part's status and the driver's
  route, and several orders in progress at once (FND-62, FND-64).
- The user has approved the mockups, and the approval is recorded here.

## Dependencies

- [I02-E09-001 — Second I02 stage gate](../../I02-foundations/I02-E09-second-stage-gate/I02-E09-001-second-i02-stage-gate.md)
- [I02-E05-001 — I02 stage gate](../../I02-foundations/I02-E05-stage-gate/I02-E05-001-i02-stage-gate.md)
- [I01-E03-002 — Key screen mockups on phone and tablet](../../I01-design-and-requirements/I01-E03-visual-design/I01-E03-002-key-screen-mockups-on-phone-and-tablet.md)

## Sources and evidence

- [Project foundation: FND-23](../../../design/decisions/project-foundation.md#fnd-23--visual-design-in-the-design-initiative)
- [Project foundation: FND-15](../../../design/decisions/project-foundation.md#fnd-15--restaurant-accepts-or-declines)
- [Project foundation: FND-16](../../../design/decisions/project-foundation.md#fnd-16--customer-cancellation)
- [Project foundation: FND-54](../../../design/decisions/project-foundation.md#fnd-54--the-finished-app-has-more-features-all-production-ready)
- [Project foundation: FND-60](../../../design/decisions/project-foundation.md#fnd-60--adding-a-restaurant-to-a-placed-order)
- [Project foundation: FND-62](../../../design/decisions/project-foundation.md#fnd-62--tracking-a-combined-delivery)
- [Project foundation: FND-64](../../../design/decisions/project-foundation.md#fnd-64--up-to-five-orders-in-progress-at-once)
- [Project foundation: FND-73](../../../design/decisions/project-foundation.md#fnd-73--scheduled-orders-same-day)
- [Project foundation: FND-74](../../../design/decisions/project-foundation.md#fnd-74--pickup)
- [Project foundation: FND-77](../../../design/decisions/project-foundation.md#fnd-77--sold-out-items-after-ordering)
- [Project foundation: FND-90](../../../design/decisions/project-foundation.md#fnd-90--chatting-with-the-driver)
- [Project foundation: FND-97](../../../design/decisions/project-foundation.md#fnd-97--ubigos-own-products-from-its-warehouse)
- [Requirements: Order tracking](../../../design/requirements.md#order-tracking)
- [UI shell and layout](../../../design/ui/README.md)
- [Requirements: Platforms and layout](../../../design/requirements.md#platforms-and-layout)

## Status history

- 2026-12-03 — Created as Proposed.
- 2026-12-04 — Scope updated for FND-54, FND-60, FND-62, FND-64, FND-73, FND-74, FND-77, FND-90 and
  FND-97 (FND-98).
