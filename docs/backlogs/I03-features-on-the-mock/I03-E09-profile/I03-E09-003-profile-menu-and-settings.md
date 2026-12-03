# I03-E09-003 — Profile menu and settings

| Field | Value |
| --- | --- |
| ID | `I03-E09-003` |
| Parent | [I03-E09 — Profile](I03-E09-profile-backlog.md) |
| Status | Proposed |
| Priority | High |
| Evidence | Approved; Planned |
| Created | 2026-12-03 |
| Last updated | 2026-12-03 |
| Completed | Not completed |

## Scope

The profile gives access to saved addresses, notification settings, Help (support chat), sign out
and the app version; signed out, it shows a sign-in prompt and the device's addresses. There is no
language setting (FND-10).

## Acceptance criteria

- Each entry the requirements list opens its screen.
- The two notification settings can be turned on and off and are kept.
- Signed out, the profile shows a sign-in prompt and the device's addresses.

## Dependencies

- [I03-E09-002 — Account details](I03-E09-002-account-details.md)
- [I03-E02-003 — Save and manage addresses](../I03-E02-delivery-address/I03-E02-003-save-and-manage-addresses.md)
- [I02-E04-012 — Notifications as in-app banners](../../I02-foundations/I02-E04-fake-backend/I02-E04-012-notifications-as-in-app-banners.md)

## Sources and evidence

- [Project foundation: FND-10](../../../design/decisions/project-foundation.md#fnd-10--languages)
- [Project foundation: FND-17](../../../design/decisions/project-foundation.md#fnd-17--contact-and-support)
- [Requirements: Profile](../../../design/requirements.md#profile)
- [Requirements: Notifications](../../../design/requirements.md#notifications)

## Status history

- 2026-12-03 — Created as Proposed.
