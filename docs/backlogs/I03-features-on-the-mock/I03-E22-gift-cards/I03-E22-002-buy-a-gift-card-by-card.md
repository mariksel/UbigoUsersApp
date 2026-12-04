# I03-E22-002 — Buy a gift card by card

| Field | Value |
| --- | --- |
| ID | `I03-E22-002` |
| Parent | [I03-E22 — Gift cards](I03-E22-gift-cards-backlog.md) |
| Status | Proposed |
| Priority | High |
| Evidence | Approved; Planned |
| Created | 2026-12-04 |
| Last updated | 2026-12-04 |
| Completed | Not completed |

## Scope

A customer buys a gift card for someone else in a fixed amount of 1,000, 2,000 or 5,000 ALL, paid
by card, and gets a code to share any way they like (FND-93).

## Acceptance criteria

- Only the amounts 1,000, 2,000 and 5,000 ALL can be chosen; there is no custom amount.
- The gift card is paid by card only; credits and cash cannot pay for it.
- After payment the buyer sees the gift card's code and amount, and can share the code outside the
  app.
- The code has the form XXXX-XXXX-XXXX (FND-100, answering U190).
- A declined card payment gives no code and shows why it failed.
- Loading and error states are shown, and empty states where a list can be empty; when a call
  fails, as the fake's "fail the next call" switch makes it, the customer is told and can try again
  (FND-54).
- The screens work at the phone and tablet sizes, meet WCAG 2.2 AA, give every control an
  accessible name (REQ-PLAT-13), and take their words from the text catalogue.

## Dependencies

- [I03-E22-001 — Design the gift card screens](I03-E22-001-design-the-gift-card-screens.md)
- [I03-E18 — Card payments](../I03-E18-card-payments/I03-E18-card-payments-backlog.md)
- [I02-E08-010 — Gift cards](../../I02-foundations/I02-E08-fakes-for-the-extended-features/I02-E08-010-gift-cards.md)

## Sources and evidence

- [Project foundation: FND-93](../../../design/decisions/project-foundation.md#fnd-93--gift-cards)
- [Project foundation: FND-79](../../../design/decisions/project-foundation.md#fnd-79--orders-can-be-paid-by-card-or-cash)
- [Project foundation: FND-54](../../../design/decisions/project-foundation.md#fnd-54--the-finished-app-has-more-features-all-production-ready)
- [Requirements: Platforms and layout](../../../design/requirements.md#platforms-and-layout)
- [Requirements: Gift cards](../../../design/requirements.md#gift-cards)
- [Project foundation: FND-100](../../../design/decisions/project-foundation.md#fnd-100--rules-the-extended-features-need)

## Status history

- 2026-12-04 — Created as Proposed.
- 2026-12-04 — Rule of FND-100 added (U190).
