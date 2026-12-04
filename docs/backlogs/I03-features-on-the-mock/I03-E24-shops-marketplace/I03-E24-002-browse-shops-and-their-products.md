# I03-E24-002 — Browse shops and their products

| Field | Value |
| --- | --- |
| ID | `I03-E24-002` |
| Parent | [I03-E24 — Shops marketplace](I03-E24-shops-marketplace-backlog.md) |
| Status | Proposed |
| Priority | High |
| Evidence | Approved; Planned |
| Created | 2026-12-04 |
| Last updated | 2026-12-04 |
| Completed | Not completed |

## Scope

Shops of any kind that deliver to the current address are listed besides restaurants, and each shop
page lists its products by category (FND-86). The rules decided in I03-E24-001 for how shops differ
from restaurants apply.

## Acceptance criteria

- Groceries, pharmacies, flowers and electronics shops from the sample data are listed besides the
  restaurants.
- A shop page lists its products, and a product can be put in the cart.
- Shops follow the rules for shops recorded in I03-E24-001.
- Loading and error states are shown, and empty states where a list can be empty; when a call
  fails, as the fake's "fail the next call" switch makes it, the customer is told and can try again
  (FND-54).
- The screens work at the phone and tablet sizes, meet WCAG 2.2 AA, give every control an
  accessible name (REQ-PLAT-13), and take their words from the text catalogue.

## Dependencies

- [I03-E24-001 — Design the shop screens](I03-E24-001-design-the-shop-screens.md)
- [I03-E03-002 — Restaurants that deliver to the address](../I03-E03-discover-restaurants/I03-E03-002-restaurants-that-deliver-to-the-address.md)
- [I03-E04-002 — Restaurant page and menu by category](../I03-E04-restaurant-and-menu/I03-E04-002-restaurant-page-and-menu-by-category.md)
- [I02-E08-002 — Shops catalogue: kinds, packs, 18+, over the counter, dietary tags and price levels](../../I02-foundations/I02-E08-fakes-for-the-extended-features/I02-E08-002-shops-catalogue.md)

## Sources and evidence

- [Project foundation: FND-86](../../../design/decisions/project-foundation.md#fnd-86--a-marketplace-of-any-kind-of-shop)
- [Project foundation: FND-54](../../../design/decisions/project-foundation.md#fnd-54--the-finished-app-has-more-features-all-production-ready)
- [Requirements: Platforms and layout](../../../design/requirements.md#platforms-and-layout)
- [Requirements: Shops](../../../design/requirements.md#shops)

## Status history

- 2026-12-04 — Created as Proposed.
