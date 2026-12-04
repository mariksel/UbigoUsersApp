# I03-E16-005 — End-to-end test for group orders

| Field | Value |
| --- | --- |
| ID | `I03-E16-005` |
| Parent | [I03-E16 — Group orders](I03-E16-group-orders-backlog.md) |
| Status | Proposed |
| Priority | High |
| Evidence | Approved; Planned |
| Created | 2026-12-04 |
| Last updated | 2026-12-04 |
| Completed | Not completed |

## Scope

A Playwright test that walks through the group orders items against the fakes, starting from reset
demo data, in Chromium at the phone, tablet and desktop sizes (FND-32, FND-94).

## Acceptance criteria

- Each acceptance criterion of the epic's use-case items is covered by a step of the test,
  including the refusals, error states and empty states.
- The test passes at the phone, tablet and desktop sizes and runs in `npm run check`.

## Dependencies

- [I03-E16-002 — Start a group order and share its link](I03-E16-002-start-a-group-order-and-share-its-link.md)
- [I03-E16-003 — Join a group order and add your items](I03-E16-003-join-a-group-order-and-add-your-items.md)
- [I03-E16-004 — The host places and pays for the group order](I03-E16-004-the-host-places-and-pays-for-the-group-order.md)

## Sources and evidence

- [Project foundation: FND-32](../../../design/decisions/project-foundation.md#fnd-32--supported-browsers-and-devices-for-now)
- [Project foundation: FND-94](../../../design/decisions/project-foundation.md#fnd-94--the-software-must-be-developable-in-the-devbox-environment)
- [Project foundation: FND-54](../../../design/decisions/project-foundation.md#fnd-54--the-finished-app-has-more-features-all-production-ready)

## Status history

- 2026-12-04 — Created as Proposed.
