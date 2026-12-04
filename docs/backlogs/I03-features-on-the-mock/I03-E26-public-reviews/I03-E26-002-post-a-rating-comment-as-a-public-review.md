# I03-E26-002 — Post a rating comment as a public review

| Field | Value |
| --- | --- |
| ID | `I03-E26-002` |
| Parent | [I03-E26 — Public reviews](I03-E26-public-reviews-backlog.md) |
| Status | Proposed |
| Priority | High |
| Evidence | Approved; Planned |
| Created | 2026-12-04 |
| Last updated | 2026-12-04 |
| Completed | Not completed |

## Scope

The rating screen has a "Post as public review" switch, on by default; with it on, the comment is
published as a review, and with it off the comment stays private (FND-85). A delivery from several
restaurants has one comment, which becomes a review on each restaurant rated (FND-100).

## Acceptance criteria

- The switch is on when the rating screen opens, and its state is announced by a screen reader.
- A rating sent with a comment and the switch on appears as a review on the restaurant page.
- A rating sent with the switch off, or without a comment, publishes no review.
- With the switch on, the one comment of a delivery from several restaurants becomes a review on
  each restaurant rated (FND-100, answering U196).
- Loading and error states are shown, and empty states where a list can be empty; when a call
  fails, as the fake's "fail the next call" switch makes it, the customer is told and can try again
  (FND-54).
- The screens work at the phone and tablet sizes, meet WCAG 2.2 AA, give every control an
  accessible name (REQ-PLAT-13), and take their words from the text catalogue.

## Dependencies

- [I03-E26-001 — Design the public review screens](I03-E26-001-design-the-public-review-screens.md)
- [I03-E08-004 — Rate an order](../I03-E08-after-delivery/I03-E08-004-rate-an-order.md)
- [I03-E13-008 — Rate a combined delivery](../I03-E13-combined-deliveries-and-add-ons/I03-E13-008-rate-a-combined-delivery.md)
- [I02-E08-022 — Public reviews, replies and ratings of combined deliveries](../../I02-foundations/I02-E08-fakes-for-the-extended-features/I02-E08-022-public-reviews-replies-and-ratings-of-combined-deliveries.md)

## Sources and evidence

- [Project foundation: FND-85](../../../design/decisions/project-foundation.md#fnd-85--public-written-reviews)
- [Project foundation: FND-63](../../../design/decisions/project-foundation.md#fnd-63--rating-a-combined-delivery)
- [Project foundation: FND-37](../../../design/decisions/project-foundation.md#fnd-37--public-restaurant-ratings)
- [Project foundation: FND-54](../../../design/decisions/project-foundation.md#fnd-54--the-finished-app-has-more-features-all-production-ready)
- [Project foundation: FND-100](../../../design/decisions/project-foundation.md#fnd-100--rules-the-extended-features-need)
- [Requirements: Platforms and layout](../../../design/requirements.md#platforms-and-layout)
- [Requirements: Public reviews](../../../design/requirements.md#public-reviews)

## Status history

- 2026-12-04 — Created as Proposed.
- 2026-12-04 — Question answered by FND-100 (U196); criteria updated, and I03-E13-008 added as a
  dependency. The review switch shared with I03-E08-004 now lives here only.
