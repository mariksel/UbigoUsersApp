# I03-E06-002 — Order summary and price breakdown

| Field | Value |
| --- | --- |
| ID | `I03-E06-002` |
| Parent | [I03-E06 — Checkout](I03-E06-checkout-backlog.md) |
| Status | Proposed |
| Priority | High |
| Evidence | Approved; Planned |
| Created | 2026-12-03 |
| Last updated | 2026-12-04 |
| Completed | Not completed |

## Scope

Checkout shows the delivery address (changeable), the items of each restaurant, the estimated
delivery time and the price breakdown in ALL: the items subtotal, the delivery fee with a surcharge
of 100 ALL for each extra restaurant (FND-58), the service fee (FND-81), the promotions applied
(FND-65, FND-70), the tip (FND-80), the credits used (FND-67) and the total, with the amount left
to pay. The customer pays by card or cash on delivery, with the optional amount the customer will
pay with for cash (FND-79, which replaces FND-8's cash-only rule). The choices that set these lines
are I03-E06-005; the promotions, credits, card payment, tip and service fee are built in I03-E19,
I03-E20, I03-E18 and I03-E23.

## Acceptance criteria

- The breakdown shows the items subtotal, the delivery fee and its surcharges, the service fee, the
  promotions applied, the tip, the credits used and the total, in ALL (FND-58, FND-65, FND-67,
  FND-80, FND-81).
- Cash on delivery is one of two ways to pay, beside card (FND-79); the amount to pay in cash is
  shown, and it is 0 ALL when credits cover the whole total (FND-67).
- The address can be changed to another saved address or a new one.
- How the service fee is worked out is in
  [I03-E23-002 — Service fee in the price breakdown](../I03-E23-tips-and-service-fee/I03-E23-002-service-fee-in-the-price-breakdown.md),
  and the tip in
  [I03-E23-003 — Tip the driver at checkout](../I03-E23-tips-and-service-fee/I03-E23-003-tip-the-driver-at-checkout.md).
- Loading and error states are shown, and empty states where a list can be empty; when a call
  fails, as the fake's "fail the next call" switch makes it, the customer is told and can try again
  (FND-54).
- The screens work at the phone and tablet sizes, meet WCAG 2.2 AA, give every control an
  accessible name (REQ-PLAT-13), and take their words from the text catalogue.

## Dependencies

- [I03-E06-001 — Design the checkout screens](I03-E06-001-design-the-checkout-screens.md)
- [I03-E05-003 — Change quantities and add a note](../I03-E05-cart/I03-E05-003-change-quantities-and-add-a-note.md)
- [I03-E02-004 — Choose the current delivery address](../I03-E02-delivery-address/I03-E02-004-choose-the-current-delivery-address.md)
- [I02-E08-005 — Pricing engine](../../I02-foundations/I02-E08-fakes-for-the-extended-features/I02-E08-005-pricing-engine.md)
- [I02-E08-011 — Checkout quote and placing with the new price parts](../../I02-foundations/I02-E08-fakes-for-the-extended-features/I02-E08-011-checkout-quote-and-placing-with-the-new-price-parts.md)

## Sources and evidence

- [Project foundation: FND-8](../../../design/decisions/project-foundation.md#fnd-8--payment)
- [Project foundation: FND-11](../../../design/decisions/project-foundation.md#fnd-11--launch-market)
- [Project foundation: FND-54](../../../design/decisions/project-foundation.md#fnd-54--the-finished-app-has-more-features-all-production-ready)
- [Project foundation: FND-58](../../../design/decisions/project-foundation.md#fnd-58--delivery-fee-for-a-delivery-from-several-restaurants)
- [Project foundation: FND-65](../../../design/decisions/project-foundation.md#fnd-65--kinds-of-promotions-and-earned-credits)
- [Project foundation: FND-67](../../../design/decisions/project-foundation.md#fnd-67--spending-credits-at-checkout)
- [Project foundation: FND-70](../../../design/decisions/project-foundation.md#fnd-70--combining-promotions)
- [Project foundation: FND-79](../../../design/decisions/project-foundation.md#fnd-79--orders-can-be-paid-by-card-or-cash)
- [Project foundation: FND-80](../../../design/decisions/project-foundation.md#fnd-80--tipping-the-driver)
- [Project foundation: FND-81](../../../design/decisions/project-foundation.md#fnd-81--a-service-fee-and-no-other-extra-fees)
- [Project foundation: FND-100](../../../design/decisions/project-foundation.md#fnd-100--rules-the-extended-features-need)
- [Requirements: Checkout](../../../design/requirements.md#checkout)
- [Requirements: Platforms and layout](../../../design/requirements.md#platforms-and-layout)

## Status history

- 2026-12-03 — Created as Proposed.
- 2026-12-04 — Scope updated for FND-54, FND-58, FND-65, FND-67, FND-70, FND-79, FND-80 and FND-81
  (FND-98).
- 2026-12-04 — Service fee criteria shared with I03-E23-002 moved there, so each rule lives in one
  item; the question on the service fee and tip, answered by FND-100 (U149), is settled in
  I03-E23-002 and I03-E23-003.
