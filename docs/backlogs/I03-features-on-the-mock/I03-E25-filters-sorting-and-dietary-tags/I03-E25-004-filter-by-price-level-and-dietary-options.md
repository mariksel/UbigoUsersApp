# I03-E25-004 — Filter by price level and dietary options

| Field | Value |
| --- | --- |
| ID | `I03-E25-004` |
| Parent | [I03-E25 — Filters, sorting and dietary tags](I03-E25-filters-sorting-and-dietary-tags-backlog.md) |
| Status | Proposed |
| Priority | High |
| Evidence | Approved; Planned |
| Created | 2026-12-04 |
| Last updated | 2026-12-04 |
| Completed | Not completed |

## Scope

Restaurant lists can be filtered by price level, restaurants being tagged one to three levels, and
by the dietary options vegetarian, vegan, gluten-free and halal (FND-83). A place matches a dietary
option when at least 3 of its dishes or products carry that tag (FND-100).

## Acceptance criteria

- Every restaurant carries a price level of one to three, and the filter keeps the chosen levels.
- The dietary filter offers vegetarian, vegan, gluten-free and halal.
- A dietary filter shows a place when at least 3 of its dishes or products carry that tag, and on
  the place's page those items are highlighted (FND-100, answering U184).
- Loading and error states are shown, and empty states where a list can be empty; when a call
  fails, as the fake's "fail the next call" switch makes it, the customer is told and can try again
  (FND-54).
- The screens work at the phone and tablet sizes, meet WCAG 2.2 AA, give every control an
  accessible name (REQ-PLAT-13), and take their words from the text catalogue.

## Dependencies

- [I03-E25-003 — Quick filters](I03-E25-003-quick-filters.md)
- [I03-E25-005 — Dietary tags on dishes](I03-E25-005-dietary-tags-on-dishes.md)
- [I02-E08-003 — Discovery sorting and filters](../../I02-foundations/I02-E08-fakes-for-the-extended-features/I02-E08-003-discovery-sorting-and-filters.md)

## Sources and evidence

- [Project foundation: FND-83](../../../design/decisions/project-foundation.md#fnd-83--filters-and-sorting)
- [Project foundation: FND-84](../../../design/decisions/project-foundation.md#fnd-84--dietary-tags-on-dishes)
- [Project foundation: FND-54](../../../design/decisions/project-foundation.md#fnd-54--the-finished-app-has-more-features-all-production-ready)
- [Project foundation: FND-100](../../../design/decisions/project-foundation.md#fnd-100--rules-the-extended-features-need)
- [Requirements: Platforms and layout](../../../design/requirements.md#platforms-and-layout)
- [Requirements: Filters, sorting and dietary tags](../../../design/requirements.md#filters-sorting-and-dietary-tags)

## Status history

- 2026-12-04 — Created as Proposed.
- 2026-12-04 — Question answered by FND-100 (U184); criteria updated.
