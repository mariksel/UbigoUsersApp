# I03-E05-004 — End-to-end test for cart

| Field | Value |
| --- | --- |
| ID | `I03-E05-004` |
| Parent | [I03-E05 — Cart](I03-E05-cart-backlog.md) |
| Status | Proposed |
| Priority | High |
| Evidence | Approved; Planned |
| Created | 2026-12-03 |
| Last updated | 2026-12-04 |
| Completed | Not completed |

## Scope

A Playwright test that walks through the cart requirements against the fakes, starting from reset
demo data, in Chromium at the phone, tablet and desktop sizes (FND-32, FND-94).

## Acceptance criteria

- Each requirement in the cart section is covered by a step of the test.
- Each acceptance criterion of the epic's use-case items is covered by a step of the test,
  including the refusals, error states and empty states (FND-54).
- The test covers a cart from three restaurants, the refusal of a fourth and of one more than 2 km
  away, and the surcharges (FND-55, FND-57, FND-58).
- The test passes at the phone, tablet and desktop sizes and runs in `npm run check`.

## Dependencies

- [I03-E05-002 — Add items to the cart](I03-E05-002-add-items-to-the-cart.md)
- [I03-E05-003 — Change quantities and add a note](I03-E05-003-change-quantities-and-add-a-note.md)

## Sources and evidence

- [Project foundation: FND-32](../../../design/decisions/project-foundation.md#fnd-32--supported-browsers-and-devices-for-now)
- [Project foundation: FND-54](../../../design/decisions/project-foundation.md#fnd-54--the-finished-app-has-more-features-all-production-ready)
- [Project foundation: FND-55](../../../design/decisions/project-foundation.md#fnd-55--building-a-delivery-from-several-restaurants)
- [Project foundation: FND-57](../../../design/decisions/project-foundation.md#fnd-57--at-most-three-restaurants-close-together)
- [Project foundation: FND-58](../../../design/decisions/project-foundation.md#fnd-58--delivery-fee-for-a-delivery-from-several-restaurants)
- [Project foundation: FND-94](../../../design/decisions/project-foundation.md#fnd-94--the-software-must-be-developable-in-the-devbox-environment)
- [Requirements: Cart](../../../design/requirements.md#cart)

## Status history

- 2026-12-03 — Created as Proposed.
- 2026-12-04 — Scope updated for FND-54, FND-55, FND-57, FND-58 and FND-94 (FND-98).
