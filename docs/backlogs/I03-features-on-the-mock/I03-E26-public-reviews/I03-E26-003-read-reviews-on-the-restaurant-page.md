# I03-E26-003 — Read reviews on the restaurant page

| Field | Value |
| --- | --- |
| ID | `I03-E26-003` |
| Parent | [I03-E26 — Public reviews](I03-E26-public-reviews-backlog.md) |
| Status | Proposed |
| Priority | High |
| Evidence | Approved; Planned |
| Created | 2026-12-04 |
| Last updated | 2026-12-04 |
| Completed | Not completed |

## Scope

The restaurant page shows its public reviews, each with the customer's first name and last initial,
the date, the stars and any reply from the restaurant; reviews Ubigo hid are not shown (FND-85).
Reviews are listed newest first, 10 at a time, each showing that restaurant's food stars
(FND-100).

## Acceptance criteria

- Each review shows only the first name and last initial, never the full name or phone number.
- A restaurant's reply is shown under its review.
- A review hidden by Ubigo in the fake does not appear.
- Reviews are listed newest first, 10 at a time (FND-100, answering U196).
- Each review shows that restaurant's food stars (FND-100, answering U196).
- A customer without a name appears as Ubigo customer (FND-100, answering U196).
- Loading and error states are shown, and empty states where a list can be empty; when a call
  fails, as the fake's "fail the next call" switch makes it, the customer is told and can try again
  (FND-54).
- The screens work at the phone and tablet sizes, meet WCAG 2.2 AA, give every control an
  accessible name (REQ-PLAT-13), and take their words from the text catalogue.

## Dependencies

- [I03-E26-002 — Post a rating comment as a public review](I03-E26-002-post-a-rating-comment-as-a-public-review.md)
- [I03-E04-002 — Restaurant page and menu by category](../I03-E04-restaurant-and-menu/I03-E04-002-restaurant-page-and-menu-by-category.md)
- [I02-E08-022 — Public reviews, replies and ratings of combined deliveries](../../I02-foundations/I02-E08-fakes-for-the-extended-features/I02-E08-022-public-reviews-replies-and-ratings-of-combined-deliveries.md)

## Sources and evidence

- [Project foundation: FND-85](../../../design/decisions/project-foundation.md#fnd-85--public-written-reviews)
- [Project foundation: FND-54](../../../design/decisions/project-foundation.md#fnd-54--the-finished-app-has-more-features-all-production-ready)
- [Project foundation: FND-100](../../../design/decisions/project-foundation.md#fnd-100--rules-the-extended-features-need)
- [Requirements: Platforms and layout](../../../design/requirements.md#platforms-and-layout)
- [Requirements: Public reviews](../../../design/requirements.md#public-reviews)

## Status history

- 2026-12-04 — Created as Proposed.
- 2026-12-04 — Questions answered by FND-100 (U196); criteria updated.
