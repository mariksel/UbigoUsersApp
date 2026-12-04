# I03-E13-008 — Rate a combined delivery

| Field | Value |
| --- | --- |
| ID | `I03-E13-008` |
| Parent | [I03-E13 — Combined deliveries and add-ons](I03-E13-combined-deliveries-and-add-ons-backlog.md) |
| Status | Proposed |
| Priority | High |
| Evidence | Approved; Planned |
| Created | 2026-12-04 |
| Last updated | 2026-12-04 |
| Completed | Not completed |

## Scope

After a delivery from several restaurants, give food stars to each restaurant and one delivery
rating for the driver (FND-63).

Not decided, so this item needs the user's decision before it is Ready: whether a restaurant whose
part was declined or cancelled is rated.

## Acceptance criteria

- The rating asks for food stars for each restaurant in the delivery and one delivery rating for
  the driver.
- The rating has one comment for the whole delivery (FND-100, answering U196); how it becomes
  public reviews is in
  [I03-E26-002 — Post a rating comment as a public review](../I03-E26-public-reviews/I03-E26-002-post-a-rating-comment-as-a-public-review.md).
- Each restaurant's food stars count toward that restaurant's public average and number of ratings
  (FND-37).
- Loading and error states are shown, and empty states where a list can be empty; when a call
  fails, as the fake's "fail the next call" switch makes it, the customer is told and can try
  again.
- The screens work at the phone and tablet sizes, meet WCAG 2.2 AA, give every control an
  accessible name (REQ-PLAT-13), and take their words from the text catalogue.

## Dependencies

- [I03-E13-007 — Track a combined delivery](I03-E13-007-track-a-combined-delivery.md)
- [I03-E08-004 — Rate an order](../I03-E08-after-delivery/I03-E08-004-rate-an-order.md)
- [I02-E08-022 — Public reviews, replies and ratings of combined deliveries](../../I02-foundations/I02-E08-fakes-for-the-extended-features/I02-E08-022-public-reviews-replies-and-ratings-of-combined-deliveries.md)

## Sources and evidence

- [Project foundation: FND-63](../../../design/decisions/project-foundation.md#fnd-63--rating-a-combined-delivery)
- [Project foundation: FND-37](../../../design/decisions/project-foundation.md#fnd-37--public-restaurant-ratings)
- [Project foundation: FND-85](../../../design/decisions/project-foundation.md#fnd-85--public-written-reviews)
- [Project foundation: FND-54](../../../design/decisions/project-foundation.md#fnd-54--the-finished-app-has-more-features-all-production-ready)
- [Project foundation: FND-100](../../../design/decisions/project-foundation.md#fnd-100--rules-the-extended-features-need)
- [Requirements: Platforms and layout](../../../design/requirements.md#platforms-and-layout)
- [Ratings module](../../../design/modules/ratings.md)

## Status history

- 2026-12-04 — Created as Proposed.
- 2026-12-04 — Question answered by FND-100 (U196); criteria updated. The rating criteria shared
  with I03-E08-004 now live here only.
