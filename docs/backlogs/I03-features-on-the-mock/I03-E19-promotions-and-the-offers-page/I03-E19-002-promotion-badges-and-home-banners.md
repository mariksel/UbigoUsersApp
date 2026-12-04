# I03-E19-002 — Promotion badges and Home banners

| Field | Value |
| --- | --- |
| ID | `I03-E19-002` |
| Parent | [I03-E19 — Promotions and the Offers page](I03-E19-promotions-and-the-offers-page-backlog.md) |
| Status | Proposed |
| Priority | High |
| Evidence | Approved; Planned |
| Created | 2026-12-04 |
| Last updated | 2026-12-04 |
| Completed | Not completed |

## Scope

Promotions are shown as badges on restaurant cards and menu items and as banners at the top of Home
(FND-72).

## Acceptance criteria

- A current promotion shows as a badge on the restaurant cards and menu items it applies to.
- Current promotions show as banners at the top of Home.
- A promotion that has ended shows nowhere.
- Loading and error states are shown, and empty states where a list can be empty; when a call
  fails, as the fake's "fail the next call" switch makes it, the customer is told and can try
  again.
- The screens work at the phone and tablet sizes, meet WCAG 2.2 AA, give every control an
  accessible name (REQ-PLAT-13), and take their words from the text catalogue.

## Dependencies

- [I03-E19-001 — Design the promotions and Offers page screens](I03-E19-001-design-the-promotions-and-offers-page-screens.md)
- [I03-E03-002 — Restaurants that deliver to the address](../I03-E03-discover-restaurants/I03-E03-002-restaurants-that-deliver-to-the-address.md)
- [I03-E04-002 — Restaurant page and menu by category](../I03-E04-restaurant-and-menu/I03-E04-002-restaurant-page-and-menu-by-category.md)
- [I02-E08-006 — Promotions engine](../../I02-foundations/I02-E08-fakes-for-the-extended-features/I02-E08-006-promotions-engine.md)

## Sources and evidence

- [Project foundation: FND-72](../../../design/decisions/project-foundation.md#fnd-72--where-promotions-are-shown)
- [Project foundation: FND-65](../../../design/decisions/project-foundation.md#fnd-65--kinds-of-promotions-and-earned-credits)
- [Project foundation: FND-54](../../../design/decisions/project-foundation.md#fnd-54--the-finished-app-has-more-features-all-production-ready)
- [Requirements: Platforms and layout](../../../design/requirements.md#platforms-and-layout)
- [Restaurants module](../../../design/modules/restaurants.md)

## Status history

- 2026-12-04 — Created as Proposed.
