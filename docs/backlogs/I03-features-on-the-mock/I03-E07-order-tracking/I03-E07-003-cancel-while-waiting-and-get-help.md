# I03-E07-003 — Cancel while waiting and get help

| Field | Value |
| --- | --- |
| ID | `I03-E07-003` |
| Parent | [I03-E07 — Order tracking](I03-E07-order-tracking-backlog.md) |
| Status | Proposed |
| Priority | High |
| Evidence | Approved; Planned |
| Created | 2026-12-03 |
| Last updated | 2026-12-03 |
| Completed | Not completed |

## Scope

Cancel the order after confirming while it waits for the restaurant; after acceptance there is no
cancel button and the screen points to support chat (FND-16, FND-17).

## Acceptance criteria

- Cancel is offered only while the order waits, and asks to confirm.
- After acceptance the screen offers support chat about the order instead.
- There are no call buttons or driver or restaurant contact.

## Dependencies

- [I03-E07-002 — Order status from waiting to delivered](I03-E07-002-order-status-from-waiting-to-delivered.md)

## Sources and evidence

- [Project foundation: FND-16](../../../design/decisions/project-foundation.md#fnd-16--customer-cancellation)
- [Project foundation: FND-17](../../../design/decisions/project-foundation.md#fnd-17--contact-and-support)
- [Requirements: Order tracking](../../../design/requirements.md#order-tracking)

## Status history

- 2026-12-03 — Created as Proposed.
