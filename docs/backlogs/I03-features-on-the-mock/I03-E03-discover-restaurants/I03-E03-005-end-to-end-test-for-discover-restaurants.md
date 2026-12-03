# I03-E03-005 — End-to-end test for discover restaurants

| Field | Value |
| --- | --- |
| ID | `I03-E03-005` |
| Parent | [I03-E03 — Discover restaurants](I03-E03-discover-restaurants-backlog.md) |
| Status | Proposed |
| Priority | High |
| Evidence | Approved; Planned |
| Created | 2026-12-03 |
| Last updated | 2026-12-03 |
| Completed | Not completed |

## Scope

A Playwright test that walks through the discover restaurants requirements against the fakes,
starting from reset demo data, in Chromium at the phone, tablet and desktop sizes (FND-32).

## Acceptance criteria

- Each requirement in the discover restaurants section is covered by a step of the test.
- The test passes at the phone, tablet and desktop sizes and runs in `npm run check`.

## Dependencies

- [I03-E03-002 — Restaurants that deliver to the address](I03-E03-002-restaurants-that-deliver-to-the-address.md)
- [I03-E03-003 — Search restaurants and dishes](I03-E03-003-search-restaurants-and-dishes.md)
- [I03-E03-004 — Browse by category](I03-E03-004-browse-by-category.md)

## Sources and evidence

- [Project foundation: FND-32](../../../design/decisions/project-foundation.md#fnd-32--supported-browsers-and-devices-for-now)
- [Requirements: Discover restaurants](../../../design/requirements.md#discover-restaurants)

## Status history

- 2026-12-03 — Created as Proposed.
