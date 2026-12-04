# I03-E03-003 — Search restaurants and dishes

| Field | Value |
| --- | --- |
| ID | `I03-E03-003` |
| Parent | [I03-E03 — Discover restaurants](I03-E03-discover-restaurants-backlog.md) |
| Status | Proposed |
| Priority | High |
| Evidence | Approved; Planned |
| Created | 2026-12-03 |
| Last updated | 2026-12-04 |
| Completed | Not completed |

## Scope

Search restaurants and dishes by name.

Shops are found by name too (FND-86).

## Acceptance criteria

- Matching restaurants, shops and dishes appear as the customer types (FND-86).
- No match shows an empty state.
- Search also finds shop products, as it finds dishes (FND-100, answering U179).
- Loading and error states are shown, and empty states where a list can be empty; when a call
  fails, as the fake's "fail the next call" switch makes it, the customer is told and can try again
  (FND-54).
- The screens work at the phone and tablet sizes, meet WCAG 2.2 AA, give every control an
  accessible name (REQ-PLAT-13), and take their words from the text catalogue.

## Dependencies

- [I03-E03-002 — Restaurants that deliver to the address](I03-E03-002-restaurants-that-deliver-to-the-address.md)
- [I02-E08-002 — Shops catalogue: kinds, packs, 18+, over the counter, dietary tags and price levels](../../I02-foundations/I02-E08-fakes-for-the-extended-features/I02-E08-002-shops-catalogue.md)

## Sources and evidence

- [Project foundation: FND-7](../../../design/decisions/project-foundation.md#fnd-7--first-release-scope)
- [Project foundation: FND-54](../../../design/decisions/project-foundation.md#fnd-54--the-finished-app-has-more-features-all-production-ready)
- [Project foundation: FND-86](../../../design/decisions/project-foundation.md#fnd-86--a-marketplace-of-any-kind-of-shop)
- [Project foundation: FND-100](../../../design/decisions/project-foundation.md#fnd-100--rules-the-extended-features-need)
- [Requirements: Discover restaurants](../../../design/requirements.md#discover-restaurants)
- [Requirements: Platforms and layout](../../../design/requirements.md#platforms-and-layout)

## Status history

- 2026-12-03 — Created as Proposed.
- 2026-12-04 — Scope updated for FND-54 and FND-86 (FND-98).
- 2026-12-04 — Question answered by FND-100 (U179); criteria updated.
