# I03-E11-004 — End-to-end test for notifications

| Field | Value |
| --- | --- |
| ID | `I03-E11-004` |
| Parent | [I03-E11 — Notifications](I03-E11-notifications-backlog.md) |
| Status | Proposed |
| Priority | High |
| Evidence | Approved; Planned |
| Created | 2026-12-03 |
| Last updated | 2026-12-03 |
| Completed | Not completed |

## Scope

A Playwright test that walks through the notifications requirements against the fakes, starting
from reset demo data, in Chromium at the phone, tablet and desktop sizes (FND-32).

## Acceptance criteria

- Each requirement in the notifications section is covered by a step of the test.
- The test passes at the phone, tablet and desktop sizes and runs in `npm run check`.

## Dependencies

- [I03-E11-002 — Order and chat banners](I03-E11-002-order-and-chat-banners.md)
- [I03-E11-003 — Notifications follow the settings](I03-E11-003-notifications-follow-the-settings.md)
- [I03-E11-005 — Notifications list behind the bell](I03-E11-005-notifications-list-behind-the-bell.md)

## Sources and evidence

- [Project foundation: FND-32](../../../design/decisions/project-foundation.md#fnd-32--supported-browsers-and-devices-for-now)
- [Requirements: Notifications](../../../design/requirements.md#notifications)

## Status history

- 2026-12-03 — Created as Proposed.
