# Ratings

Owns how a customer rates an order after it is delivered, and the food scores that make up each
restaurant's public rating.

## Version and status

- **Design version:** `D0.1.0`.
- **Status:** Planned: no source exists. Rating is in the first release, approved in
  [FND-7](../decisions/project-foundation.md#fnd-7--first-release-scope)
  ([P-1](../decisions/project-foundation.md#p-1--customer-journey-for-the-first-release) step 8);
  what a rating holds is Approved (FND-44). The port and its fake are built in the foundations
  initiative (I02), the screens in I03
  ([FND-22](../decisions/project-foundation.md#fnd-22--backend-contract-timing-and-the-mock-in-foundations),
  [P-4](../decisions/project-foundation.md#p-4--epics-of-the-first-two-initiatives)).

## Current and approved responsibilities

Serves [after delivery](../requirements.md#after-delivery) (rate).

- Rating a delivered order, and showing the rating given in the order's history.
- Sending each food score toward the restaurant's public rating, which
  [Restaurants](restaurants.md)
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
  each restaurant starts from seeded ratings, and each new food score is added to the restaurant's
  tally in System's fake backend, which the Restaurants fake reads
  ([fake backend](../integrations/fake-backend.md#sample-data)); neither module uses the other.

## Dependencies

From the [dependency graph](README.md#dependency-graph):

- **Uses:** [Orders](orders.md) (the delivered order it rates), and [System](system.md).
- **Used by:** no other module.

## Ports

| Port | What it stands for | Fake now | Real adapter |
|---|---|---|---|
| `RatingsApi` | The backend's ratings: rate an order, read its rating | `FakeRatingsApi`, in IndexedDB ([FND-30](../decisions/project-foundation.md#fnd-30--fake-backend-state-is-kept-on-the-device)); adds each food score to the restaurant's rating tally ([FND-37](../decisions/project-foundation.md#fnd-37--public-restaurant-ratings)) | HTTP adapter in I04 ([FND-22](../decisions/project-foundation.md#fnd-22--backend-contract-timing-and-the-mock-in-foundations)); the backend has no ratings today ([P-1](../decisions/project-foundation.md#p-1--customer-journey-for-the-first-release)) |

The port name and fake are **Approved (FND-44)**.

## Code map

| Path | Purpose | Status |
|---|---|---|
| `src/domain/ratings/` | The rating, its food and delivery scores, and its checks | Planned |
| `src/application-core/ratings/` | The `RatingsApi` port | Planned |
| `src/application/ratings/` | Use case: rate an order | Planned |
| `src/infrastructure/ratings/` | `FakeRatingsApi` and its persisted record | Planned |
| `src/ui/ratings/` | The rating sheet | Planned |
