# I03-E21-004 — Renew or cancel the membership

| Field | Value |
| --- | --- |
| ID | `I03-E21-004` |
| Parent | [I03-E21 — Membership](I03-E21-membership-backlog.md) |
| Status | Proposed |
| Priority | High |
| Evidence | Approved; Planned |
| Created | 2026-12-04 |
| Last updated | 2026-12-04 |
| Completed | Not completed |

## Scope

The membership renews monthly; the member can cancel it in the app at any time, and the benefits
last until the end of the paid period (FND-78).

A refused renewal charge is retried for 3 days, then the membership ends; cancelling during the
trial keeps the benefits until the trial ends, with no charge (FND-100).

## Acceptance criteria

- The membership renews each month, charged to the saved card.
- The member can cancel in the app at any time, after confirming; it does not renew again, and the
  benefits last until the end of the paid period.
- The membership shows its state and the date it renews or ends.
- Cancelling during the free trial keeps the benefits until the trial ends, with no charge
  (FND-100, answering U170).
- A refused renewal charge is retried for 3 days, then the membership ends (FND-100, answering
  U170).
- A removed card at renewal counts as a refused charge, and cancelling while a refused renewal is
  retried ends the benefits at once (FND-100, answering U190).
- Loading and error states are shown, and empty states where a list can be empty; when a call
  fails, as the fake's "fail the next call" switch makes it, the customer is told and can try
  again.
- The screens work at the phone and tablet sizes, meet WCAG 2.2 AA, give every control an
  accessible name (REQ-PLAT-13), and take their words from the text catalogue.

## Dependencies

- [I03-E21-002 — Join with a free trial and pay monthly by card](I03-E21-002-join-with-a-free-trial-and-pay-monthly-by-card.md)
- [I02-E08-009 — Membership](../../I02-foundations/I02-E08-fakes-for-the-extended-features/I02-E08-009-membership.md)

## Sources and evidence

- [Project foundation: FND-78](../../../design/decisions/project-foundation.md#fnd-78--paid-membership)
- [Project foundation: FND-54](../../../design/decisions/project-foundation.md#fnd-54--the-finished-app-has-more-features-all-production-ready)
- [Project foundation: FND-100](../../../design/decisions/project-foundation.md#fnd-100--rules-the-extended-features-need)
- [Requirements: Platforms and layout](../../../design/requirements.md#platforms-and-layout)
- [Account module](../../../design/modules/account.md)

## Status history

- 2026-12-04 — Created as Proposed.
- 2026-12-04 — Questions answered by FND-100 (U170, U190); criteria updated.
