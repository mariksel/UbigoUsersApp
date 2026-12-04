# I03-E25-006 — End-to-end test for filters, sorting and dietary tags

| Field | Value |
| --- | --- |
| ID | `I03-E25-006` |
| Parent | [I03-E25 — Filters, sorting and dietary tags](I03-E25-filters-sorting-and-dietary-tags-backlog.md) |
| Status | Proposed |
| Priority | High |
| Evidence | Approved; Planned |
| Created | 2026-12-04 |
| Last updated | 2026-12-04 |
| Completed | Not completed |

## Scope

A Playwright test that walks through the filter, sorting and dietary tag use cases against the
fakes, starting from reset demo data, in Chromium at the phone, tablet and desktop sizes (FND-32),
with Playwright 1.56.1 and no network (FND-94).

## Acceptance criteria

- Each acceptance criterion of this epic's use-case items is covered by a step of the test,
  including its error and empty states (FND-54).
- The test finds controls by their accessible role and name (REQ-PLAT-13).
- The test passes at the phone, tablet and desktop sizes, offline, and runs in `npm run check`
  (FND-94).

## Dependencies

- [I03-E25-002 — Sort restaurant lists](I03-E25-002-sort-restaurant-lists.md)
- [I03-E25-003 — Quick filters](I03-E25-003-quick-filters.md)
- [I03-E25-004 — Filter by price level and dietary options](I03-E25-004-filter-by-price-level-and-dietary-options.md)
- [I03-E25-005 — Dietary tags on dishes](I03-E25-005-dietary-tags-on-dishes.md)

## Sources and evidence

- [Project foundation: FND-32](../../../design/decisions/project-foundation.md#fnd-32--supported-browsers-and-devices-for-now)
- [Project foundation: FND-94](../../../design/decisions/project-foundation.md#fnd-94--the-software-must-be-developable-in-the-devbox-environment)
- [Project foundation: FND-54](../../../design/decisions/project-foundation.md#fnd-54--the-finished-app-has-more-features-all-production-ready)
- [Project foundation: FND-83](../../../design/decisions/project-foundation.md#fnd-83--filters-and-sorting)
- [Project foundation: FND-84](../../../design/decisions/project-foundation.md#fnd-84--dietary-tags-on-dishes)
- [Requirements: Filters, sorting and dietary tags](../../../design/requirements.md#filters-sorting-and-dietary-tags)

## Status history

- 2026-12-04 — Created as Proposed.
