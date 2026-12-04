# I03-E17-003 — Favourites in the profile and on Home

| Field | Value |
| --- | --- |
| ID | `I03-E17-003` |
| Parent | [I03-E17 — Favourites](I03-E17-favourites-backlog.md) |
| Status | Proposed |
| Priority | High |
| Evidence | Approved; Planned |
| Created | 2026-12-04 |
| Last updated | 2026-12-04 |
| Completed | Not completed |

## Scope

The favourite restaurants and dishes appear in a list in the profile and in a row on Home (FND-76).

A favourite that is closed or out of range stays listed, greyed, with the reason (FND-100).

## Acceptance criteria

- The profile lists the favourite restaurants and dishes, and opening one opens that restaurant or
  dish.
- Home shows a row of the favourites.
- A favourite that is closed, or out of range of the current address, stays listed, greyed, with
  the reason (FND-100, answering U174).
- With no favourites, the profile list shows its empty state.
- Loading and error states are shown, and empty states where a list can be empty; when a call
  fails, as the fake's "fail the next call" switch makes it, the customer is told and can try
  again.
- The screens work at the phone and tablet sizes, meet WCAG 2.2 AA, give every control an
  accessible name (REQ-PLAT-13), and take their words from the text catalogue.

## Dependencies

- [I03-E17-002 — Mark restaurants and dishes as favourites](I03-E17-002-mark-restaurants-and-dishes-as-favourites.md)
- [I03-E09-003 — Profile menu and settings](../I03-E09-profile/I03-E09-003-profile-menu-and-settings.md)

## Sources and evidence

- [Project foundation: FND-76](../../../design/decisions/project-foundation.md#fnd-76--favourite-restaurants-and-dishes)
- [Project foundation: FND-54](../../../design/decisions/project-foundation.md#fnd-54--the-finished-app-has-more-features-all-production-ready)
- [Project foundation: FND-100](../../../design/decisions/project-foundation.md#fnd-100--rules-the-extended-features-need)
- [Requirements: Platforms and layout](../../../design/requirements.md#platforms-and-layout)
- [Restaurants module](../../../design/modules/restaurants.md)

## Status history

- 2026-12-04 — Created as Proposed.
- 2026-12-04 — Question answered by FND-100 (U174); criteria updated.
