# I03-E07-002 — Order status from waiting to delivered

| Field | Value |
| --- | --- |
| ID | `I03-E07-002` |
| Parent | [I03-E07 — Order tracking](I03-E07-order-tracking-backlog.md) |
| Status | Proposed |
| Priority | High |
| Evidence | Approved; Planned |
| Created | 2026-12-03 |
| Last updated | 2026-12-03 |
| Completed | Not completed |

## Scope

The tracking screen shows the order waiting for the restaurant, then accepted with the preparation
time or declined with a reason, and each later status with its time, the items, total and amount
to pay in cash (FND-15).

## Acceptance criteria

- Each customer-facing status on the requirements page is shown with its time.
- A decline shows the reason.
- Active orders can be reopened from the home screen and the order history.

## Dependencies

- [I03-E07-001 — Design the order tracking screens](I03-E07-001-design-the-order-tracking-screens.md)
- [I02-E04-008 — Orders fake with accept, decline, cancel and progress](../../I02-foundations/I02-E04-fake-backend/I02-E04-008-orders-fake.md)

## Sources and evidence

- [Project foundation: FND-8](../../../design/decisions/project-foundation.md#fnd-8--payment)
- [Project foundation: FND-15](../../../design/decisions/project-foundation.md#fnd-15--restaurant-accepts-or-declines)
- [Requirements: Order tracking](../../../design/requirements.md#order-tracking)

## Status history

- 2026-12-03 — Created as Proposed.
