# I03-E07-005 — End-to-end test for order tracking

| Field | Value |
| --- | --- |
| ID | `I03-E07-005` |
| Parent | [I03-E07 — Order tracking](I03-E07-order-tracking-backlog.md) |
| Status | Proposed |
| Priority | High |
| Evidence | Approved; Planned |
| Created | 2026-12-03 |
| Last updated | 2026-12-03 |
| Completed | Not completed |

## Scope

A Playwright test that walks through the order tracking requirements against the fakes, starting
from reset demo data, in Chromium at the phone, tablet and desktop sizes (FND-32).

## Acceptance criteria

- Each requirement in the order tracking section is covered by a step of the test.
- The test passes at the phone, tablet and desktop sizes and runs in `npm run check`.

## Dependencies

- [I03-E07-002 — Order status from waiting to delivered](I03-E07-002-order-status-from-waiting-to-delivered.md)
- [I03-E07-003 — Cancel while waiting and get help](I03-E07-003-cancel-while-waiting-and-get-help.md)
- [I03-E07-004 — Driver on the map and arrival time](I03-E07-004-driver-on-the-map-and-arrival-time.md)

## Sources and evidence

- [Project foundation: FND-32](../../../design/decisions/project-foundation.md#fnd-32--supported-browsers-and-devices-for-now)
- [Requirements: Order tracking](../../../design/requirements.md#order-tracking)

## Status history

- 2026-12-03 — Created as Proposed.
