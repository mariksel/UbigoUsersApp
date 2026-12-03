# I03-E05-004 — End-to-end test for cart

| Field | Value |
| --- | --- |
| ID | `I03-E05-004` |
| Parent | [I03-E05 — Cart](I03-E05-cart-backlog.md) |
| Status | Proposed |
| Priority | High |
| Evidence | Approved; Planned |
| Created | 2026-12-03 |
| Last updated | 2026-12-03 |
| Completed | Not completed |

## Scope

A Playwright test that walks through the cart requirements against the fakes, starting from reset
demo data, in Chromium at the phone, tablet and desktop sizes (FND-32).

## Acceptance criteria

- Each requirement in the cart section is covered by a step of the test.
- The test passes at the phone, tablet and desktop sizes and runs in `npm run check`.

## Dependencies

- [I03-E05-002 — Add items to a one-restaurant cart](I03-E05-002-add-items-to-a-one-restaurant-cart.md)
- [I03-E05-003 — Change quantities and add a note](I03-E05-003-change-quantities-and-add-a-note.md)

## Sources and evidence

- [Project foundation: FND-32](../../../design/decisions/project-foundation.md#fnd-32--supported-browsers-and-devices-for-now)
- [Requirements: Cart](../../../design/requirements.md#cart)

## Status history

- 2026-12-03 — Created as Proposed.
