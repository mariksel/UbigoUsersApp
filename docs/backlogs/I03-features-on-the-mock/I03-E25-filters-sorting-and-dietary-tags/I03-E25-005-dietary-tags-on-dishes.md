# I03-E25-005 — Dietary tags on dishes

| Field | Value |
| --- | --- |
| ID | `I03-E25-005` |
| Parent | [I03-E25 — Filters, sorting and dietary tags](I03-E25-filters-sorting-and-dietary-tags-backlog.md) |
| Status | Proposed |
| Priority | High |
| Evidence | Approved; Planned |
| Created | 2026-12-04 |
| Last updated | 2026-12-04 |
| Completed | Not completed |

## Scope

Dishes carry the dietary tags vegetarian, vegan, gluten-free, halal and spicy, shown on the menu
and in the item details. Allergen lists and a personal allergen filter are not built (FND-84).

## Acceptance criteria

- A tagged dish shows its tags on the menu and in its details, with a text label a screen reader
  reads.
- Only the five tags exist, and no allergen list or allergen filter is shown.
- The screens work at the phone and tablet sizes, meet WCAG 2.2 AA, give every control an
  accessible name (REQ-PLAT-13), and take their words from the text catalogue.

## Dependencies

- [I03-E25-001 — Design the filter, sorting and dietary tag screens](I03-E25-001-design-the-filter-sorting-and-dietary-tag-screens.md)
- [I03-E04-003 — Item details with options and add-ons](../I03-E04-restaurant-and-menu/I03-E04-003-item-details-with-options-and-add-ons.md)
- [I02-E08-002 — Shops catalogue: kinds, packs, 18+, over the counter, dietary tags and price levels](../../I02-foundations/I02-E08-fakes-for-the-extended-features/I02-E08-002-shops-catalogue.md)

## Sources and evidence

- [Project foundation: FND-84](../../../design/decisions/project-foundation.md#fnd-84--dietary-tags-on-dishes)
- [Project foundation: FND-54](../../../design/decisions/project-foundation.md#fnd-54--the-finished-app-has-more-features-all-production-ready)
- [Requirements: Platforms and layout](../../../design/requirements.md#platforms-and-layout)
- [Requirements: Filters, sorting and dietary tags](../../../design/requirements.md#filters-sorting-and-dietary-tags)

## Status history

- 2026-12-04 — Created as Proposed.
