# I03-E01-004 — Session and sign out

| Field | Value |
| --- | --- |
| ID | `I03-E01-004` |
| Parent | [I03-E01 — Sign-in and account](I03-E01-sign-in-and-account-backlog.md) |
| Status | Proposed |
| Priority | High |
| Evidence | Approved; Planned |
| Created | 2026-12-03 |
| Last updated | 2026-12-04 |
| Completed | Not completed |

## Scope

The customer stays signed in across restarts until signing out; signing out keeps the device's
cart and current address.

## Acceptance criteria

- Reopening the app keeps the customer signed in.
- Sign out ends the session and keeps the cart and current address.
- Loading and error states are shown, and empty states where a list can be empty; when a call
  fails, as the fake's "fail the next call" switch makes it, the customer is told and can try again
  (FND-54).
- The screens work at the phone and tablet sizes, meet WCAG 2.2 AA, give every control an
  accessible name (REQ-PLAT-13), and take their words from the text catalogue.

## Dependencies

- [I03-E01-002 — Sign in with phone number and SMS code](I03-E01-002-sign-in-with-phone-number-and-sms-code.md)

## Sources and evidence

- [Project foundation: FND-30](../../../design/decisions/project-foundation.md#fnd-30--fake-backend-state-is-kept-on-the-device)
- [Project foundation: FND-54](../../../design/decisions/project-foundation.md#fnd-54--the-finished-app-has-more-features-all-production-ready)
- [Requirements: Sign-in and account](../../../design/requirements.md#sign-in-and-account)
- [Requirements: Platforms and layout](../../../design/requirements.md#platforms-and-layout)

## Status history

- 2026-12-03 — Created as Proposed.
- 2026-12-04 — Scope updated for FND-54 (FND-98).
