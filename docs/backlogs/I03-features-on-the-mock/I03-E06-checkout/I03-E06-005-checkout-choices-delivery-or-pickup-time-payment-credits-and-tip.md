# I03-E06-005 — Checkout choices: delivery or pickup, time, payment, credits and tip

| Field | Value |
| --- | --- |
| ID | `I03-E06-005` |
| Parent | [I03-E06 — Checkout](I03-E06-checkout-backlog.md) |
| Status | Proposed |
| Priority | High |
| Evidence | Approved; Planned; Undecided |
| Created | 2026-12-04 |
| Last updated | 2026-12-04 |
| Completed | Not completed |

## Scope

Checkout offers the choices that the extended features add and keeps them consistent with each
other: delivery or pickup, where pickup is only for a single-restaurant order and has no delivery
fee (FND-74); "as soon as possible" or a 15-minute delivery slot later the same day within the
restaurant's opening hours (FND-73); card or cash on delivery (FND-79); "Use credits", off until
the customer turns it on (FND-67); and a tip of 5, 10 or 15% of the food total or a custom amount
(FND-80). Each choice's own behaviour is built in I03-E15, I03-E14, I03-E18, I03-E20 and I03-E23,
and "leave at the door" (FND-89) in I03-E28-003; this item puts them on one checkout.

## Acceptance criteria

- Checkout shows all five choices on one screen; each choice's own rules are in its item:
  [I03-E15-002 — Choose pickup at checkout](../I03-E15-pickup/I03-E15-002-choose-pickup-at-checkout.md),
  [I03-E14-002 — Choose as soon as possible or a delivery slot](../I03-E14-scheduled-orders/I03-E14-002-choose-as-soon-as-possible-or-a-delivery-slot.md),
  [I03-E18-003 — Pay for an order by card](../I03-E18-card-payments/I03-E18-003-pay-for-an-order-by-card.md),
  [I03-E20-004 — Use credits at checkout](../I03-E20-credits-and-wallet/I03-E20-004-use-credits-at-checkout.md)
  and
  [I03-E23-003 — Tip the driver at checkout](../I03-E23-tips-and-service-fee/I03-E23-003-tip-the-driver-at-checkout.md).
- Each choice updates the price breakdown of I03-E06-002 at once: pickup removes the delivery fee,
  and the tip and the credits used show as their own lines (FND-67, FND-74, FND-80).
- **Undecided**, for the user before this item is Ready: which way of paying is chosen when
  checkout opens.
- Loading and error states are shown, and empty states where a list can be empty; when a call
  fails, as the fake's "fail the next call" switch makes it, the customer is told and can try again
  (FND-54).
- The screens work at the phone and tablet sizes, meet WCAG 2.2 AA, give every control an
  accessible name (REQ-PLAT-13), and take their words from the text catalogue.

## Dependencies

- [I03-E06-002 — Order summary and price breakdown](I03-E06-002-order-summary-and-price-breakdown.md)
- [I03-E06-001 — Design the checkout screens](I03-E06-001-design-the-checkout-screens.md)
- [I03-E18-002 — Save and manage cards](../I03-E18-card-payments/I03-E18-002-save-and-manage-cards.md)
- [I03-E15-002 — Choose pickup at checkout](../I03-E15-pickup/I03-E15-002-choose-pickup-at-checkout.md)
- [I03-E14-002 — Choose as soon as possible or a delivery slot](../I03-E14-scheduled-orders/I03-E14-002-choose-as-soon-as-possible-or-a-delivery-slot.md)
- [I03-E18-003 — Pay for an order by card](../I03-E18-card-payments/I03-E18-003-pay-for-an-order-by-card.md)
- [I03-E20-004 — Use credits at checkout](../I03-E20-credits-and-wallet/I03-E20-004-use-credits-at-checkout.md)
- [I03-E23-003 — Tip the driver at checkout](../I03-E23-tips-and-service-fee/I03-E23-003-tip-the-driver-at-checkout.md)
- [I02-E08-011 — Checkout quote and placing with the new price parts](../../I02-foundations/I02-E08-fakes-for-the-extended-features/I02-E08-011-checkout-quote-and-placing-with-the-new-price-parts.md)
- [I02-E08-015 — Scheduled orders](../../I02-foundations/I02-E08-fakes-for-the-extended-features/I02-E08-015-scheduled-orders.md)
- [I02-E08-016 — Pickup](../../I02-foundations/I02-E08-fakes-for-the-extended-features/I02-E08-016-pickup.md)

## Sources and evidence

- [Project foundation: FND-54](../../../design/decisions/project-foundation.md#fnd-54--the-finished-app-has-more-features-all-production-ready)
- [Project foundation: FND-67](../../../design/decisions/project-foundation.md#fnd-67--spending-credits-at-checkout)
- [Project foundation: FND-73](../../../design/decisions/project-foundation.md#fnd-73--scheduled-orders-same-day)
- [Project foundation: FND-74](../../../design/decisions/project-foundation.md#fnd-74--pickup)
- [Project foundation: FND-79](../../../design/decisions/project-foundation.md#fnd-79--orders-can-be-paid-by-card-or-cash)
- [Project foundation: FND-80](../../../design/decisions/project-foundation.md#fnd-80--tipping-the-driver)
- [Project foundation: FND-89](../../../design/decisions/project-foundation.md#fnd-89--delivery-instructions-and-leave-at-the-door)
- [Project foundation: FND-100](../../../design/decisions/project-foundation.md#fnd-100--rules-the-extended-features-need)
- [Requirements: Checkout](../../../design/requirements.md#checkout)
- [Requirements: Platforms and layout](../../../design/requirements.md#platforms-and-layout)

## Status history

- 2026-12-04 — Created as Proposed.
- 2026-12-04 — Questions answered by FND-100 (U145, U150, U153) and settled in I03-E15-002,
  I03-E23-003 and I03-E14-002. Criteria shared with I03-E14-002, I03-E15-002, I03-E18-003,
  I03-E20-004 and I03-E23-003 moved there, so each rule lives in one item, and those items added as
  dependencies.
