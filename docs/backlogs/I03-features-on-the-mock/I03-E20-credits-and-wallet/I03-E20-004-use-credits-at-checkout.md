# I03-E20-004 — Use credits at checkout

| Field | Value |
| --- | --- |
| ID | `I03-E20-004` |
| Parent | [I03-E20 — Credits and wallet](I03-E20-credits-and-wallet-backlog.md) |
| Status | Proposed |
| Priority | High |
| Evidence | Approved; Planned |
| Created | 2026-12-04 |
| Last updated | 2026-12-04 |
| Completed | Not completed |

## Scope

Credits are used only when the customer turns on "Use credits" at checkout, and the customer may
choose how much (FND-67). Credits closest to expiry are spent first (FND-68). They are a way of
paying, used with any promotion (FND-70), and work with card or cash (FND-79).

## Acceptance criteria

- Credits are not used unless the customer turns on "Use credits", and the customer can choose how
  much, up to the balance and the total.
- Credits can pay for everything: food, delivery fee, surcharges, the service fee and the driver
  tip (FND-100, answering U146); when they cover the whole total, nothing is left to pay and the
  driver collects nothing.
- Otherwise the rest is paid by card or cash on delivery.
- The credits closest to expiry are spent first.
- Loading and error states are shown, and empty states where a list can be empty; when a call
  fails, as the fake's "fail the next call" switch makes it, the customer is told and can try
  again.
- The screens work at the phone and tablet sizes, meet WCAG 2.2 AA, give every control an
  accessible name (REQ-PLAT-13), and take their words from the text catalogue.

## Dependencies

- [I03-E20-002 — Earn credits that expire after 12 months](I03-E20-002-earn-credits-that-expire-after-12-months.md)
- [I03-E06-002 — Order summary and price breakdown](../I03-E06-checkout/I03-E06-002-order-summary-and-price-breakdown.md)
- [I03-E18-003 — Pay for an order by card](../I03-E18-card-payments/I03-E18-003-pay-for-an-order-by-card.md)
- [I02-E08-007 — Credits ledger](../../I02-foundations/I02-E08-fakes-for-the-extended-features/I02-E08-007-credits-ledger.md)

## Sources and evidence

- [Project foundation: FND-67](../../../design/decisions/project-foundation.md#fnd-67--spending-credits-at-checkout)
- [Project foundation: FND-68](../../../design/decisions/project-foundation.md#fnd-68--credits-expire-after-12-months)
- [Project foundation: FND-70](../../../design/decisions/project-foundation.md#fnd-70--combining-promotions)
- [Project foundation: FND-79](../../../design/decisions/project-foundation.md#fnd-79--orders-can-be-paid-by-card-or-cash)
- [Project foundation: FND-54](../../../design/decisions/project-foundation.md#fnd-54--the-finished-app-has-more-features-all-production-ready)
- [Requirements: Platforms and layout](../../../design/requirements.md#platforms-and-layout)
- [Project foundation: FND-100](../../../design/decisions/project-foundation.md#fnd-100--rules-the-extended-features-need)

## Status history

- 2026-12-04 — Created as Proposed.
- 2026-12-04 — Rule of FND-100 added (U146).
