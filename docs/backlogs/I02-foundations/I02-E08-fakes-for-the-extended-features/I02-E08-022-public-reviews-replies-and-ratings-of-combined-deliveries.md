# I02-E08-022 — Public reviews, replies and ratings of combined deliveries

| Field | Value |
| --- | --- |
| ID | `I02-E08-022` |
| Parent | [I02-E08 — Fakes for the extended features](I02-E08-fakes-for-the-extended-features-backlog.md) |
| Status | Done |
| Priority | High |
| Evidence | Approved; Implemented; Planned |
| Created | 2026-12-04 |
| Last updated | 2026-12-04 |
| Completed | 2026-12-04 |

## Scope

Extends the ratings fake: a rating's comment published as a public review on the restaurant page,
restaurants' replies, Ubigo hiding abusive reviews (FND-85), and the ratings of a combined delivery
(FND-63). In the fake, replies and hiding are developer controls (I02-E08-025).

Module: Ratings, which sends public reviews, and Restaurants, which keeps and shows them, as
FND-99 has it.

## Acceptance criteria

- A rating's comment is published as a review on the restaurant page when the "Post as public
  review" switch is on, which it is by default; turned off, the comment stays private (FND-85).
- A public review shows the customer's first name and last initial, the date and the stars
  (FND-85).
- A restaurant can reply to a review, and Ubigo can hide an abusive review, which is then no longer
  served (FND-85).
- After a combined delivery, the customer gives food stars to each restaurant, each feeding that
  restaurant's public rating, and one delivery rating for the driver (FND-63, FND-37).
- Reviews are served in pages (O-3).
- Reviews are listed newest first, 10 at a time, each showing that restaurant's food stars; a
  combined delivery's one comment becomes a review on each restaurant rated, and a customer without
  a name appears as Ubigo customer (FND-100, U196).
- A customer can edit the text and stars of their public review, or delete it, at any time; an
  edited review is marked Edited and keeps the restaurant's reply, and the restaurant's public
  rating follows edits and deletes (U221).
- Its state is kept in the fake backend's IndexedDB stores, registered with System, so it survives
  a restart, and reset demo data restores its sample data (FND-30).
- Every call honours System's "fail the next call" switch, and every refusal is a typed failure
  with a dotted code under the module's prefix, as FND-49 names them.
- Its rules read the time from the `Clock` port and randomness from `RandomSource`; unit tests with
  a manual clock cover every rule and every refusal named here.
- The architecture check passes: no import that the module graph does not show, fakes included.
- The module page and the fake-backend page describe the port, the rules and the failure codes as
  built.

## Dependencies

- [I02-E08-012 — Combined deliveries: parts, answers and cancelling](I02-E08-012-combined-deliveries-parts-answers-and-cancelling.md)
- [I02-E04-010 — Ratings fake](../I02-E04-fake-backend/I02-E04-010-ratings-fake.md)

## Sources and evidence

- [Project foundation: FND-85](../../../design/decisions/project-foundation.md#fnd-85--public-written-reviews)
- [Project foundation: FND-63](../../../design/decisions/project-foundation.md#fnd-63--rating-a-combined-delivery)
- [Project foundation: FND-37](../../../design/decisions/project-foundation.md#fnd-37--public-restaurant-ratings)
- [Project foundation: O-3](../../../design/decisions/project-foundation.md#o-3--backend-api-conventions)
- [Project foundation: FND-99](../../../design/decisions/project-foundation.md#fnd-99--module-map-for-the-extended-features)
- [Module: Ratings](../../../design/modules/ratings.md)
- [Module: Restaurants](../../../design/modules/restaurants.md)
- [Fake backend](../../../design/integrations/fake-backend.md)
- [Project foundation: FND-100](../../../design/decisions/project-foundation.md#fnd-100--rules-the-extended-features-need)

## Status history

- 2026-12-04 — Created as Proposed.
- 2026-12-04 — Scope updated for FND-99.
- 2026-12-04 — In Progress. Its fake was built in the first wave of I02-E08, as the module and
  fake-backend pages describe; the questions it needed answered were settled by FND-100, and its
  criteria now state the answers. Joining it to the other fakes is being finished.
- 2026-12-04 — Done. Implemented; targeted checks pass; full npm run check by I02-E09. Whether a
  customer can edit or remove a review is still open and is now on the open decisions page.
- 2026-12-04 — Still Done. U221 decided editing and deleting reviews: its criterion now states
  it, and it is implemented (`RatingsApi.editReview` and `deleteReview`); targeted checks pass.
- 2026-12-04 — Still Done; the full check it left to I02-E09 has run. From a clean `npm ci` under
  Node 22.21.0 (npm 10.9.4), the full `npm run check` passes in 413 s: 4,905 unit tests in 287
  files, coverage 99.09% of statements, 96.17% of branches, 99.38% of functions and 99.08% of
  lines, no architecture violation in 1,094 modules, and 110 end-to-end tests passing in the
  installed Chrome, 25 skipped by viewport design; committed locally as `172c8bb`.
