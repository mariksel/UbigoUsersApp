# I03-E03-005 — End-to-end test for discover restaurants

| Field | Value |
| --- | --- |
| ID | `I03-E03-005` |
| Parent | [I03-E03 — Discover restaurants](I03-E03-discover-restaurants-backlog.md) |
| Status | Proposed |
| Priority | High |
| Evidence | Approved; Planned |
| Created | 2026-12-03 |
| Last updated | 2026-12-04 |
| Completed | Not completed |

## Scope

A Playwright test that walks through the discover restaurants requirements against the fakes,
starting from reset demo data, in Chromium at the phone, tablet and desktop sizes (FND-32, FND-94).

## Acceptance criteria

- Each requirement in the discover restaurants section is covered by a step of the test.
- Each acceptance criterion of the epic's use-case items is covered by a step of the test,
  including the refusals, error states and empty states (FND-54).
- The test covers shops in the list and in search (FND-86).
- The test passes at the phone, tablet and desktop sizes and runs in `npm run check`.

## Dependencies

- [I03-E03-002 — Restaurants that deliver to the address](I03-E03-002-restaurants-that-deliver-to-the-address.md)
- [I03-E03-003 — Search restaurants and dishes](I03-E03-003-search-restaurants-and-dishes.md)
- [I03-E03-004 — Browse by category](I03-E03-004-browse-by-category.md)

## Sources and evidence

- [Project foundation: FND-32](../../../design/decisions/project-foundation.md#fnd-32--supported-browsers-and-devices-for-now)
- [Project foundation: FND-54](../../../design/decisions/project-foundation.md#fnd-54--the-finished-app-has-more-features-all-production-ready)
- [Project foundation: FND-86](../../../design/decisions/project-foundation.md#fnd-86--a-marketplace-of-any-kind-of-shop)
- [Project foundation: FND-94](../../../design/decisions/project-foundation.md#fnd-94--the-software-must-be-developable-in-the-devbox-environment)
- [Requirements: Discover restaurants](../../../design/requirements.md#discover-restaurants)

## Status history

- 2026-12-03 — Created as Proposed.
- 2026-12-04 — Scope updated for FND-54, FND-86 and FND-94 (FND-98).
