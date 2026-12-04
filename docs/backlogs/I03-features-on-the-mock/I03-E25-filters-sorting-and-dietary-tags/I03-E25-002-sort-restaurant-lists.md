# I03-E25-002 — Sort restaurant lists

| Field | Value |
| --- | --- |
| ID | `I03-E25-002` |
| Parent | [I03-E25 — Filters, sorting and dietary tags](I03-E25-filters-sorting-and-dietary-tags-backlog.md) |
| Status | Proposed |
| Priority | High |
| Evidence | Approved; Planned |
| Created | 2026-12-04 |
| Last updated | 2026-12-04 |
| Completed | Not completed |

## Scope

Restaurant lists can be sorted by recommended, delivery time, rating, delivery fee or distance
(FND-83). A list starts in the Recommended order, which lists open places first and then ranks them
by rating and nearness (FND-100).

## Acceptance criteria

- Each of the five sorts orders the list as its name says, using the values the restaurant cards
  show.
- The chosen sort is visible, and changing it reorders the list.
- A list starts in the Recommended order, the default (FND-100, answering U180).
- Recommended lists open places first, then ranks them by a mix of high rating and nearness;
  places with offers keep their position and show a badge (FND-100, answering U180).
- Within Recommended, open places are ranked by stars minus 0.5 for each kilometre of distance, an
  unrated place counting as 4.0 stars (FND-100, answering U198).
- Loading and error states are shown, and empty states where a list can be empty; when a call
  fails, as the fake's "fail the next call" switch makes it, the customer is told and can try again
  (FND-54).
- The screens work at the phone and tablet sizes, meet WCAG 2.2 AA, give every control an
  accessible name (REQ-PLAT-13), and take their words from the text catalogue.

## Dependencies

- [I03-E25-001 — Design the filter, sorting and dietary tag screens](I03-E25-001-design-the-filter-sorting-and-dietary-tag-screens.md)
- [I03-E03-002 — Restaurants that deliver to the address](../I03-E03-discover-restaurants/I03-E03-002-restaurants-that-deliver-to-the-address.md)
- [I02-E08-003 — Discovery sorting and filters](../../I02-foundations/I02-E08-fakes-for-the-extended-features/I02-E08-003-discovery-sorting-and-filters.md)

## Sources and evidence

- [Project foundation: FND-83](../../../design/decisions/project-foundation.md#fnd-83--filters-and-sorting)
- [Project foundation: FND-54](../../../design/decisions/project-foundation.md#fnd-54--the-finished-app-has-more-features-all-production-ready)
- [Project foundation: FND-100](../../../design/decisions/project-foundation.md#fnd-100--rules-the-extended-features-need)
- [Requirements: Platforms and layout](../../../design/requirements.md#platforms-and-layout)
- [Requirements: Filters, sorting and dietary tags](../../../design/requirements.md#filters-sorting-and-dietary-tags)

## Status history

- 2026-12-04 — Created as Proposed.
- 2026-12-04 — Questions answered by FND-100 (U180, U198); criteria updated.
