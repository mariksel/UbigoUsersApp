# I03-E09-003 — Profile menu and settings

| Field | Value |
| --- | --- |
| ID | `I03-E09-003` |
| Parent | [I03-E09 — Profile](I03-E09-profile-backlog.md) |
| Status | Proposed |
| Priority | High |
| Evidence | Approved; Planned |
| Created | 2026-12-03 |
| Last updated | 2026-12-04 |
| Completed | Not completed |

## Scope

The profile gives access to saved addresses, notification settings, Help (support chat), sign out
and the app version; signed out, it shows a sign-in prompt and the device's addresses. There is no
language setting (FND-10).

The profile also gives access to the wallet (FND-72) and the favourites list (FND-76), built in
I03-E20-003 and I03-E17-003.

## Acceptance criteria

- Each entry the requirements list opens its screen.
- The two notification settings can be turned on and off and are kept.
- Signed out, the profile shows a sign-in prompt and the device's addresses.
- The profile has a Wallet entry, which opens the wallet (FND-72), and a Favourites entry, which
  opens the favourites list (FND-76).
- Loading and error states are shown, and empty states where a list can be empty; when a call
  fails, as the fake's "fail the next call" switch makes it, the customer is told and can try again
  (FND-54).
- The screens work at the phone and tablet sizes, meet WCAG 2.2 AA, give every control an
  accessible name (REQ-PLAT-13), and take their words from the text catalogue.

## Dependencies

- [I03-E09-002 — Account details](I03-E09-002-account-details.md)
- [I03-E02-003 — Save and manage addresses](../I03-E02-delivery-address/I03-E02-003-save-and-manage-addresses.md)
- [I02-E04-012 — Notifications as in-app banners](../../I02-foundations/I02-E04-fake-backend/I02-E04-012-notifications-as-in-app-banners.md)

## Sources and evidence

- [Project foundation: FND-10](../../../design/decisions/project-foundation.md#fnd-10--languages)
- [Project foundation: FND-17](../../../design/decisions/project-foundation.md#fnd-17--contact-and-support)
- [Project foundation: FND-54](../../../design/decisions/project-foundation.md#fnd-54--the-finished-app-has-more-features-all-production-ready)
- [Project foundation: FND-72](../../../design/decisions/project-foundation.md#fnd-72--where-promotions-are-shown)
- [Project foundation: FND-76](../../../design/decisions/project-foundation.md#fnd-76--favourite-restaurants-and-dishes)
- [Requirements: Profile](../../../design/requirements.md#profile)
- [Requirements: Notifications](../../../design/requirements.md#notifications)
- [Requirements: Platforms and layout](../../../design/requirements.md#platforms-and-layout)

## Status history

- 2026-12-03 — Created as Proposed.
- 2026-12-04 — Scope updated for FND-54, FND-72 and FND-76 (FND-98).
