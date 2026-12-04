# I02-E04-012 — Notifications as in-app banners

| Field | Value |
| --- | --- |
| ID | `I02-E04-012` |
| Parent | [I02-E04 — Fake backend](I02-E04-fake-backend-backlog.md) |
| Status | Done |
| Priority | High |
| Evidence | Approved; Implemented |
| Created | 2026-12-03 |
| Last updated | 2026-12-04 |
| Completed | 2026-12-04 |

## Scope

The notifications port and its fake: order status changes and support replies raise push-style
notifications shown as in-app banners, following the customer's notification settings (FND-27).
Each notification is also added, unread, to the notifications list kept on the device, which
the home bell opens (FND-40).

## Acceptance criteria

- An order status change and a support reply each raise a banner.
- A turned-off kind of notification raises no banner.
- Every notification the settings allow is added to the device's list as unread, including
  those that raise no banner; tapping it marks it read, and the list survives a restart.
- The list is cleared at sign-out, account deletion and reset.

## Dependencies

- [I02-E04-008 — Orders fake with accept, decline, cancel and progress](I02-E04-008-orders-fake.md)
- [I02-E04-011 — Support chat fake with auto-replies](I02-E04-011-support-chat-fake-with-auto-replies.md)
- [I02-E03-004 — Core components](../I02-E03-app-shell-and-design-system/I02-E03-004-core-components.md)

## Sources and evidence

- [Project foundation: FND-27](../../../design/decisions/project-foundation.md#fnd-27--outside-services-are-fakes-for-now)
- [Project foundation: FND-40](../../../design/decisions/project-foundation.md#fnd-40--notifications-list)
- [Requirements: Notifications](../../../design/requirements.md#notifications)
- [Module: notifications](../../../design/modules/notifications.md)
- [Persistence](../../../design/data/persistence.md#data-ownership)

## Status history

- 2026-12-03 — Created as Proposed.
- 2026-12-03 — In Progress. The code is built: `FakePushNotifications` and the two stores in
  `src/infrastructure/notifications/`, and `NotificationCentre` in
  `src/application/notifications/`. The shell's banner wiring is the coordinator's. Not Done: the
  coordinator marks it Done once the full `npm run check` passes for the I02 stage gate.
- 2026-12-04 — Done; I02 stage gate passed (FND-53).
