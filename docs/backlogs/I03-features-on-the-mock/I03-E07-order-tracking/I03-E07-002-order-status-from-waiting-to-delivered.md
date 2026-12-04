# I03-E07-002 — Order status from waiting to delivered

| Field | Value |
| --- | --- |
| ID | `I03-E07-002` |
| Parent | [I03-E07 — Order tracking](I03-E07-order-tracking-backlog.md) |
| Status | Proposed |
| Priority | High |
| Evidence | Approved; Planned |
| Created | 2026-12-03 |
| Last updated | 2026-12-04 |
| Completed | Not completed |

## Scope

The tracking screen shows the order waiting for the restaurant, then accepted with the preparation
time or declined with a reason, and each later status with its time, the items, total and amount
to pay in cash (FND-15).

A delivery from several restaurants is tracked on one screen with one arrival time, and each
restaurant's part shows its own status: waiting, preparing, picked up, declined or cancelled
(FND-62); a restaurant here is any restaurant or shop (FND-86). If one restaurant declines while
others accept, the accepted parts go ahead, and the declined part is dropped with its items and
surcharge and the customer told why (FND-59). The amount to pay follows the way of paying (FND-79),
and credits follow FND-69 when a part drops. I03-E13 builds the rest of the combined delivery on
this screen.

## Acceptance criteria

- Each customer-facing status on the requirements page is shown with its time; a delivery from
  several restaurants also shows each part's status: waiting, preparing, picked up, declined or
  cancelled (FND-62).
- A decline shows the reason.
- Active orders can be reopened from the home screen and the order history.
- What a declined part does to the other parts, the total and the fee is in
  [I03-E13-004 — One restaurant declines while the others accept](../I03-E13-combined-deliveries-and-add-ons/I03-E13-004-one-restaurant-declines-while-the-others-accept.md).
- An order paid by card shows no amount to pay in cash (FND-79).
- How a card payment and credits come back when an order is declined or a part drops is in
  [I03-E18-003 — Pay for an order by card](../I03-E18-card-payments/I03-E18-003-pay-for-an-order-by-card.md)
  and
  [I03-E20-005 — Credits come back when an order does not go ahead](../I03-E20-credits-and-wallet/I03-E20-005-credits-come-back-when-an-order-does-not-go-ahead.md).
- Loading and error states are shown, and empty states where a list can be empty; when a call
  fails, as the fake's "fail the next call" switch makes it, the customer is told and can try again
  (FND-54).
- The screens work at the phone and tablet sizes, meet WCAG 2.2 AA, give every control an
  accessible name (REQ-PLAT-13), and take their words from the text catalogue.

## Dependencies

- [I03-E07-001 — Design the order tracking screens](I03-E07-001-design-the-order-tracking-screens.md)
- [I02-E04-008 — Orders fake with accept, decline, cancel and progress](../../I02-foundations/I02-E04-fake-backend/I02-E04-008-orders-fake.md)
- [I02-E08-012 — Combined deliveries: parts, answers and cancelling](../../I02-foundations/I02-E08-fakes-for-the-extended-features/I02-E08-012-combined-deliveries-parts-answers-and-cancelling.md)

## Sources and evidence

- [Project foundation: FND-8](../../../design/decisions/project-foundation.md#fnd-8--payment)
- [Project foundation: FND-15](../../../design/decisions/project-foundation.md#fnd-15--restaurant-accepts-or-declines)
- [Project foundation: FND-54](../../../design/decisions/project-foundation.md#fnd-54--the-finished-app-has-more-features-all-production-ready)
- [Project foundation: FND-59](../../../design/decisions/project-foundation.md#fnd-59--one-restaurant-declining-does-not-stop-the-others)
- [Project foundation: FND-62](../../../design/decisions/project-foundation.md#fnd-62--tracking-a-combined-delivery)
- [Project foundation: FND-69](../../../design/decisions/project-foundation.md#fnd-69--credits-come-back-when-an-order-does-not-go-ahead)
- [Project foundation: FND-79](../../../design/decisions/project-foundation.md#fnd-79--orders-can-be-paid-by-card-or-cash)
- [Project foundation: FND-86](../../../design/decisions/project-foundation.md#fnd-86--a-marketplace-of-any-kind-of-shop)
- [Project foundation: FND-100](../../../design/decisions/project-foundation.md#fnd-100--rules-the-extended-features-need)
- [Requirements: Order tracking](../../../design/requirements.md#order-tracking)
- [Requirements: Platforms and layout](../../../design/requirements.md#platforms-and-layout)

## Status history

- 2026-12-03 — Created as Proposed.
- 2026-12-04 — Scope updated for FND-54, FND-59, FND-62, FND-69, FND-79 and FND-86 (FND-98).
- 2026-12-04 — Criteria shared with I03-E13-004 and I03-E20-005 moved there, so each rule lives in
  one item; the question on card payments, answered by FND-100 (U147, U148), is settled in
  I03-E18-003 and I03-E20-005.
