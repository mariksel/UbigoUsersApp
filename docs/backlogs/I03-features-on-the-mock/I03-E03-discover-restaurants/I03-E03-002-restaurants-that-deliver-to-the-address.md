# I03-E03-002 — Restaurants that deliver to the address

| Field | Value |
| --- | --- |
| ID | `I03-E03-002` |
| Parent | [I03-E03 — Discover restaurants](I03-E03-discover-restaurants-backlog.md) |
| Status | Proposed |
| Priority | High |
| Evidence | Approved; Planned |
| Created | 2026-12-03 |
| Last updated | 2026-12-04 |
| Completed | Not completed |

## Scope

The home screen lists the restaurants that deliver to the current address, with open or closed,
delivery fee in ALL, estimated time and the public rating (FND-37); closed ones come last.

Shops that deliver to the address are listed too, with Ubigo's own store, browsed like any shop
(FND-86, FND-97), shown as I03-E24-001 settles with the user.

## Acceptance criteria

- Only restaurants and shops that deliver to the current address are listed, Ubigo's own store
  among them (FND-86, FND-97).
- Each shows the details the requirements list; closed ones show when they open.
- Each card shows the restaurant's average food score, to one decimal, and its number of
  ratings (REQ-DISC-8).
- With no restaurant for the address, the screen offers to change it.
- Loading and error states are shown, and empty states where a list can be empty; when a call
  fails, as the fake's "fail the next call" switch makes it, the customer is told and can try again
  (FND-54).
- The screens work at the phone and tablet sizes, meet WCAG 2.2 AA, give every control an
  accessible name (REQ-PLAT-13), and take their words from the text catalogue.

## Dependencies

- [I03-E03-001 — Design the discover restaurants screens](I03-E03-001-design-the-discover-restaurants-screens.md)
- [I02-E04-007 — Restaurants and menus fake](../../I02-foundations/I02-E04-fake-backend/I02-E04-007-restaurants-and-menus-fake.md)
- [I03-E02-004 — Choose the current delivery address](../I03-E02-delivery-address/I03-E02-004-choose-the-current-delivery-address.md)
- [I02-E08-002 — Shops catalogue: kinds, packs, 18+, over the counter, dietary tags and price levels](../../I02-foundations/I02-E08-fakes-for-the-extended-features/I02-E08-002-shops-catalogue.md)
- [I02-E08-004 — Ubigo warehouses and products](../../I02-foundations/I02-E08-fakes-for-the-extended-features/I02-E08-004-ubigo-warehouses-and-products.md)

## Sources and evidence

- [Project foundation: FND-7](../../../design/decisions/project-foundation.md#fnd-7--first-release-scope)
- [Project foundation: FND-11](../../../design/decisions/project-foundation.md#fnd-11--launch-market)
- [Project foundation: FND-37](../../../design/decisions/project-foundation.md#fnd-37--public-restaurant-ratings)
- [Project foundation: FND-54](../../../design/decisions/project-foundation.md#fnd-54--the-finished-app-has-more-features-all-production-ready)
- [Project foundation: FND-86](../../../design/decisions/project-foundation.md#fnd-86--a-marketplace-of-any-kind-of-shop)
- [Project foundation: FND-97](../../../design/decisions/project-foundation.md#fnd-97--ubigos-own-products-from-its-warehouse)
- [Requirements: Discover restaurants](../../../design/requirements.md#discover-restaurants)
- [Requirements: Platforms and layout](../../../design/requirements.md#platforms-and-layout)

## Status history

- 2026-12-03 — Created as Proposed.
- 2026-12-04 — Scope updated for FND-54, FND-86 and FND-97 (FND-98).
