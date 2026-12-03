# I03-E09-005 — End-to-end test for profile

| Field | Value |
| --- | --- |
| ID | `I03-E09-005` |
| Parent | [I03-E09 — Profile](I03-E09-profile-backlog.md) |
| Status | Proposed |
| Priority | High |
| Evidence | Approved; Planned |
| Created | 2026-12-03 |
| Last updated | 2026-12-03 |
| Completed | Not completed |

## Scope

A Playwright test that walks through the profile requirements against the fakes, starting from
reset demo data, in Chromium at the phone, tablet and desktop sizes (FND-32).

## Acceptance criteria

- Each requirement in the profile section is covered by a step of the test.
- The test passes at the phone, tablet and desktop sizes and runs in `npm run check`.

## Dependencies

- [I03-E09-002 — Account details](I03-E09-002-account-details.md)
- [I03-E09-003 — Profile menu and settings](I03-E09-003-profile-menu-and-settings.md)
- [I03-E09-004 — Delete account](I03-E09-004-delete-account.md)

## Sources and evidence

- [Project foundation: FND-32](../../../design/decisions/project-foundation.md#fnd-32--supported-browsers-and-devices-for-now)
- [Requirements: Profile](../../../design/requirements.md#profile)

## Status history

- 2026-12-03 — Created as Proposed.
