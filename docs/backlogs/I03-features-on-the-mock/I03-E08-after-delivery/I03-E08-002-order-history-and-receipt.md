# I03-E08-002 — Order history and receipt

| Field | Value |
| --- | --- |
| ID | `I03-E08-002` |
| Parent | [I03-E08 — After delivery](I03-E08-after-delivery-backlog.md) |
| Status | Proposed |
| Priority | High |
| Evidence | Approved; Planned |
| Created | 2026-12-03 |
| Last updated | 2026-12-03 |
| Completed | Not completed |

## Scope

The order history, active orders first, then past ones newest first, and a receipt for each past
order (FND-8).

## Acceptance criteria

- The history lists orders in the order the requirements give.
- The receipt shows every field the requirements list, with "Paid in cash".

## Dependencies

- [I03-E08-001 — Design the after delivery screens](I03-E08-001-design-the-after-delivery-screens.md)
- [I02-E04-008 — Orders fake with accept, decline, cancel and progress](../../I02-foundations/I02-E04-fake-backend/I02-E04-008-orders-fake.md)

## Sources and evidence

- [Project foundation: FND-7](../../../design/decisions/project-foundation.md#fnd-7--first-release-scope)
- [Project foundation: FND-8](../../../design/decisions/project-foundation.md#fnd-8--payment)
- [Project foundation: FND-11](../../../design/decisions/project-foundation.md#fnd-11--launch-market)
- [Requirements: After delivery](../../../design/requirements.md#after-delivery)

## Status history

- 2026-12-03 — Created as Proposed.
