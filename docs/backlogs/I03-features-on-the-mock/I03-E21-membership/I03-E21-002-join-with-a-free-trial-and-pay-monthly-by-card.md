# I03-E21-002 — Join with a free trial and pay monthly by card

| Field | Value |
| --- | --- |
| ID | `I03-E21-002` |
| Parent | [I03-E21 — Membership](I03-E21-membership-backlog.md) |
| Status | Proposed |
| Priority | High |
| Evidence | Approved; Planned |
| Created | 2026-12-04 |
| Last updated | 2026-12-04 |
| Completed | Not completed |

## Scope

The customer joins the monthly membership, which costs 1,500 ALL a month and is paid by card; the
first 14 days are a free trial, then it renews monthly (FND-78).

Starting the trial needs a saved card, and each customer gets one trial ever; a customer whose
membership has ended can rejoin without a new trial (FND-100).

## Acceptance criteria

- The membership offer shows its price, 1,500 ALL a month, the 14-day free trial and its benefits.
- Starting the trial needs a saved card (FND-100, answering U170).
- Each customer gets one trial ever (FND-100, answering U170).
- A customer whose membership has ended can rejoin without a new trial, with the first month
  charged at once (FND-100, answering U190).
- Joining starts the 14-day free trial; after it, the membership is paid monthly by a saved card.
- A card payment the fake provider refuses does not start the paid membership, and the customer is
  told why.
- Loading and error states are shown, and empty states where a list can be empty; when a call
  fails, as the fake's "fail the next call" switch makes it, the customer is told and can try
  again.
- The screens work at the phone and tablet sizes, meet WCAG 2.2 AA, give every control an
  accessible name (REQ-PLAT-13), and take their words from the text catalogue.

## Dependencies

- [I03-E21-001 — Design the membership screens](I03-E21-001-design-the-membership-screens.md)
- [I03-E18-002 — Save and manage cards](../I03-E18-card-payments/I03-E18-002-save-and-manage-cards.md)
- [I02-E08-009 — Membership](../../I02-foundations/I02-E08-fakes-for-the-extended-features/I02-E08-009-membership.md)

## Sources and evidence

- [Project foundation: FND-78](../../../design/decisions/project-foundation.md#fnd-78--paid-membership)
- [Project foundation: FND-79](../../../design/decisions/project-foundation.md#fnd-79--orders-can-be-paid-by-card-or-cash)
- [Project foundation: FND-54](../../../design/decisions/project-foundation.md#fnd-54--the-finished-app-has-more-features-all-production-ready)
- [Project foundation: FND-100](../../../design/decisions/project-foundation.md#fnd-100--rules-the-extended-features-need)
- [Requirements: Platforms and layout](../../../design/requirements.md#platforms-and-layout)
- [Account module](../../../design/modules/account.md)

## Status history

- 2026-12-04 — Created as Proposed.
- 2026-12-04 — Questions answered by FND-100 (U170, U190); criteria updated.
