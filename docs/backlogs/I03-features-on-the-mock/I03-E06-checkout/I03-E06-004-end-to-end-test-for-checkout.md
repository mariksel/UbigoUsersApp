# I03-E06-004 — End-to-end test for checkout

| Field | Value |
| --- | --- |
| ID | `I03-E06-004` |
| Parent | [I03-E06 — Checkout](I03-E06-checkout-backlog.md) |
| Status | Proposed |
| Priority | High |
| Evidence | Approved; Planned |
| Created | 2026-12-03 |
| Last updated | 2026-12-04 |
| Completed | Not completed |

## Scope

A Playwright test that walks through the checkout requirements against the fakes, starting from
reset demo data, in Chromium at the phone, tablet and desktop sizes (FND-32, FND-94).

## Acceptance criteria

- Each requirement in the checkout section is covered by a step of the test.
- Each acceptance criterion of the epic's use-case items is covered by a step of the test,
  including the refusals, error states and empty states (FND-54).
- The test covers a checkout by card and one in cash, credits covering part and all of the total, a
  tip, the service fee, pickup, a scheduled slot, the 18+ confirmation and the refusal of a sixth
  order in progress (FND-64, FND-67, FND-73, FND-74, FND-79, FND-80, FND-81, FND-87).
- The test passes at the phone, tablet and desktop sizes and runs in `npm run check`.

## Dependencies

- [I03-E06-002 — Order summary and price breakdown](I03-E06-002-order-summary-and-price-breakdown.md)
- [I03-E06-003 — Place the order](I03-E06-003-place-the-order.md)
- [I03-E06-005 — Checkout choices: delivery or pickup, time, payment, credits and tip](I03-E06-005-checkout-choices-delivery-or-pickup-time-payment-credits-and-tip.md)
- [I03-E14-002 — Choose as soon as possible or a delivery slot](../I03-E14-scheduled-orders/I03-E14-002-choose-as-soon-as-possible-or-a-delivery-slot.md)
- [I03-E15-002 — Choose pickup at checkout](../I03-E15-pickup/I03-E15-002-choose-pickup-at-checkout.md)
- [I03-E18-003 — Pay for an order by card](../I03-E18-card-payments/I03-E18-003-pay-for-an-order-by-card.md)
- [I03-E20-004 — Use credits at checkout](../I03-E20-credits-and-wallet/I03-E20-004-use-credits-at-checkout.md)
- [I03-E23-002 — Service fee in the price breakdown](../I03-E23-tips-and-service-fee/I03-E23-002-service-fee-in-the-price-breakdown.md)
- [I03-E23-003 — Tip the driver at checkout](../I03-E23-tips-and-service-fee/I03-E23-003-tip-the-driver-at-checkout.md)

## Sources and evidence

- [Project foundation: FND-32](../../../design/decisions/project-foundation.md#fnd-32--supported-browsers-and-devices-for-now)
- [Project foundation: FND-54](../../../design/decisions/project-foundation.md#fnd-54--the-finished-app-has-more-features-all-production-ready)
- [Project foundation: FND-64](../../../design/decisions/project-foundation.md#fnd-64--up-to-five-orders-in-progress-at-once)
- [Project foundation: FND-67](../../../design/decisions/project-foundation.md#fnd-67--spending-credits-at-checkout)
- [Project foundation: FND-73](../../../design/decisions/project-foundation.md#fnd-73--scheduled-orders-same-day)
- [Project foundation: FND-74](../../../design/decisions/project-foundation.md#fnd-74--pickup)
- [Project foundation: FND-79](../../../design/decisions/project-foundation.md#fnd-79--orders-can-be-paid-by-card-or-cash)
- [Project foundation: FND-80](../../../design/decisions/project-foundation.md#fnd-80--tipping-the-driver)
- [Project foundation: FND-81](../../../design/decisions/project-foundation.md#fnd-81--a-service-fee-and-no-other-extra-fees)
- [Project foundation: FND-87](../../../design/decisions/project-foundation.md#fnd-87--age-restricted-products)
- [Project foundation: FND-94](../../../design/decisions/project-foundation.md#fnd-94--the-software-must-be-developable-in-the-devbox-environment)
- [Requirements: Checkout](../../../design/requirements.md#checkout)

## Status history

- 2026-12-03 — Created as Proposed.
- 2026-12-04 — Scope updated for FND-54, FND-64, FND-67, FND-73, FND-74, FND-79, FND-80, FND-81,
  FND-87 and FND-94 (FND-98).
