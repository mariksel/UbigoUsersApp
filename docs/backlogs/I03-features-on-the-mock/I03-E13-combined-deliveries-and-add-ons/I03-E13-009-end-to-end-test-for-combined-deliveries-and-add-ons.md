# I03-E13-009 — End-to-end test for combined deliveries and add-ons

| Field | Value |
| --- | --- |
| ID | `I03-E13-009` |
| Parent | [I03-E13 — Combined deliveries and add-ons](I03-E13-combined-deliveries-and-add-ons-backlog.md) |
| Status | Proposed |
| Priority | High |
| Evidence | Approved; Planned |
| Created | 2026-12-04 |
| Last updated | 2026-12-04 |
| Completed | Not completed |

## Scope

A Playwright test that walks through the combined deliveries and add-ons items against the fakes,
starting from reset demo data, in Chromium at the phone, tablet and desktop sizes (FND-32, FND-94).

## Acceptance criteria

- Each acceptance criterion of the epic's use-case items is covered by a step of the test,
  including the refusals, error states and empty states.
- The test passes at the phone, tablet and desktop sizes and runs in `npm run check`.

## Dependencies

- [I03-E13-002 — Cart with items from up to three restaurants](I03-E13-002-cart-with-items-from-up-to-three-restaurants.md)
- [I03-E13-003 — Delivery fee and checkout for a combined delivery](I03-E13-003-delivery-fee-and-checkout-for-a-combined-delivery.md)
- [I03-E13-004 — One restaurant declines while the others accept](I03-E13-004-one-restaurant-declines-while-the-others-accept.md)
- [I03-E13-005 — Cancel one part of a combined delivery](I03-E13-005-cancel-one-part-of-a-combined-delivery.md)
- [I03-E13-006 — Add a restaurant to a placed order](I03-E13-006-add-a-restaurant-to-a-placed-order.md)
- [I03-E13-007 — Track a combined delivery](I03-E13-007-track-a-combined-delivery.md)
- [I03-E13-008 — Rate a combined delivery](I03-E13-008-rate-a-combined-delivery.md)

## Sources and evidence

- [Project foundation: FND-32](../../../design/decisions/project-foundation.md#fnd-32--supported-browsers-and-devices-for-now)
- [Project foundation: FND-94](../../../design/decisions/project-foundation.md#fnd-94--the-software-must-be-developable-in-the-devbox-environment)
- [Project foundation: FND-54](../../../design/decisions/project-foundation.md#fnd-54--the-finished-app-has-more-features-all-production-ready)

## Status history

- 2026-12-04 — Created as Proposed.
