# I03-E01-005 — End-to-end test for sign-in and account

| Field | Value |
| --- | --- |
| ID | `I03-E01-005` |
| Parent | [I03-E01 — Sign-in and account](I03-E01-sign-in-and-account-backlog.md) |
| Status | Proposed |
| Priority | High |
| Evidence | Approved; Planned |
| Created | 2026-12-03 |
| Last updated | 2026-12-04 |
| Completed | Not completed |

## Scope

A Playwright test that walks through the sign-in and account requirements against the fakes,
starting from reset demo data, in Chromium at the phone, tablet and desktop sizes (FND-32, FND-94).

## Acceptance criteria

- Each requirement in the sign-in and account section is covered by a step of the test.
- Each acceptance criterion of the epic's use-case items is covered by a step of the test,
  including the refusals, error states and empty states (FND-54).
- The test passes at the phone, tablet and desktop sizes and runs in `npm run check`.

## Dependencies

- [I03-E01-002 — Sign in with phone number and SMS code](I03-E01-002-sign-in-with-phone-number-and-sms-code.md)
- [I03-E01-003 — Sign-in when placing an order](I03-E01-003-sign-in-when-placing-an-order.md)
- [I03-E01-004 — Session and sign out](I03-E01-004-session-and-sign-out.md)

## Sources and evidence

- [Project foundation: FND-32](../../../design/decisions/project-foundation.md#fnd-32--supported-browsers-and-devices-for-now)
- [Project foundation: FND-54](../../../design/decisions/project-foundation.md#fnd-54--the-finished-app-has-more-features-all-production-ready)
- [Project foundation: FND-94](../../../design/decisions/project-foundation.md#fnd-94--the-software-must-be-developable-in-the-devbox-environment)
- [Requirements: Sign-in and account](../../../design/requirements.md#sign-in-and-account)

## Status history

- 2026-12-03 — Created as Proposed.
- 2026-12-04 — Scope updated for FND-54 and FND-94 (FND-98).
