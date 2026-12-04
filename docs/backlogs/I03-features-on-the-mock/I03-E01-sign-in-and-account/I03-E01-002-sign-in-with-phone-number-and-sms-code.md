# I03-E01-002 — Sign in with phone number and SMS code

| Field | Value |
| --- | --- |
| ID | `I03-E01-002` |
| Parent | [I03-E01 — Sign-in and account](I03-E01-sign-in-and-account-backlog.md) |
| Status | Proposed |
| Priority | High |
| Evidence | Approved; Planned |
| Created | 2026-12-03 |
| Last updated | 2026-12-04 |
| Completed | Not completed |

## Scope

Enter a +355 number, receive the code (shown on screen by the fake), enter it, and be signed in; a
number with no account creates one and asks for the name once.

## Acceptance criteria

- A valid number gets a code; an invalid one is refused with a message.
- A wrong or expired code shows an error; the right code signs the customer in.
- A new number creates an account and asks for the first and last name.
- A new code can be asked for after 30 seconds, counted down on screen as in the mockup
  (REQ-SIGN-8, FND-44).
- Loading and error states are shown, and empty states where a list can be empty; when a call
  fails, as the fake's "fail the next call" switch makes it, the customer is told and can try again
  (FND-54).
- The screens work at the phone and tablet sizes, meet WCAG 2.2 AA, give every control an
  accessible name (REQ-PLAT-13), and take their words from the text catalogue.

## Dependencies

- [I03-E01-001 — Design the sign-in and account screens](I03-E01-001-design-the-sign-in-and-account-screens.md)
- [I02-E04-004 — Account fake with the SMS code on screen](../../I02-foundations/I02-E04-fake-backend/I02-E04-004-account-fake.md)

## Sources and evidence

- [Project foundation: FND-9](../../../design/decisions/project-foundation.md#fnd-9--sign-up-and-sign-in-method)
- [Project foundation: FND-11](../../../design/decisions/project-foundation.md#fnd-11--launch-market)
- [Project foundation: FND-27](../../../design/decisions/project-foundation.md#fnd-27--outside-services-are-fakes-for-now)
- [Project foundation: FND-44](../../../design/decisions/project-foundation.md#fnd-44--builders-proposals-approved-at-the-i01-gate)
- [Project foundation: FND-54](../../../design/decisions/project-foundation.md#fnd-54--the-finished-app-has-more-features-all-production-ready)
- [Requirements: Sign-in and account](../../../design/requirements.md#sign-in-and-account)
- [Requirements: Platforms and layout](../../../design/requirements.md#platforms-and-layout)

## Status history

- 2026-12-03 — Created as Proposed.
- 2026-12-04 — Scope updated for FND-54 (FND-98).
