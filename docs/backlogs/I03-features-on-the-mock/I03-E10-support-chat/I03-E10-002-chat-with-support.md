# I03-E10-002 — Chat with support

| Field | Value |
| --- | --- |
| ID | `I03-E10-002` |
| Parent | [I03-E10 — Support chat](I03-E10-support-chat-backlog.md) |
| Status | Proposed |
| Priority | High |
| Evidence | Approved; Planned |
| Created | 2026-12-03 |
| Last updated | 2026-12-04 |
| Completed | Not completed |

## Scope

Send text messages to support and see the replies, with the time sent; the chat requires sign-in
and is kept on the device (FND-17, FND-30).

## Acceptance criteria

- A sent message appears with its time, and the fake agent's reply follows.
- The conversation is there after a restart.
- Signed out, the chat asks for sign-in.
- Loading and error states are shown, and empty states where a list can be empty; when a call
  fails, as the fake's "fail the next call" switch makes it, the customer is told and can try again
  (FND-54).
- The screens work at the phone and tablet sizes, meet WCAG 2.2 AA, give every control an
  accessible name (REQ-PLAT-13), and take their words from the text catalogue.

## Dependencies

- [I03-E10-001 — Design the support chat screens](I03-E10-001-design-the-support-chat-screens.md)
- [I02-E04-011 — Support chat fake with auto-replies](../../I02-foundations/I02-E04-fake-backend/I02-E04-011-support-chat-fake-with-auto-replies.md)
- [I03-E01-002 — Sign in with phone number and SMS code](../I03-E01-sign-in-and-account/I03-E01-002-sign-in-with-phone-number-and-sms-code.md)

## Sources and evidence

- [Project foundation: FND-17](../../../design/decisions/project-foundation.md#fnd-17--contact-and-support)
- [Project foundation: FND-30](../../../design/decisions/project-foundation.md#fnd-30--fake-backend-state-is-kept-on-the-device)
- [Project foundation: FND-54](../../../design/decisions/project-foundation.md#fnd-54--the-finished-app-has-more-features-all-production-ready)
- [Requirements: Support chat](../../../design/requirements.md#support-chat)
- [Requirements: Platforms and layout](../../../design/requirements.md#platforms-and-layout)

## Status history

- 2026-12-03 — Created as Proposed.
- 2026-12-04 — Scope updated for FND-54 (FND-98).
