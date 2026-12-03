# I03-E08-005 — End-to-end test for after delivery

| Field | Value |
| --- | --- |
| ID | `I03-E08-005` |
| Parent | [I03-E08 — After delivery](I03-E08-after-delivery-backlog.md) |
| Status | Proposed |
| Priority | High |
| Evidence | Approved; Planned |
| Created | 2026-12-03 |
| Last updated | 2026-12-03 |
| Completed | Not completed |

## Scope

A Playwright test that walks through the after delivery requirements against the fakes, starting
from reset demo data, in Chromium at the phone, tablet and desktop sizes (FND-32).

## Acceptance criteria

- Each requirement in the after delivery section is covered by a step of the test.
- The test passes at the phone, tablet and desktop sizes and runs in `npm run check`.

## Dependencies

- [I03-E08-002 — Order history and receipt](I03-E08-002-order-history-and-receipt.md)
- [I03-E08-003 — Reorder](I03-E08-003-reorder.md)
- [I03-E08-004 — Rate an order](I03-E08-004-rate-an-order.md)

## Sources and evidence

- [Project foundation: FND-32](../../../design/decisions/project-foundation.md#fnd-32--supported-browsers-and-devices-for-now)
- [Requirements: After delivery](../../../design/requirements.md#after-delivery)

## Status history

- 2026-12-03 — Created as Proposed.
