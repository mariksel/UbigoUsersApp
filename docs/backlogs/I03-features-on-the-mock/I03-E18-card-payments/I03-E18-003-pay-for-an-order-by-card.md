# I03-E18-003 — Pay for an order by card

| Field | Value |
| --- | --- |
| ID | `I03-E18-003` |
| Parent | [I03-E18 — Card payments](I03-E18-card-payments-backlog.md) |
| Status | Proposed |
| Priority | High |
| Evidence | Approved; Planned |
| Created | 2026-12-04 |
| Last updated | 2026-12-04 |
| Completed | Not completed |

## Scope

At checkout the customer pays by a saved card, paid in the app, or cash on delivery; credits work
with both (FND-79, FND-67).

The card is charged in full when the order is placed, and any later drop in the total is refunded
to the card (FND-100). For an order paid by card and credits, I03-E20-005 says what comes back
first.

## Acceptance criteria

- Checkout offers a saved card or cash on delivery.
- An order paid by card is paid in the app, and the driver collects nothing.
- The card is charged in full when the order is placed (FND-100, answering U147).
- Any later drop in the total, such as a declined or cancelled part, a cancelled order or a
  sold-out item, is refunded to the card (FND-100, answering U147).
- A refund to the card shows Refunded and says it arrives in 5 to 10 days (FND-100, answering
  U209).
- A card payment the fake provider refuses places no order; the customer is told why and can choose
  another card or cash.
- Credits can be used with either way of paying (FND-67).
- Loading and error states are shown, and empty states where a list can be empty; when a call
  fails, as the fake's "fail the next call" switch makes it, the customer is told and can try
  again.
- The screens work at the phone and tablet sizes, meet WCAG 2.2 AA, give every control an
  accessible name (REQ-PLAT-13), and take their words from the text catalogue.

## Dependencies

- [I03-E18-002 — Save and manage cards](I03-E18-002-save-and-manage-cards.md)
- [I03-E06-002 — Order summary and price breakdown](../I03-E06-checkout/I03-E06-002-order-summary-and-price-breakdown.md)
- [I03-E06-003 — Place the order](../I03-E06-checkout/I03-E06-003-place-the-order.md)
- [I02-E08-008 — Card payments and refunds](../../I02-foundations/I02-E08-fakes-for-the-extended-features/I02-E08-008-card-payments-and-refunds.md)

## Sources and evidence

- [Project foundation: FND-79](../../../design/decisions/project-foundation.md#fnd-79--orders-can-be-paid-by-card-or-cash)
- [Project foundation: FND-67](../../../design/decisions/project-foundation.md#fnd-67--spending-credits-at-checkout)
- [Project foundation: FND-69](../../../design/decisions/project-foundation.md#fnd-69--credits-come-back-when-an-order-does-not-go-ahead)
- [Project foundation: FND-54](../../../design/decisions/project-foundation.md#fnd-54--the-finished-app-has-more-features-all-production-ready)
- [Project foundation: FND-100](../../../design/decisions/project-foundation.md#fnd-100--rules-the-extended-features-need)
- [Requirements: Platforms and layout](../../../design/requirements.md#platforms-and-layout)
- [Orders module](../../../design/modules/orders.md)

## Status history

- 2026-12-04 — Created as Proposed.
- 2026-12-04 — Questions answered by FND-100 (U147); criteria updated, with the card-and-credits
  case in I03-E20-005. The way-of-paying choice shared with I03-E06-005 now lives here only.
- 2026-12-04 — Criterion added from I02-E08-008: how a refund to the card is shown, which needs
  these screens.
