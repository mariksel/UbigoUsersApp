# I03-E07-004 — Driver on the map and arrival time

| Field | Value |
| --- | --- |
| ID | `I03-E07-004` |
| Parent | [I03-E07 — Order tracking](I03-E07-order-tracking-backlog.md) |
| Status | Proposed |
| Priority | High |
| Evidence | Approved; Planned |
| Created | 2026-12-03 |
| Last updated | 2026-12-03 |
| Completed | Not completed |

## Scope

While the order is on the way, the synthetic map shows the driver's live position and the delivery
address, with an estimated arrival time that updates (FND-25).

## Acceptance criteria

- The driver moves on the map while the order is on the way.
- The arrival time updates as the driver moves.

## Dependencies

- [I03-E07-002 — Order status from waiting to delivered](I03-E07-002-order-status-from-waiting-to-delivered.md)
- [I02-E04-009 — Tracking fake with driver movement](../../I02-foundations/I02-E04-fake-backend/I02-E04-009-tracking-fake-with-driver-movement.md)

## Sources and evidence

- [Project foundation: FND-7](../../../design/decisions/project-foundation.md#fnd-7--first-release-scope)
- [Project foundation: FND-25](../../../design/decisions/project-foundation.md#fnd-25--maps)
- [Requirements: Order tracking](../../../design/requirements.md#order-tracking)

## Status history

- 2026-12-03 — Created as Proposed.
