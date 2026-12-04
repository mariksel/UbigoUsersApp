# I03-E23-002 — Service fee in the price breakdown

| Field | Value |
| --- | --- |
| ID | `I03-E23-002` |
| Parent | [I03-E23 — Tips and service fee](I03-E23-tips-and-service-fee-backlog.md) |
| Status | Proposed |
| Priority | High |
| Evidence | Approved; Planned |
| Created | 2026-12-04 |
| Last updated | 2026-12-04 |
| Completed | Not completed |

## Scope

The checkout price breakdown and the receipt show a service fee of 5% of the food total, at least
50 ALL and at most 200 ALL; no small-order, busy-time or long-distance fee exists (FND-81). The
food total is taken after promotions and the fee is rounded up to the next 10 ALL; Ubigo products
added to a restaurant or shop order count toward the food total, and a pickup order pays no service
fee (FND-100).

## Acceptance criteria

- The service fee is 5% of the food total after promotions, rounded up to the next 10 ALL (47
  becomes 50), then raised to 50 ALL when lower and cut to 200 ALL when higher (FND-100, answering
  U149).
- Ubigo products added to a restaurant or shop order count toward the food total the service fee
  is taken from (FND-100, answering U150).
- A pickup order pays no service fee (FND-100, answering U150).
- The service fee is a separate line in the checkout price breakdown and on the receipt, and is
  part of the total.
- The service fee is worked out again on the remaining food when a part of a combined delivery
  drops, with the same rounding and bounds, and the difference is refunded (FND-100, answering
  U203).
- No other extra fee appears besides the delivery fee, the multi-restaurant surcharges and the
  service fee.
- Loading and error states are shown, and empty states where a list can be empty; when a call
  fails, as the fake's "fail the next call" switch makes it, the customer is told and can try again
  (FND-54).
- The screens work at the phone and tablet sizes, meet WCAG 2.2 AA, give every control an
  accessible name (REQ-PLAT-13), and take their words from the text catalogue.

## Dependencies

- [I03-E23-001 — Design the tip and service fee screens](I03-E23-001-design-the-tip-and-service-fee-screens.md)
- [I03-E06-002 — Order summary and price breakdown](../I03-E06-checkout/I03-E06-002-order-summary-and-price-breakdown.md)
- [I03-E15-002 — Choose pickup at checkout](../I03-E15-pickup/I03-E15-002-choose-pickup-at-checkout.md)
- [I02-E08-005 — Pricing engine](../../I02-foundations/I02-E08-fakes-for-the-extended-features/I02-E08-005-pricing-engine.md)
- [I02-E08-011 — Checkout quote and placing with the new price parts](../../I02-foundations/I02-E08-fakes-for-the-extended-features/I02-E08-011-checkout-quote-and-placing-with-the-new-price-parts.md)

## Sources and evidence

- [Project foundation: FND-81](../../../design/decisions/project-foundation.md#fnd-81--a-service-fee-and-no-other-extra-fees)
- [Project foundation: FND-59](../../../design/decisions/project-foundation.md#fnd-59--one-restaurant-declining-does-not-stop-the-others)
- [Project foundation: FND-54](../../../design/decisions/project-foundation.md#fnd-54--the-finished-app-has-more-features-all-production-ready)
- [Project foundation: FND-100](../../../design/decisions/project-foundation.md#fnd-100--rules-the-extended-features-need)
- [Requirements: Platforms and layout](../../../design/requirements.md#platforms-and-layout)
- [Requirements: Service fee](../../../design/requirements.md#service-fee)
- [Requirements: Tips](../../../design/requirements.md#tips)

## Status history

- 2026-12-04 — Created as Proposed.
- 2026-12-04 — Questions answered by FND-100 (U149, U150); criteria updated, and I03-E15-002
  added as a dependency for the pickup rule. The service fee criteria shared with I03-E06-002 now
  live here only.
- 2026-12-04 — The service fee on a dropped part now cites FND-100 (U203), not FND-59, which does
  not mention it.
