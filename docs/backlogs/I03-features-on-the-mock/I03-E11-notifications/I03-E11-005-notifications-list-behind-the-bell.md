# I03-E11-005 — Notifications list behind the bell

| Field | Value |
| --- | --- |
| ID | `I03-E11-005` |
| Parent | [I03-E11 — Notifications](I03-E11-notifications-backlog.md) |
| Status | Proposed |
| Priority | High |
| Evidence | Approved; Planned |
| Created | 2026-12-03 |
| Last updated | 2026-12-04 |
| Completed | Not completed |

## Scope

The bell on the home screen opens the list of past notifications, order updates and support
replies, newest first, with unread ones marked. The list is kept on the device; banners still
appear as notifications arrive (FND-40).

## Acceptance criteria

- The bell opens the notifications list at `/notifications`, newest first.
- Unread notifications are marked in the list, and the bell shows a marker while any is unread.
- Tapping a notification, in the list or as a banner, marks it read and opens its order or chat.
- Notifications that raised no banner, such as those that arrived while the app was closed, are
  in the list, unread.
- The list survives a restart and is cleared at sign-out, account deletion and reset.
- Loading and error states are shown, and empty states where a list can be empty; when a call
  fails, as the fake's "fail the next call" switch makes it, the customer is told and can try again
  (FND-54).
- The screens work at the phone and tablet sizes, meet WCAG 2.2 AA, give every control an
  accessible name (REQ-PLAT-13), and take their words from the text catalogue.

## Dependencies

- [I03-E11-002 — Order and chat banners](I03-E11-002-order-and-chat-banners.md)
- [I02-E04-012 — Notifications as in-app banners](../../I02-foundations/I02-E04-fake-backend/I02-E04-012-notifications-as-in-app-banners.md)

## Sources and evidence

- [Project foundation: FND-40](../../../design/decisions/project-foundation.md#fnd-40--notifications-list)
- [Project foundation: FND-54](../../../design/decisions/project-foundation.md#fnd-54--the-finished-app-has-more-features-all-production-ready)
- [Requirements: Notifications](../../../design/requirements.md#notifications)
- [Module: notifications](../../../design/modules/notifications.md)
- [UI shell and layout](../../../design/ui/README.md#routes)
- [Requirements: Platforms and layout](../../../design/requirements.md#platforms-and-layout)

## Status history

- 2026-12-03 — Created as Proposed.
- 2026-12-04 — Scope updated for FND-54 (FND-98).
