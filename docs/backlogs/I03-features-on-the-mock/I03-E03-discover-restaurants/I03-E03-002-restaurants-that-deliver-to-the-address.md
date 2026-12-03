# I03-E03-002 — Restaurants that deliver to the address

| Field | Value |
| --- | --- |
| ID | `I03-E03-002` |
| Parent | [I03-E03 — Discover restaurants](I03-E03-discover-restaurants-backlog.md) |
| Status | Proposed |
| Priority | High |
| Evidence | Approved; Planned |
| Created | 2026-12-03 |
| Last updated | 2026-12-03 |
| Completed | Not completed |

## Scope

The home screen lists the restaurants that deliver to the current address, with open or closed,
delivery fee in ALL, estimated time and the public rating (FND-37); closed ones come last.

## Acceptance criteria

- Only restaurants that deliver to the current address are listed.
- Each shows the details the requirements list; closed ones show when they open.
- Each card shows the restaurant's average food score, to one decimal, and its number of
  ratings (REQ-DISC-8).
- With no restaurant for the address, the screen offers to change it.

## Dependencies

- [I03-E03-001 — Design the discover restaurants screens](I03-E03-001-design-the-discover-restaurants-screens.md)
- [I02-E04-007 — Restaurants and menus fake](../../I02-foundations/I02-E04-fake-backend/I02-E04-007-restaurants-and-menus-fake.md)
- [I03-E02-004 — Choose the current delivery address](../I03-E02-delivery-address/I03-E02-004-choose-the-current-delivery-address.md)

## Sources and evidence

- [Project foundation: FND-7](../../../design/decisions/project-foundation.md#fnd-7--first-release-scope)
- [Project foundation: FND-11](../../../design/decisions/project-foundation.md#fnd-11--launch-market)
- [Project foundation: FND-37](../../../design/decisions/project-foundation.md#fnd-37--public-restaurant-ratings)
- [Requirements: Discover restaurants](../../../design/requirements.md#discover-restaurants)

## Status history

- 2026-12-03 — Created as Proposed.
