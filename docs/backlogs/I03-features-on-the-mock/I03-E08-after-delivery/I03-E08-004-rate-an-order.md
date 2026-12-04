# I03-E08-004 — Rate an order

| Field | Value |
| --- | --- |
| ID | `I03-E08-004` |
| Parent | [I03-E08 — After delivery](I03-E08-after-delivery-backlog.md) |
| Status | Proposed |
| Priority | High |
| Evidence | Approved; Planned |
| Created | 2026-12-03 |
| Last updated | 2026-12-04 |
| Completed | Not completed |

## Scope

Rate a delivered order once, food and delivery, with an optional comment, or skip. The food
score counts toward the restaurant's public rating (FND-37).

After a delivery from several restaurants, the customer gives food stars to each restaurant, each
feeding that restaurant's public rating, and one delivery rating for the driver (FND-63). A
rating's comment can be published as a review on the restaurant page with a "Post as public review"
switch, on by default; turned off, the comment stays private (FND-85). A tip can be added with the
rating (FND-80). I03-E13-008, I03-E26 and I03-E23-004 build the rest of these on the rating screen.

## Acceptance criteria

- The rating is asked once after delivery and can be skipped.
- A sent rating cannot be changed; declined and cancelled orders cannot be rated.
- After a rating is sent, the restaurant's average and number of ratings include its food score
  (REQ-AFT-8).
- Rating a delivery from several restaurants is in
  [I03-E13-008 — Rate a combined delivery](../I03-E13-combined-deliveries-and-add-ons/I03-E13-008-rate-a-combined-delivery.md),
  posting the comment as a public review in
  [I03-E26-002 — Post a rating comment as a public review](../I03-E26-public-reviews/I03-E26-002-post-a-rating-comment-as-a-public-review.md),
  and rating a pickup order in
  [I03-E15-003 — A pickup order until it is ready](../I03-E15-pickup/I03-E15-003-a-pickup-order-until-it-is-ready.md).
- Loading and error states are shown, and empty states where a list can be empty; when a call
  fails, as the fake's "fail the next call" switch makes it, the customer is told and can try again
  (FND-54).
- The screens work at the phone and tablet sizes, meet WCAG 2.2 AA, give every control an
  accessible name (REQ-PLAT-13), and take their words from the text catalogue.

## Dependencies

- [I03-E08-002 — Order history and receipt](I03-E08-002-order-history-and-receipt.md)
- [I02-E04-010 — Ratings fake](../../I02-foundations/I02-E04-fake-backend/I02-E04-010-ratings-fake.md)
- [I02-E08-022 — Public reviews, replies and ratings of combined deliveries](../../I02-foundations/I02-E08-fakes-for-the-extended-features/I02-E08-022-public-reviews-replies-and-ratings-of-combined-deliveries.md)

## Sources and evidence

- [Project foundation: FND-7](../../../design/decisions/project-foundation.md#fnd-7--first-release-scope)
- [Project foundation: FND-37](../../../design/decisions/project-foundation.md#fnd-37--public-restaurant-ratings)
- [Project foundation: FND-54](../../../design/decisions/project-foundation.md#fnd-54--the-finished-app-has-more-features-all-production-ready)
- [Project foundation: FND-63](../../../design/decisions/project-foundation.md#fnd-63--rating-a-combined-delivery)
- [Project foundation: FND-74](../../../design/decisions/project-foundation.md#fnd-74--pickup)
- [Project foundation: FND-80](../../../design/decisions/project-foundation.md#fnd-80--tipping-the-driver)
- [Project foundation: FND-85](../../../design/decisions/project-foundation.md#fnd-85--public-written-reviews)
- [Project foundation: FND-100](../../../design/decisions/project-foundation.md#fnd-100--rules-the-extended-features-need)
- [Requirements: After delivery](../../../design/requirements.md#after-delivery)
- [Requirements: Platforms and layout](../../../design/requirements.md#platforms-and-layout)

## Status history

- 2026-12-03 — Created as Proposed.
- 2026-12-04 — Scope updated for FND-54, FND-63, FND-74, FND-80 and FND-85 (FND-98).
- 2026-12-04 — Criteria shared with I03-E13-008 and I03-E26-002 moved there, so each rule lives in
  one item; the questions, answered by FND-100 (U156, U196), are settled in I03-E13-008,
  I03-E26-002 and I03-E15-003.
