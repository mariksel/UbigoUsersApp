# I03-E04-004 — End-to-end test for restaurant and menu

| Field | Value |
| --- | --- |
| ID | `I03-E04-004` |
| Parent | [I03-E04 — Restaurant and menu](I03-E04-restaurant-and-menu-backlog.md) |
| Status | Proposed |
| Priority | High |
| Evidence | Approved; Planned |
| Created | 2026-12-03 |
| Last updated | 2026-12-04 |
| Completed | Not completed |

## Scope

A Playwright test that walks through the restaurant and menu requirements against the fakes,
starting from reset demo data, in Chromium at the phone, tablet and desktop sizes (FND-32, FND-94).

## Acceptance criteria

- Each requirement in the restaurant and menu section is covered by a step of the test.
- Each acceptance criterion of the epic's use-case items is covered by a step of the test,
  including the refusals, error states and empty states (FND-54).
- The test covers dietary tags and the 18+ mark (FND-84, FND-87).
- The test passes at the phone, tablet and desktop sizes and runs in `npm run check`.

## Dependencies

- [I03-E04-002 — Restaurant page and menu by category](I03-E04-002-restaurant-page-and-menu-by-category.md)
- [I03-E04-003 — Item details with options and add-ons](I03-E04-003-item-details-with-options-and-add-ons.md)

## Sources and evidence

- [Project foundation: FND-32](../../../design/decisions/project-foundation.md#fnd-32--supported-browsers-and-devices-for-now)
- [Project foundation: FND-54](../../../design/decisions/project-foundation.md#fnd-54--the-finished-app-has-more-features-all-production-ready)
- [Project foundation: FND-84](../../../design/decisions/project-foundation.md#fnd-84--dietary-tags-on-dishes)
- [Project foundation: FND-87](../../../design/decisions/project-foundation.md#fnd-87--age-restricted-products)
- [Project foundation: FND-94](../../../design/decisions/project-foundation.md#fnd-94--the-software-must-be-developable-in-the-devbox-environment)
- [Requirements: Restaurant and menu](../../../design/requirements.md#restaurant-and-menu)

## Status history

- 2026-12-03 — Created as Proposed.
- 2026-12-04 — Scope updated for FND-54, FND-84, FND-87 and FND-94 (FND-98).
