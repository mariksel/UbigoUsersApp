# Ratings

Owns how a customer rates an order after it is delivered, and the food scores that make up each
restaurant's public rating.

## Version and status

- **Design version:** `D0.2.0`.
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
  [P-4](../decisions/project-foundation.md#p-4--epics-of-the-first-two-initiatives)). Details
  first settled in the I02 code are marked **Proposed (builder's call)**, pending the I02 stage
  gate
  ([open decisions](../governance/open-decisions.md#builders-calls-pending-the-i02-stage-gate)).

## Current and approved responsibilities

Serves [after delivery](../requirements.md#after-delivery) (rate).

- Rating a delivered order, and showing the rating given in the order's history.
- Sending each food score toward the restaurant's public rating, which
  [Restaurants](restaurants.md) keeps and
  shows on cards and the restaurant page
  ([FND-37](../decisions/project-foundation.md#fnd-37--public-restaurant-ratings)).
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
  to other customers
  ([FND-37](../decisions/project-foundation.md#fnd-37--public-restaurant-ratings),
  [REQ-AFT-8](../requirements.md#after-delivery)). The backend works the average out. In the fake,
  each restaurant starts from seeded ratings, and the Ratings fake adds each new food score to the
  restaurant's tally, which the Restaurants fake owns (`FakeRatingTallies`) and adds to the seeded
  ratings ([fake backend](../integrations/fake-backend.md#sample-data)). Ratings uses Restaurants
  for this; Restaurants never reads ratings ([module map](README.md#dependency-graph); the edge is
  **Proposed (builder's call)**, pending the I02 stage gate).
- **Proposed (builder's call):** the failure codes are `rating.notDelivered` (the order is not
  delivered: declined, cancelled or still in progress), `rating.alreadyRated` and
  `rating.commentTooLong` (over 500 characters). Orders' `order.notFound` and Account's
  `session.ended` pass through unchanged, as reading the order gives them. They keep the names the
  code uses
  ([FND-49](../decisions/project-foundation.md#fnd-49--failure-codes-keep-the-names-the-code-uses)).
  A comment is trimmed, and a blank one is kept as none.
- **Proposed (builder's call):** deleting the account erases the customer's ratings
  ([Account](account.md#key-business-rules)). Ratings does not use Account, so the composition
  root adapts the Ratings fake to Account's deletion hook; Ratings' hook runs after Orders' and
  Addresses' and before Support's, and never stops the deletion.
- **Proposed (builder's call)**, the read-only rating form of I02
  ([FND-50](../decisions/project-foundation.md#fnd-50--read-only-key-screens-in-the-foundations)):
  the form shows on a delivered order's page, from Orders' order page through `OrderParts`,
  bound by the route ([UI](../ui/README.md#parts-from-other-modules)), since Orders may not use
  Ratings. It shows the stars and the comment, or the rating already given. Its layout is the
  builder's design, since no mockup draws it; the stars and sending are shown but do nothing
  until I03.

## Dependencies

From the [dependency graph](README.md#dependency-graph):

- **Uses:** [Orders](orders.md) (the delivered order it rates), [Restaurants](restaurants.md)
  (the food score feeds the restaurant's public rating), and [System](system.md).
- **Used by:** no other module.

## Ports

| Port | What it stands for | Fake now | Real adapter |
|---|---|---|---|
| `RatingsApi` | The backend's ratings: rate an order, read its rating | `FakeRatingsApi`, in IndexedDB ([FND-30](../decisions/project-foundation.md#fnd-30--fake-backend-state-is-kept-on-the-device)); adds each food score to the restaurant's rating tally ([FND-37](../decisions/project-foundation.md#fnd-37--public-restaurant-ratings)) | HTTP adapter in I04 ([FND-22](../decisions/project-foundation.md#fnd-22--backend-contract-timing-and-the-mock-in-foundations)); the backend has no ratings today ([P-1](../decisions/project-foundation.md#p-1--customer-journey-for-the-first-release)) |

The port name and fake are **Approved (FND-44)**. The port's methods, as built in I02
(Implemented):

```ts
abstract class RatingsApi {
    rateOrder(request: IRateOrderRequest): Promise<Result<Rating, RateOrderFailure>>;
    ratingOf(orderId: OrderId): Promise<Result<Rating | undefined, ReadRatingFailure>>;
}
// IRateOrderRequest: orderId, foodScore and deliveryScore (StarScore, 1 to 5),
// comment (string | null).
// RateOrderFailure = RatingFailure | ReadOrderFailure; ReadRatingFailure = ReadOrderFailure.
```

## Code map

| Path | Purpose | Status |
|---|---|---|
| `src/domain/ratings/` | The rating, its food and delivery scores (`StarScore`), the comment's check, and the failure codes | Implemented |
| `src/application-core/ratings/` | The `RatingsApi` port and `IRateOrderRequest` | Implemented |
| `src/application/ratings/` | Use case: rate an order | Planned for I03 |
| `src/infrastructure/ratings/` | `FakeRatingsApi`, the rule for what can be rated, the `ratings` store and its persisted record | Implemented |
| `src/ui/ratings/` | The rating form, `rating-form/`, which the order page loads through `OrderParts` | Implemented read-only; sending Planned for I03 |
