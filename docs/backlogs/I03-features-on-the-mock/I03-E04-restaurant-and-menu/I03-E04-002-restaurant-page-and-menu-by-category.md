# I03-E04-002 — Restaurant page and menu by category

| Field | Value |
| --- | --- |
| ID | `I03-E04-002` |
| Parent | [I03-E04 — Restaurant and menu](I03-E04-restaurant-and-menu-backlog.md) |
| Status | Proposed |
| Priority | High |
| Evidence | Approved; Planned |
| Created | 2026-12-03 |
| Last updated | 2026-12-04 |
| Completed | Not completed |

## Scope

The restaurant page with its details, including the public rating (FND-37), and its menu grouped
by category, with jumping between categories.

Each dish shows its dietary tags (FND-84), which I03-E25-005 adds to the sample data and filters.

## Acceptance criteria

- The page shows the restaurant details the requirements list, with the average food score and
  the number of ratings (REQ-DISC-8).
- The menu is grouped by category, and choosing a category scrolls to it.
- Unavailable items are shown as unavailable.
- Each dish on the menu shows its dietary tags, from vegetarian, vegan, gluten-free, halal and
  spicy (FND-84).
- Loading and error states are shown, and empty states where a list can be empty; when a call
  fails, as the fake's "fail the next call" switch makes it, the customer is told and can try again
  (FND-54).
- The screens work at the phone and tablet sizes, meet WCAG 2.2 AA, give every control an
  accessible name (REQ-PLAT-13), and take their words from the text catalogue.

## Dependencies

- [I03-E04-001 — Design the restaurant and menu screens](I03-E04-001-design-the-restaurant-and-menu-screens.md)
- [I02-E04-007 — Restaurants and menus fake](../../I02-foundations/I02-E04-fake-backend/I02-E04-007-restaurants-and-menus-fake.md)
- [I02-E08-002 — Shops catalogue: kinds, packs, 18+, over the counter, dietary tags and price levels](../../I02-foundations/I02-E08-fakes-for-the-extended-features/I02-E08-002-shops-catalogue.md)

## Sources and evidence

- [Project foundation: FND-7](../../../design/decisions/project-foundation.md#fnd-7--first-release-scope)
- [Project foundation: FND-11](../../../design/decisions/project-foundation.md#fnd-11--launch-market)
- [Project foundation: FND-37](../../../design/decisions/project-foundation.md#fnd-37--public-restaurant-ratings)
- [Project foundation: FND-54](../../../design/decisions/project-foundation.md#fnd-54--the-finished-app-has-more-features-all-production-ready)
- [Project foundation: FND-84](../../../design/decisions/project-foundation.md#fnd-84--dietary-tags-on-dishes)
- [Requirements: Discover restaurants](../../../design/requirements.md#discover-restaurants)
- [Requirements: Restaurant and menu](../../../design/requirements.md#restaurant-and-menu)
- [Requirements: Platforms and layout](../../../design/requirements.md#platforms-and-layout)

## Status history

- 2026-12-03 — Created as Proposed.
- 2026-12-04 — Scope updated for FND-54 and FND-84 (FND-98).
