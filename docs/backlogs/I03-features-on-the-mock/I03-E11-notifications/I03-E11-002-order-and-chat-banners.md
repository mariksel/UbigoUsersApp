# I03-E11-002 — Order and chat banners

| Field | Value |
| --- | --- |
| ID | `I03-E11-002` |
| Parent | [I03-E11 — Notifications](I03-E11-notifications-backlog.md) |
| Status | Proposed |
| Priority | High |
| Evidence | Approved; Planned |
| Created | 2026-12-03 |
| Last updated | 2026-12-04 |
| Completed | Not completed |

## Scope

Show a banner when an order is accepted, declined, on the way or delivered, and when support
replies; tapping it opens the order or the chat (FND-27). Each one is also added to the
notifications list ([I03-E11-005](I03-E11-005-notifications-list-behind-the-bell.md), FND-40).

## Acceptance criteria

- Each event the requirements list raises a banner.
- Notifications learns the events of Problem Reports, Group Orders, Credits and Membership through
  their ports, the edges the user approved (FND-99, answering U199).
- Tapping a banner opens the order or the chat it is about.
- With several orders in progress, each banner opens the order it is about (FND-64).
- Loading and error states are shown, and empty states where a list can be empty; when a call
  fails, as the fake's "fail the next call" switch makes it, the customer is told and can try again
  (FND-54).
- The screens work at the phone and tablet sizes, meet WCAG 2.2 AA, give every control an
  accessible name (REQ-PLAT-13), and take their words from the text catalogue.

## Dependencies

- [I03-E11-001 — Design the notifications screens](I03-E11-001-design-the-notifications-screens.md)
- [I02-E04-012 — Notifications as in-app banners](../../I02-foundations/I02-E04-fake-backend/I02-E04-012-notifications-as-in-app-banners.md)
- [I03-E07-002 — Order status from waiting to delivered](../I03-E07-order-tracking/I03-E07-002-order-status-from-waiting-to-delivered.md)
- [I03-E10-002 — Chat with support](../I03-E10-support-chat/I03-E10-002-chat-with-support.md)

## Sources and evidence

- [Project foundation: FND-15](../../../design/decisions/project-foundation.md#fnd-15--restaurant-accepts-or-declines)
- [Project foundation: FND-27](../../../design/decisions/project-foundation.md#fnd-27--outside-services-are-fakes-for-now)
- [Project foundation: FND-54](../../../design/decisions/project-foundation.md#fnd-54--the-finished-app-has-more-features-all-production-ready)
- [Project foundation: FND-64](../../../design/decisions/project-foundation.md#fnd-64--up-to-five-orders-in-progress-at-once)
- [Requirements: Notifications](../../../design/requirements.md#notifications)
- [Requirements: Platforms and layout](../../../design/requirements.md#platforms-and-layout)
- [Project foundation: FND-99](../../../design/decisions/project-foundation.md#fnd-99--module-map-for-the-extended-features)

## Status history

- 2026-12-03 — Created as Proposed.
- 2026-12-04 — Scope updated for FND-54 and FND-64 (FND-98).
- 2026-12-04 — Module edges of FND-99 added (U199).
