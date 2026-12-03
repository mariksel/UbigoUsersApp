# I03-E11-002 — Order and chat banners

| Field | Value |
| --- | --- |
| ID | `I03-E11-002` |
| Parent | [I03-E11 — Notifications](I03-E11-notifications-backlog.md) |
| Status | Proposed |
| Priority | High |
| Evidence | Approved; Planned |
| Created | 2026-12-03 |
| Last updated | 2026-12-03 |
| Completed | Not completed |

## Scope

Show a banner when an order is accepted, declined, on the way or delivered, and when support
replies; tapping it opens the order or the chat (FND-27). Each one is also added to the
notifications list ([I03-E11-005](I03-E11-005-notifications-list-behind-the-bell.md), FND-40).

## Acceptance criteria

- Each event the requirements list raises a banner.
- Tapping a banner opens the order or the chat it is about.

## Dependencies

- [I03-E11-001 — Design the notifications screens](I03-E11-001-design-the-notifications-screens.md)
- [I02-E04-012 — Notifications as in-app banners](../../I02-foundations/I02-E04-fake-backend/I02-E04-012-notifications-as-in-app-banners.md)
- [I03-E07-002 — Order status from waiting to delivered](../I03-E07-order-tracking/I03-E07-002-order-status-from-waiting-to-delivered.md)
- [I03-E10-002 — Chat with support](../I03-E10-support-chat/I03-E10-002-chat-with-support.md)

## Sources and evidence

- [Project foundation: FND-15](../../../design/decisions/project-foundation.md#fnd-15--restaurant-accepts-or-declines)
- [Project foundation: FND-27](../../../design/decisions/project-foundation.md#fnd-27--outside-services-are-fakes-for-now)
- [Requirements: Notifications](../../../design/requirements.md#notifications)

## Status history

- 2026-12-03 — Created as Proposed.
