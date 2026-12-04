# I02-E04-007 — Restaurants and menus fake

| Field | Value |
| --- | --- |
| ID | `I02-E04-007` |
| Parent | [I02-E04 — Fake backend](I02-E04-fake-backend-backlog.md) |
| Status | Done |
| Priority | High |
| Evidence | Approved; Implemented |
| Created | 2026-12-03 |
| Last updated | 2026-12-04 |
| Completed | 2026-12-04 |

## Scope

The restaurants port and its fake: restaurants that deliver to an address, search, categories,
open or closed on the simulated clock, delivery fee and time, the public rating (FND-37), the
restaurant page, menus, items, options and add-ons.

## Acceptance criteria

- Only restaurants that deliver to the address's position are returned, using System's
  straight-line distance; Restaurants does not use Addresses or Maps.
- Open or closed follows the opening hours on the simulated clock.
- Search matches restaurants and dishes by name.
- The delivery fee is the restaurant's base fee up to 2 km plus a charge for each started
  kilometre after that, so the mockups' fees hold at the demo address (FND-44).
- Each restaurant's rating is its average food score, to one decimal, and its number of ratings,
  worked out from the seeded ratings and the food scores customers send (FND-37).

## Dependencies

- [I02-E04-002 — Simulated clock and speed](I02-E04-002-simulated-clock-and-speed.md)
- [I02-E04-003 — Sample data](I02-E04-003-sample-data.md)

## Sources and evidence

- [Project foundation: FND-7](../../../design/decisions/project-foundation.md#fnd-7--first-release-scope)
- [Project foundation: P-1](../../../design/decisions/project-foundation.md#p-1--customer-journey-for-the-first-release)
- [Project foundation: FND-37](../../../design/decisions/project-foundation.md#fnd-37--public-restaurant-ratings)
- [Project foundation: FND-44](../../../design/decisions/project-foundation.md#fnd-44--builders-proposals-approved-at-the-i01-gate)
- [Requirements: Discover restaurants](../../../design/requirements.md#discover-restaurants)
- [Requirements: Restaurant and menu](../../../design/requirements.md#restaurant-and-menu)
- [Module: restaurants](../../../design/modules/restaurants.md)
- [Fake backend: sample data](../../../design/integrations/fake-backend.md#sample-data)

## Status history

- 2026-12-03 — Created as Proposed.
- 2026-12-03 — Dependency on I02-E04-010 removed to break a cycle (007, 010, 008); ratings now
  feed this fake's tally through the Ratings ──> Restaurants edge.
- 2026-12-03 — In Progress. The code is built: `FakeRestaurantsApi` and `FakeRatingTallies` in
  `src/infrastructure/restaurants/`. The delivery time uses the straight-line ride, a builder's
  call pending the I02 stage gate (restaurants page). Not Done: the coordinator marks it Done once
  the full `npm run check` passes for the I02 stage gate.
- 2026-12-04 — Done; I02 stage gate passed (FND-53).
  The straight-line delivery time before ordering is approved as built.
