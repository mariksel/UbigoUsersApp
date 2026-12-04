# Ratings

Owns how a customer rates an order after it is delivered, and the food scores that make up each
restaurant's public rating; and, for the extended features, the comments it sends as public
reviews.

## Version and status

- **Design version:** `D0.4.3`.
- **Status:** The port and its fake are Implemented in I02
  ([I02-E04-010](../../backlogs/I02-foundations/I02-E04-fake-backend/I02-E04-010-ratings-fake.md));
  the rating form, read-only, is Implemented in I02
  ([FND-50](../decisions/project-foundation.md#fnd-50--read-only-key-screens-in-the-foundations),
  [I02-E06-003](../../backlogs/I02-foundations/I02-E06-read-only-key-screens/I02-E06-003-orders-and-tracking-screens.md));
  the use case and sending a rating are Planned for I03. Rating is in the first release,
  approved in [FND-7](../decisions/project-foundation.md#fnd-7--first-release-scope)
  ([P-1](../decisions/project-foundation.md#p-1--customer-journey-for-the-first-release) step 8);
  what a rating holds is Approved (FND-44). The port and its fake are built in the foundations
  initiative (I02), the screens in I03
  ([FND-22](../decisions/project-foundation.md#fnd-22--backend-contract-timing-and-the-mock-in-foundations),
  [P-4](../decisions/project-foundation.md#p-4--epics-of-the-first-two-initiatives)). Details first
  settled in the I02 code were the builder's call and are marked **Approved (FND-53)**: the user
  approved them at the I02 stage gate
  ([FND-53](../decisions/project-foundation.md#fnd-53--i02-stage-gate-passed)).
- **Extended features:** Ratings feeds the public reviews that Restaurants keeps, **Approved
  (FND-99)**
  ([FND-99](../decisions/project-foundation.md#fnd-99--module-map-for-the-extended-features)).
  The port's changes and the fake are Implemented in I02-E08 (I02-E08-022); the screens are
  Planned for I03 (I03-E13, I03-E26)
  ([FND-96](../decisions/project-foundation.md#fnd-96--i02-reopens-for-the-devbox-migration-and-the-new-fakes),
  [FND-98](../decisions/project-foundation.md#fnd-98--backlog-shape-for-the-extended-features)).

## Current and approved responsibilities

Serves [after delivery](../requirements.md#after-delivery) (rate).

- Rating a delivered order, and showing the rating given in the order's history.
- Sending each food score toward the restaurant's public rating, which
  [Restaurants](restaurants.md) keeps and
  shows on cards and the restaurant page
  ([FND-37](../decisions/project-foundation.md#fnd-37--public-restaurant-ratings)).
- Implemented in the fake in I02-E08, with the form Planned for I03: rating each restaurant of a
  combined delivery
  ([FND-63](../decisions/project-foundation.md#fnd-63--rating-a-combined-delivery)), and sending a
  comment the customer posts as a public review to [Restaurants](restaurants.md), which keeps and
  shows the reviews, the way it keeps the star average
  ([FND-85](../decisions/project-foundation.md#fnd-85--public-written-reviews),
  [FND-99](../decisions/project-foundation.md#fnd-99--module-map-for-the-extended-features)).
- It leaves the order and its history to [Orders](orders.md).

## Key business rules

- A delivered order can be rated
  ([FND-7](../decisions/project-foundation.md#fnd-7--first-release-scope),
  [P-1](../decisions/project-foundation.md#p-1--customer-journey-for-the-first-release) step 8).
- **Approved (FND-44)**, as the
  [requirements](../requirements.md#after-delivery) say (REQ-AFT-6, REQ-AFT-7):
  - A rating is 1 to 5 stars for the food and 1 to 5 stars for the delivery, with an optional
    comment.
  - Only a delivered order can be rated, once, by the customer who placed it. A rating cannot be
    changed. Declined and cancelled orders cannot be rated.
  - It is asked once after delivery and can be skipped.
- **Approved (FND-44)**, details the requirements leave open:
  - Both star scores are needed to send a rating; the comment is up to 500 characters.
  - A skipped rating can still be given later from the order in the history.
- A rating's food score counts toward the restaurant's public rating, the average of all food
  scores with their number; the delivery score and the comment do not, and comments are not shown
  to other customers (**Superseded** by
  [FND-85](../decisions/project-foundation.md#fnd-85--public-written-reviews): the customer can
  post the comment as a public review)
  ([FND-37](../decisions/project-foundation.md#fnd-37--public-restaurant-ratings),
  [REQ-AFT-8](../requirements.md#after-delivery)). The backend works the average out. In the fake,
  each restaurant starts from seeded ratings, and the Ratings fake adds each new food score to the
  restaurant's tally, which the Restaurants fake owns (`FakeRatingTallies`) and adds to the seeded
  ratings ([fake backend](../integrations/fake-backend.md#sample-data)). Ratings uses Restaurants
  for this; Restaurants never reads ratings ([module map](README.md#dependency-graph); the edge is
  **Approved (FND-53)** at the I02 stage gate).
- **Approved (FND-53):** the failure codes are `rating.notDelivered` (the order is not
  delivered: declined, cancelled or still in progress), `rating.alreadyRated` and
  `rating.commentTooLong` (over 500 characters). Orders' `order.notFound` and Account's
  `session.ended` pass through unchanged, as reading the order gives them. They keep the names the
  code uses
  ([FND-49](../decisions/project-foundation.md#fnd-49--failure-codes-keep-the-names-the-code-uses)).
  A comment is trimmed, and a blank one is kept as none.
- **Approved (FND-53):** deleting the account erases the customer's ratings
  ([Account](account.md#key-business-rules)). Ratings does not use Account, so the composition
  root adapts the Ratings fake to Account's deletion hook; Ratings' hook runs after Orders' and
  Addresses' and before Support's, and never stops the deletion.
- **Implemented in I02-E08**, the extended features' rules, with the builder's calls,
  **Approved (FND-102)**, where no record decides:
  - A rating holds a food score for each restaurant of the order, in its order: one for an order
    from one restaurant, one for each restaurant of a combined delivery
    ([FND-63](../decisions/project-foundation.md#fnd-63--rating-a-combined-delivery)). Scores
    for a restaurant the order is not from, a restaurant left out or scored twice are refused
    with `rating.restaurantsMismatch`. Ubigo's products from a warehouse are not rated: their
    part, which has no status of its own (U217), is left out of the restaurants rated, and food
    stars for Ubigo's store are refused the same way (U228).
  - A pickup order is rated for the food only: a delivered order needs delivery stars
    (`rating.deliveryScoreMissing`), and a pickup order takes none
    (`rating.deliveryScoreNotAllowed`)
    ([FND-100](../decisions/project-foundation.md#fnd-100--rules-the-extended-features-need)).
    Which restaurants an order is from and whether it is a pickup come from `ratedOrderOf`, the
    one place combined deliveries and pickup join the Ratings fake.
  - The request carries the "Post as public review" switch (`isPostedAsReview`). When it is on
    and there is a comment, the fake posts the comment as a review through Restaurants'
    `FakeReviews`, with the first name and last initial, the date, and the restaurant's food
    stars, and marks the rating's comment public
    ([FND-85](../decisions/project-foundation.md#fnd-85--public-written-reviews)). Ratings may
    not use Account, so the composition root gives it the name (`ReviewerNames`).
  - Implemented for U196: a combined delivery's one comment becomes a review on each
    restaurant rated, with that restaurant's food stars, and a customer without a name is
    posted with no name, which the screen shows as Ubigo customer
    ([FND-100](../decisions/project-foundation.md#fnd-100--rules-the-extended-features-need), U196).
  - The `ratings` store's records move to schema version 2: a version 1 rating becomes one food
    score for its restaurant, with its comment private.
  - Implemented for U221: `editReview` changes the comment and food stars of one of the
    signed-in customer's public reviews, at any time; the review is then shown as Edited
    (`editedAt`) and keeps the restaurant's reply. `deleteReview` deletes one, with its reply.
    The restaurant's tally takes back the old stars and adds the new on an edit, and takes back
    a deleted review's stars, so its public rating follows; this holds for a sample review too,
    whose stars are part of the seeded rating. The rating itself stays as it was sent. Ratings
    may not use Account, so the composition root gives it the signed-in customer
    (`SignedInReviewer`). A blank comment is refused as `review.commentEmpty`, one over 500
    characters as `rating.commentTooLong`, a review not served (none, or hidden by Ubigo) as
    `review.notFound`, another customer's as `review.notAuthor`; no one signed in fails with
    `session.ended`, and "fail the next call" with `network.unavailable`. That the rating stays
    as sent, that a hidden review cannot be edited or deleted, and that a blank comment is
    refused rather than deleting the review were the builder's readings, now **Approved
    (U227)**.
- **Approved (FND-53)**, the read-only rating form of I02
  ([FND-50](../decisions/project-foundation.md#fnd-50--read-only-key-screens-in-the-foundations)):
  the form shows on a delivered order's page, from Orders' order page through `OrderParts`,
  bound by the route ([UI](../ui/README.md#parts-from-other-modules)), since Orders may not use
  Ratings. It shows the stars and the comment, or the rating already given. Its layout is the
  builder's design, since no mockup draws it; the stars and sending are shown but do nothing
  until I03.

## Dependencies

From the [dependency graph](README.md#dependency-graph):

- **Uses:** [Orders](orders.md) (the delivered order it rates), [Restaurants](restaurants.md)
  (the food score feeds the restaurant's public rating, and the comment its public reviews), and
  [System](system.md).
- **Used by:** no other module.

## Ports

| Port | What it stands for | Fake now | Real adapter |
|---|---|---|---|
| `RatingsApi` | The backend's ratings: rate an order, read its rating, edit or delete the customer's public reviews (U221) | `FakeRatingsApi`, in IndexedDB ([FND-30](../decisions/project-foundation.md#fnd-30--fake-backend-state-is-kept-on-the-device)); adds each food score to the restaurant's rating tally ([FND-37](../decisions/project-foundation.md#fnd-37--public-restaurant-ratings)) | HTTP adapter in I04 ([FND-22](../decisions/project-foundation.md#fnd-22--backend-contract-timing-and-the-mock-in-foundations)); the backend has no ratings today ([P-1](../decisions/project-foundation.md#p-1--customer-journey-for-the-first-release)) |

The port name and fake are **Approved (FND-44)**. The port's methods, as built in I02
(Implemented):

```ts
abstract class RatingsApi {
    rateOrder(request: IRateOrderRequest): Promise<Result<Rating, RateOrderFailure>>;
    ratingOf(orderId: OrderId): Promise<Result<Rating | undefined, ReadRatingFailure>>;
    editReview(request: IEditReviewRequest): Promise<Result<Review, EditReviewFailure>>;
    deleteReview(reviewId: ReviewId): Promise<Result<null, DeleteReviewFailure>>;
}
// IRateOrderRequest (I02-E08): orderId; foodScores, a restaurantId and a score (StarScore,
// 1 to 5) for each restaurant of the order; deliveryScore (StarScore, or null for pickup);
// comment (string | null); isPostedAsReview. A Rating gives foodScores by restaurant and
// isCommentPublic.
// RateOrderFailure = RatingFailure | ReadOrderFailure; ReadRatingFailure = ReadOrderFailure.
// U221: IEditReviewRequest is reviewId, stars (StarScore) and comment. DeleteReviewFailure is
// session.ended, review.notFound, review.notAuthor or network.unavailable; EditReviewFailure
// adds review.commentEmpty and rating.commentTooLong.
```

## Code map

| Path | Purpose | Status |
|---|---|---|
| `src/domain/ratings/` | The rating, its food and delivery scores (`StarScore`), the comment's check, and the failure codes | Implemented |
| `src/application-core/ratings/` | The `RatingsApi` port, `IRateOrderRequest` and `IEditReviewRequest` | Implemented |
| `src/application/ratings/` | Use case: rate an order | Planned for I03 |
| `src/infrastructure/ratings/` | `FakeRatingsApi`, the rule for what can be rated, the `ratings` store and its persisted record, and the `ReviewerNames` and `SignedInReviewer` seams | Implemented |
| `src/ui/ratings/` | The rating form, `rating-form/`, which the order page loads through `OrderParts` | Implemented read-only; sending Planned for I03 |
| `src/domain/ratings/`, `src/application-core/ratings/`, `src/infrastructure/ratings/` | Ratings per restaurant of a combined delivery (`rated-order.ts`, `rating-rules.ts`), and public reviews sent to Restaurants (`reviewer-names.ts`), in the port and its fake | Implemented in I02-E08 |
| `src/application/ratings/`, `src/ui/ratings/` | The extended features' use cases and form | Planned for I03 |
