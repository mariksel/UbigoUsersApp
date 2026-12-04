# I03-E18-002 — Save and manage cards

| Field | Value |
| --- | --- |
| ID | `I03-E18-002` |
| Parent | [I03-E18 — Card payments](I03-E18-card-payments-backlog.md) |
| Status | Proposed |
| Priority | High |
| Evidence | Approved; Planned |
| Created | 2026-12-04 |
| Last updated | 2026-12-04 |
| Completed | Not completed |

## Scope

The customer saves cards through the fake card provider, sees them and removes them (FND-79). The
saved cards pay for orders and for the membership (FND-78).

Not decided, so this item needs the user's decision before it is Ready: where saved cards are
managed, and whether one card is the default.

## Acceptance criteria

- The customer adds a card, and it appears among the saved cards.
- Card details the fake provider refuses are not saved, and the customer is told why.
- A saved card can be removed after confirming.
- Each saved card shows its brand, last four digits and expiry; an expired card is shown as
  expired and cannot be charged (FND-100, answering U209).
- Loading and error states are shown, and empty states where a list can be empty; when a call
  fails, as the fake's "fail the next call" switch makes it, the customer is told and can try
  again.
- The screens work at the phone and tablet sizes, meet WCAG 2.2 AA, give every control an
  accessible name (REQ-PLAT-13), and take their words from the text catalogue.

## Dependencies

- [I03-E18-001 — Design the card payment screens](I03-E18-001-design-the-card-payment-screens.md)
- [I02-E08-008 — Card payments and refunds](../../I02-foundations/I02-E08-fakes-for-the-extended-features/I02-E08-008-card-payments-and-refunds.md)

## Sources and evidence

- [Project foundation: FND-79](../../../design/decisions/project-foundation.md#fnd-79--orders-can-be-paid-by-card-or-cash)
- [Project foundation: FND-78](../../../design/decisions/project-foundation.md#fnd-78--paid-membership)
- [Project foundation: FND-27](../../../design/decisions/project-foundation.md#fnd-27--outside-services-are-fakes-for-now)
- [Project foundation: FND-35](../../../design/decisions/project-foundation.md#fnd-35--real-providers-are-chosen-in-i05)
- [Project foundation: FND-54](../../../design/decisions/project-foundation.md#fnd-54--the-finished-app-has-more-features-all-production-ready)
- [Requirements: Platforms and layout](../../../design/requirements.md#platforms-and-layout)
- [Account module](../../../design/modules/account.md)

## Status history

- 2026-12-04 — Created as Proposed.
- 2026-12-04 — Criterion added from I02-E08-008: how a saved card and an expired card are shown,
  which needs these screens.
