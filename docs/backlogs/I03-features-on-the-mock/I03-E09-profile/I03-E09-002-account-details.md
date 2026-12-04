# I03-E09-002 — Account details

| Field | Value |
| --- | --- |
| ID | `I03-E09-002` |
| Parent | [I03-E09 — Profile](I03-E09-profile-backlog.md) |
| Status | Proposed |
| Priority | High |
| Evidence | Approved; Planned |
| Created | 2026-12-03 |
| Last updated | 2026-12-04 |
| Completed | Not completed |

## Scope

Show the name and phone number, and change the name; the phone number cannot be changed here.

## Acceptance criteria

- The name can be changed and the change is kept.
- The phone number is shown but cannot be changed.
- Loading and error states are shown, and empty states where a list can be empty; when a call
  fails, as the fake's "fail the next call" switch makes it, the customer is told and can try again
  (FND-54).
- The screens work at the phone and tablet sizes, meet WCAG 2.2 AA, give every control an
  accessible name (REQ-PLAT-13), and take their words from the text catalogue.

## Dependencies

- [I03-E09-001 — Design the profile screens](I03-E09-001-design-the-profile-screens.md)
- [I03-E01-002 — Sign in with phone number and SMS code](../I03-E01-sign-in-and-account/I03-E01-002-sign-in-with-phone-number-and-sms-code.md)

## Sources and evidence

- [Project foundation: FND-7](../../../design/decisions/project-foundation.md#fnd-7--first-release-scope)
- [Project foundation: FND-9](../../../design/decisions/project-foundation.md#fnd-9--sign-up-and-sign-in-method)
- [Project foundation: FND-54](../../../design/decisions/project-foundation.md#fnd-54--the-finished-app-has-more-features-all-production-ready)
- [Requirements: Profile](../../../design/requirements.md#profile)
- [Requirements: Platforms and layout](../../../design/requirements.md#platforms-and-layout)

## Status history

- 2026-12-03 — Created as Proposed.
- 2026-12-04 — Scope updated for FND-54 (FND-98).
