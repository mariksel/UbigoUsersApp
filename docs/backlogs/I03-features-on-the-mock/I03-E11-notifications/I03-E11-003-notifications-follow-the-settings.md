# I03-E11-003 — Notifications follow the settings

| Field | Value |
| --- | --- |
| ID | `I03-E11-003` |
| Parent | [I03-E11 — Notifications](I03-E11-notifications-backlog.md) |
| Status | Proposed |
| Priority | High |
| Evidence | Approved; Planned |
| Created | 2026-12-03 |
| Last updated | 2026-12-04 |
| Completed | Not completed |

## Scope

Banners and the notifications list follow the notification settings in the profile.

## Acceptance criteria

- A kind turned off in the profile raises no banner; turned on again, it does.
- A kind turned off is not added to the notifications list (FND-40).
- Loading and error states are shown, and empty states where a list can be empty; when a call
  fails, as the fake's "fail the next call" switch makes it, the customer is told and can try again
  (FND-54).
- The screens work at the phone and tablet sizes, meet WCAG 2.2 AA, give every control an
  accessible name (REQ-PLAT-13), and take their words from the text catalogue.

## Dependencies

- [I03-E11-002 — Order and chat banners](I03-E11-002-order-and-chat-banners.md)
- [I03-E09-003 — Profile menu and settings](../I03-E09-profile/I03-E09-003-profile-menu-and-settings.md)

## Sources and evidence

- [Project foundation: FND-27](../../../design/decisions/project-foundation.md#fnd-27--outside-services-are-fakes-for-now)
- [Project foundation: FND-40](../../../design/decisions/project-foundation.md#fnd-40--notifications-list)
- [Project foundation: FND-54](../../../design/decisions/project-foundation.md#fnd-54--the-finished-app-has-more-features-all-production-ready)
- [Requirements: Notifications](../../../design/requirements.md#notifications)
- [Requirements: Profile](../../../design/requirements.md#profile)
- [Requirements: Platforms and layout](../../../design/requirements.md#platforms-and-layout)

## Status history

- 2026-12-03 — Created as Proposed.
- 2026-12-04 — Scope updated for FND-54 (FND-98).
