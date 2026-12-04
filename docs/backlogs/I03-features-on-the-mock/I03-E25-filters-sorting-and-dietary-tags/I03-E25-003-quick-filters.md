# I03-E25-003 — Quick filters

| Field | Value |
| --- | --- |
| ID | `I03-E25-003` |
| Parent | [I03-E25 — Filters, sorting and dietary tags](I03-E25-filters-sorting-and-dietary-tags-backlog.md) |
| Status | Proposed |
| Priority | High |
| Evidence | Approved; Planned |
| Created | 2026-12-04 |
| Last updated | 2026-12-04 |
| Completed | Not completed |

## Scope

Restaurant lists can be filtered with the quick filters open now, free delivery, has offers, rating
4.5 and above, under 30 minutes, and member deals (FND-83). Several filters together show only the
places that match all of them (FND-100).

## Acceptance criteria

- Each quick filter keeps only the restaurants it names: open now, free delivery, has offers,
  rating 4.5 and above, under 30 minutes, member deals.
- Filters can be cleared in one step.
- Several filters turned on together show only the places that match all of them (FND-100,
  answering U181).
- A place passes "under 30 minutes" when the fastest end of its delivery-time range is under 30
  minutes (FND-100, answering U182).
- For a member, "free delivery" also shows the places that are free for them through the
  membership; other customers see only places with a free-delivery offer (FND-100, answering U183).
- Loading and error states are shown, and empty states where a list can be empty; when a call
  fails, as the fake's "fail the next call" switch makes it, the customer is told and can try again
  (FND-54).
- The screens work at the phone and tablet sizes, meet WCAG 2.2 AA, give every control an
  accessible name (REQ-PLAT-13), and take their words from the text catalogue.

## Dependencies

- [I03-E25-002 — Sort restaurant lists](I03-E25-002-sort-restaurant-lists.md)
- [I03-E19 — Promotions and the Offers page](../I03-E19-promotions-and-the-offers-page/I03-E19-promotions-and-the-offers-page-backlog.md)
- [I03-E21 — Membership](../I03-E21-membership/I03-E21-membership-backlog.md)
- [I02-E08-003 — Discovery sorting and filters](../../I02-foundations/I02-E08-fakes-for-the-extended-features/I02-E08-003-discovery-sorting-and-filters.md)

## Sources and evidence

- [Project foundation: FND-83](../../../design/decisions/project-foundation.md#fnd-83--filters-and-sorting)
- [Project foundation: FND-65](../../../design/decisions/project-foundation.md#fnd-65--kinds-of-promotions-and-earned-credits)
- [Project foundation: FND-78](../../../design/decisions/project-foundation.md#fnd-78--paid-membership)
- [Project foundation: FND-54](../../../design/decisions/project-foundation.md#fnd-54--the-finished-app-has-more-features-all-production-ready)
- [Project foundation: FND-100](../../../design/decisions/project-foundation.md#fnd-100--rules-the-extended-features-need)
- [Requirements: Platforms and layout](../../../design/requirements.md#platforms-and-layout)
- [Requirements: Filters, sorting and dietary tags](../../../design/requirements.md#filters-sorting-and-dietary-tags)

## Status history

- 2026-12-04 — Created as Proposed.
- 2026-12-04 — Questions answered by FND-100 (U181, U182, U183); criteria updated.
