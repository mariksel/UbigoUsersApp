# I03-E14-004 — End-to-end test for scheduled orders

| Field | Value |
| --- | --- |
| ID | `I03-E14-004` |
| Parent | [I03-E14 — Scheduled orders](I03-E14-scheduled-orders-backlog.md) |
| Status | Proposed |
| Priority | High |
| Evidence | Approved; Planned |
| Created | 2026-12-04 |
| Last updated | 2026-12-04 |
| Completed | Not completed |

## Scope

A Playwright test that walks through the scheduled orders items against the fakes, starting from
reset demo data, in Chromium at the phone, tablet and desktop sizes (FND-32, FND-94).

## Acceptance criteria

- Each acceptance criterion of the epic's use-case items is covered by a step of the test,
  including the refusals, error states and empty states.
- The test passes at the phone, tablet and desktop sizes and runs in `npm run check`.

## Dependencies

- [I03-E14-002 — Choose as soon as possible or a delivery slot](I03-E14-002-choose-as-soon-as-possible-or-a-delivery-slot.md)
- [I03-E14-003 — A scheduled order until the restaurant accepts it](I03-E14-003-a-scheduled-order-until-the-restaurant-accepts-it.md)

## Sources and evidence

- [Project foundation: FND-32](../../../design/decisions/project-foundation.md#fnd-32--supported-browsers-and-devices-for-now)
- [Project foundation: FND-94](../../../design/decisions/project-foundation.md#fnd-94--the-software-must-be-developable-in-the-devbox-environment)
- [Project foundation: FND-54](../../../design/decisions/project-foundation.md#fnd-54--the-finished-app-has-more-features-all-production-ready)

## Status history

- 2026-12-04 — Created as Proposed.
