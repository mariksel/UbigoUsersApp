# I03-E15-002 — Choose pickup at checkout

| Field | Value |
| --- | --- |
| ID | `I03-E15-002` |
| Parent | [I03-E15 — Pickup](I03-E15-pickup-backlog.md) |
| Status | Proposed |
| Priority | High |
| Evidence | Approved; Planned |
| Created | 2026-12-04 |
| Last updated | 2026-12-04 |
| Completed | Not completed |

## Scope

At checkout the customer chooses delivery or pickup. Pickup is only for a single-restaurant order
and has no delivery fee (FND-74). A pickup order is paid like a delivery: by card in the app, or in
cash at the counter on collection, with any credits chosen at checkout taken off (FND-100, which
amends FND-74 to match FND-79). A pickup order pays no service fee and offers no tip (FND-100);
I03-E23-002 and I03-E23-003 hold those rules.

## Acceptance criteria

- Checkout offers delivery or pickup.
- Pickup is not offered for a cart with several restaurants, and the customer is told why.
- A pickup order has no delivery fee, and the checkout shows the restaurant's address.
- A pickup order can be paid by card in the app, or in cash at the counter on collection (FND-100,
  answering U145).
- The amount to pay at the counter is the total less any credits chosen at checkout (FND-67).
- The service fee and tip of a pickup order are in
  [I03-E23-002 — Service fee in the price breakdown](../I03-E23-tips-and-service-fee/I03-E23-002-service-fee-in-the-price-breakdown.md)
  and
  [I03-E23-003 — Tip the driver at checkout](../I03-E23-tips-and-service-fee/I03-E23-003-tip-the-driver-at-checkout.md).
- Loading and error states are shown, and empty states where a list can be empty; when a call
  fails, as the fake's "fail the next call" switch makes it, the customer is told and can try
  again.
- The screens work at the phone and tablet sizes, meet WCAG 2.2 AA, give every control an
  accessible name (REQ-PLAT-13), and take their words from the text catalogue.

## Dependencies

- [I03-E15-001 — Design the pickup screens](I03-E15-001-design-the-pickup-screens.md)
- [I03-E06-002 — Order summary and price breakdown](../I03-E06-checkout/I03-E06-002-order-summary-and-price-breakdown.md)
- [I03-E06-003 — Place the order](../I03-E06-checkout/I03-E06-003-place-the-order.md)
- [I02-E08-016 — Pickup](../../I02-foundations/I02-E08-fakes-for-the-extended-features/I02-E08-016-pickup.md)

## Sources and evidence

- [Project foundation: FND-74](../../../design/decisions/project-foundation.md#fnd-74--pickup)
- [Project foundation: FND-67](../../../design/decisions/project-foundation.md#fnd-67--spending-credits-at-checkout)
- [Project foundation: FND-79](../../../design/decisions/project-foundation.md#fnd-79--orders-can-be-paid-by-card-or-cash)
- [Project foundation: FND-80](../../../design/decisions/project-foundation.md#fnd-80--tipping-the-driver)
- [Project foundation: FND-54](../../../design/decisions/project-foundation.md#fnd-54--the-finished-app-has-more-features-all-production-ready)
- [Project foundation: FND-100](../../../design/decisions/project-foundation.md#fnd-100--rules-the-extended-features-need)
- [Requirements: Platforms and layout](../../../design/requirements.md#platforms-and-layout)
- [Orders module](../../../design/modules/orders.md)

## Status history

- 2026-12-04 — Created as Proposed.
- 2026-12-04 — Questions answered by FND-100 (U145, U150); criteria updated, with the pickup
  service fee and tip rules in I03-E23-002 and I03-E23-003. The delivery-or-pickup choice shared
  with I03-E06-005 now lives here only.
