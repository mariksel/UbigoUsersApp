# I03-E23-004 — Tip the driver after delivery

| Field | Value |
| --- | --- |
| ID | `I03-E23-004` |
| Parent | [I03-E23 — Tips and service fee](I03-E23-tips-and-service-fee-backlog.md) |
| Status | Proposed |
| Priority | High |
| Evidence | Approved; Planned |
| Created | 2026-12-04 |
| Last updated | 2026-12-04 |
| Completed | Not completed |

## Scope

After delivery the customer may add a tip, paid by card or credits, as a step of its own, once,
with or without a rating; a customer who tipped at checkout may tip again (FND-80; FND-100,
U226).

## Acceptance criteria

- The tip step offers the same tip choices as checkout: 5, 10 or 15% of the food total, or a
  custom amount.
- A tip after delivery is paid by card or credits, never cash, and a failed payment leaves no tip
  recorded.
- A tip after delivery can be added once per order (FND-100, answering U190).
- The tip shows on the order's receipt.
- The tip after delivery is its own step, added once, with or without a rating, whether the
  rating is sent, skipped or not given yet (FND-100, U226, the builder's call).
- Loading and error states are shown, and empty states where a list can be empty; when a call
  fails, as the fake's "fail the next call" switch makes it, the customer is told and can try again
  (FND-54).
- The screens work at the phone and tablet sizes, meet WCAG 2.2 AA, give every control an
  accessible name (REQ-PLAT-13), and take their words from the text catalogue.

## Dependencies

- [I03-E23-003 — Tip the driver at checkout](I03-E23-003-tip-the-driver-at-checkout.md)
- [I03-E08-004 — Rate an order](../I03-E08-after-delivery/I03-E08-004-rate-an-order.md)
- [I03-E18 — Card payments](../I03-E18-card-payments/I03-E18-card-payments-backlog.md)
- [I03-E20 — Credits and wallet](../I03-E20-credits-and-wallet/I03-E20-credits-and-wallet-backlog.md)
- [I02-E08-005 — Pricing engine](../../I02-foundations/I02-E08-fakes-for-the-extended-features/I02-E08-005-pricing-engine.md)
- [I02-E08-011 — Checkout quote and placing with the new price parts](../../I02-foundations/I02-E08-fakes-for-the-extended-features/I02-E08-011-checkout-quote-and-placing-with-the-new-price-parts.md)

## Sources and evidence

- [Project foundation: FND-80](../../../design/decisions/project-foundation.md#fnd-80--tipping-the-driver)
- [Project foundation: FND-67](../../../design/decisions/project-foundation.md#fnd-67--spending-credits-at-checkout)
- [Project foundation: FND-79](../../../design/decisions/project-foundation.md#fnd-79--orders-can-be-paid-by-card-or-cash)
- [Project foundation: FND-54](../../../design/decisions/project-foundation.md#fnd-54--the-finished-app-has-more-features-all-production-ready)
- [Requirements: Platforms and layout](../../../design/requirements.md#platforms-and-layout)
- [Requirements: Service fee](../../../design/requirements.md#service-fee)
- [Requirements: Tips](../../../design/requirements.md#tips)
- [Project foundation: FND-100](../../../design/decisions/project-foundation.md#fnd-100--rules-the-extended-features-need)

## Status history

- 2026-12-04 — Created as Proposed.
- 2026-12-04 — Rule of FND-100 added (U190).
- 2026-12-04 — The open question is settled by U226 (FND-100), the builder's call: the tip after
  delivery is its own step, once, with or without a rating; scope and criteria updated.
