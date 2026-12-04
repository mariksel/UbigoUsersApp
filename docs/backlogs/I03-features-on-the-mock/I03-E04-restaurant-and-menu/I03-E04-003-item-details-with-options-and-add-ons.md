# I03-E04-003 — Item details with options and add-ons

| Field | Value |
| --- | --- |
| ID | `I03-E04-003` |
| Parent | [I03-E04 — Restaurant and menu](I03-E04-restaurant-and-menu-backlog.md) |
| Status | Proposed |
| Priority | High |
| Evidence | Approved; Planned |
| Created | 2026-12-03 |
| Last updated | 2026-12-04 |
| Completed | Not completed |

## Scope

Item details with a larger photo, required options and optional add-ons, quantity, and a price
that updates as the customer chooses.

Item details show the dish's dietary tags (FND-84), and alcohol and tobacco show the 18+ mark
(FND-87); the 18+ confirmation is built in I03-E24-004.

## Acceptance criteria

- The price updates with each option, add-on and quantity.
- Add to cart stays disabled until every required option is chosen.
- An unavailable item cannot be added.
- Item details show the dietary tags (FND-84), and alcohol and tobacco show the 18+ mark (FND-87).
- Loading and error states are shown, and empty states where a list can be empty; when a call
  fails, as the fake's "fail the next call" switch makes it, the customer is told and can try again
  (FND-54).
- The screens work at the phone and tablet sizes, meet WCAG 2.2 AA, give every control an
  accessible name (REQ-PLAT-13), and take their words from the text catalogue.

## Dependencies

- [I03-E04-002 — Restaurant page and menu by category](I03-E04-002-restaurant-page-and-menu-by-category.md)
- [I02-E08-002 — Shops catalogue: kinds, packs, 18+, over the counter, dietary tags and price levels](../../I02-foundations/I02-E08-fakes-for-the-extended-features/I02-E08-002-shops-catalogue.md)

## Sources and evidence

- [Project foundation: FND-7](../../../design/decisions/project-foundation.md#fnd-7--first-release-scope)
- [Project foundation: FND-54](../../../design/decisions/project-foundation.md#fnd-54--the-finished-app-has-more-features-all-production-ready)
- [Project foundation: FND-84](../../../design/decisions/project-foundation.md#fnd-84--dietary-tags-on-dishes)
- [Project foundation: FND-87](../../../design/decisions/project-foundation.md#fnd-87--age-restricted-products)
- [Requirements: Restaurant and menu](../../../design/requirements.md#restaurant-and-menu)
- [Requirements: Platforms and layout](../../../design/requirements.md#platforms-and-layout)

## Status history

- 2026-12-03 — Created as Proposed.
- 2026-12-04 — Scope updated for FND-54, FND-84 and FND-87 (FND-98).
