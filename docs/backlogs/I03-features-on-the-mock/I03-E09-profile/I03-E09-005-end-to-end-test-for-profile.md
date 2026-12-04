# I03-E09-005 — End-to-end test for profile

| Field | Value |
| --- | --- |
| ID | `I03-E09-005` |
| Parent | [I03-E09 — Profile](I03-E09-profile-backlog.md) |
| Status | Proposed |
| Priority | High |
| Evidence | Approved; Planned |
| Created | 2026-12-03 |
| Last updated | 2026-12-04 |
| Completed | Not completed |

## Scope

A Playwright test that walks through the profile requirements against the fakes, starting from
reset demo data, in Chromium at the phone, tablet and desktop sizes (FND-32, FND-94).

## Acceptance criteria

- Each requirement in the profile section is covered by a step of the test.
- Each acceptance criterion of the epic's use-case items is covered by a step of the test,
  including the refusals, error states and empty states (FND-54).
- The test covers the Wallet and Favourites entries (FND-72, FND-76).
- The test passes at the phone, tablet and desktop sizes and runs in `npm run check`.

## Dependencies

- [I03-E09-002 — Account details](I03-E09-002-account-details.md)
- [I03-E09-003 — Profile menu and settings](I03-E09-003-profile-menu-and-settings.md)
- [I03-E09-004 — Delete account](I03-E09-004-delete-account.md)

## Sources and evidence

- [Project foundation: FND-32](../../../design/decisions/project-foundation.md#fnd-32--supported-browsers-and-devices-for-now)
- [Project foundation: FND-54](../../../design/decisions/project-foundation.md#fnd-54--the-finished-app-has-more-features-all-production-ready)
- [Project foundation: FND-72](../../../design/decisions/project-foundation.md#fnd-72--where-promotions-are-shown)
- [Project foundation: FND-76](../../../design/decisions/project-foundation.md#fnd-76--favourite-restaurants-and-dishes)
- [Project foundation: FND-94](../../../design/decisions/project-foundation.md#fnd-94--the-software-must-be-developable-in-the-devbox-environment)
- [Requirements: Profile](../../../design/requirements.md#profile)

## Status history

- 2026-12-03 — Created as Proposed.
- 2026-12-04 — Scope updated for FND-54, FND-72, FND-76 and FND-94 (FND-98).
