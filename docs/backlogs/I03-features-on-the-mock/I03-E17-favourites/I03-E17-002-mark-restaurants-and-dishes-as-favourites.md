# I03-E17-002 — Mark restaurants and dishes as favourites

| Field | Value |
| --- | --- |
| ID | `I03-E17-002` |
| Parent | [I03-E17 — Favourites](I03-E17-favourites-backlog.md) |
| Status | Proposed |
| Priority | High |
| Evidence | Approved; Planned |
| Created | 2026-12-04 |
| Last updated | 2026-12-04 |
| Completed | Not completed |

## Scope

A heart marks a restaurant or a dish as a favourite, and pressing it again removes it (FND-76).

Favourites need sign-in, although browsing does not (FND-14). Any restaurant, shop (Ubigo's store
included), dish or product can be a favourite (FND-100).

## Acceptance criteria

- Restaurants and dishes show a heart that marks and unmarks them as favourites.
- A guest who taps the heart is asked to sign in (FND-100, answering U174).
- Any restaurant, shop (Ubigo's store included), dish or product can be marked as a favourite
  (FND-100, answering U174).
- The heart's state is announced to a screen reader, and favourites survive a restart.
- Loading and error states are shown, and empty states where a list can be empty; when a call
  fails, as the fake's "fail the next call" switch makes it, the customer is told and can try
  again.
- The screens work at the phone and tablet sizes, meet WCAG 2.2 AA, give every control an
  accessible name (REQ-PLAT-13), and take their words from the text catalogue.

## Dependencies

- [I03-E17-001 — Design the favourites screens](I03-E17-001-design-the-favourites-screens.md)
- [I03-E03-002 — Restaurants that deliver to the address](../I03-E03-discover-restaurants/I03-E03-002-restaurants-that-deliver-to-the-address.md)
- [I03-E04-002 — Restaurant page and menu by category](../I03-E04-restaurant-and-menu/I03-E04-002-restaurant-page-and-menu-by-category.md)
- [I02-E08-019 — Favourites](../../I02-foundations/I02-E08-fakes-for-the-extended-features/I02-E08-019-favourites.md)

## Sources and evidence

- [Project foundation: FND-76](../../../design/decisions/project-foundation.md#fnd-76--favourite-restaurants-and-dishes)
- [Project foundation: FND-14](../../../design/decisions/project-foundation.md#fnd-14--when-sign-in-is-required)
- [Project foundation: FND-54](../../../design/decisions/project-foundation.md#fnd-54--the-finished-app-has-more-features-all-production-ready)
- [Project foundation: FND-100](../../../design/decisions/project-foundation.md#fnd-100--rules-the-extended-features-need)
- [Requirements: Platforms and layout](../../../design/requirements.md#platforms-and-layout)
- [Restaurants module](../../../design/modules/restaurants.md)

## Status history

- 2026-12-04 — Created as Proposed.
- 2026-12-04 — Question answered by FND-100 (U174); criteria updated.
