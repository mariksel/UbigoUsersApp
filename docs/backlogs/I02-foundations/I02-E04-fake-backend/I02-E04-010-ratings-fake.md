# I02-E04-010 — Ratings fake

| Field | Value |
| --- | --- |
| ID | `I02-E04-010` |
| Parent | [I02-E04 — Fake backend](I02-E04-fake-backend-backlog.md) |
| Status | Done |
| Priority | High |
| Evidence | Approved; Implemented |
| Created | 2026-12-03 |
| Last updated | 2026-12-04 |
| Completed | 2026-12-04 |

## Scope

The ratings port and its fake: rate a delivered order once, with 1 to 5 stars for the food and
1 to 5 for the delivery and an optional comment. Each food score feeds the restaurant's public
rating (FND-37).

## Acceptance criteria

- Only a delivered order can be rated, and only once.
- Ratings survive a restart.
- A sent food score is added to the restaurant's tally in the fake backend, and the restaurant's
  average and number of ratings then include it with the seeded ratings (FND-37).

## Dependencies

- [I02-E04-008 — Orders fake with accept, decline, cancel and progress](I02-E04-008-orders-fake.md)
- [I02-E04-007 — Restaurants and menus fake](I02-E04-007-restaurants-and-menus-fake.md)

## Sources and evidence

- [Project foundation: FND-7](../../../design/decisions/project-foundation.md#fnd-7--first-release-scope)
- [Project foundation: FND-37](../../../design/decisions/project-foundation.md#fnd-37--public-restaurant-ratings)
- [Requirements: After delivery](../../../design/requirements.md#after-delivery)
- [Module: ratings](../../../design/modules/ratings.md)
- [Fake backend: sample data](../../../design/integrations/fake-backend.md#sample-data)

## Status history

- 2026-12-03 — Created as Proposed.
- 2026-12-03 — Now depends on I02-E04-007: a sent food score goes to the restaurants fake's
  tally through the Ratings ──> Restaurants edge (FND-37).
- 2026-12-03 — In Progress. The code is built: `FakeRatingsApi` in `src/infrastructure/ratings/`,
  feeding the tally that the Restaurants fake owns through the Ratings ──> Restaurants edge, a
  builder's call pending the I02 stage gate. Not Done: the coordinator marks it Done once the full
  `npm run check` passes for the I02 stage gate.
- 2026-12-04 — Done; I02 stage gate passed (FND-53).
  The Ratings ──> Restaurants edge is approved as built.
