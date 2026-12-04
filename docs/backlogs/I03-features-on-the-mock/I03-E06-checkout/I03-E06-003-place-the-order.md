# I03-E06-003 — Place the order

| Field | Value |
| --- | --- |
| ID | `I03-E06-003` |
| Parent | [I03-E06 — Checkout](I03-E06-checkout-backlog.md) |
| Status | Proposed |
| Priority | High |
| Evidence | Approved; Planned |
| Created | 2026-12-03 |
| Last updated | 2026-12-04 |
| Completed | Not completed |

## Scope

Place the order through the orders port once, signed in; refuse it with a clear reason when it
cannot be placed; then empty the cart and open tracking.

A customer can have up to five separate orders in progress; a sixth is refused until one is
delivered, declined or cancelled, and a delivery from several restaurants counts as one (FND-64).
An order holding 18+ items is placed only after the customer confirms being 18 or over (FND-87). A
card payment is taken as I03-E18-003 builds (FND-79).

## Acceptance criteria

- Placing asks for sign-in when signed out (FND-14).
- Pressing place order twice creates one order.
- A closed restaurant, unavailable item or unserved address gives a clear reason.
- After placing, the cart is empty and the tracking screen opens.
- With five orders in progress, placing a sixth is refused with the reason; once one of them is
  delivered, declined or cancelled, the order can be placed. A delivery from several restaurants
  counts as one order (FND-64).
- An order holding 18+ items cannot be placed until the customer confirms being 18 or over
  (FND-87).
- Delivery, pickup and hosted group orders all count toward the five (FND-100, answering U152);
  when a scheduled order starts to count is in
  [I03-E14-003 — A scheduled order until the restaurant accepts it](../I03-E14-scheduled-orders/I03-E14-003-a-scheduled-order-until-the-restaurant-accepts-it.md).
- Loading and error states are shown, and empty states where a list can be empty; when a call
  fails, as the fake's "fail the next call" switch makes it, the customer is told and can try again
  (FND-54).
- The screens work at the phone and tablet sizes, meet WCAG 2.2 AA, give every control an
  accessible name (REQ-PLAT-13), and take their words from the text catalogue.

## Dependencies

- [I03-E06-002 — Order summary and price breakdown](I03-E06-002-order-summary-and-price-breakdown.md)
- [I03-E01-003 — Sign-in when placing an order](../I03-E01-sign-in-and-account/I03-E01-003-sign-in-when-placing-an-order.md)
- [I02-E04-008 — Orders fake with accept, decline, cancel and progress](../../I02-foundations/I02-E04-fake-backend/I02-E04-008-orders-fake.md)
- [I02-E08-011 — Checkout quote and placing with the new price parts](../../I02-foundations/I02-E08-fakes-for-the-extended-features/I02-E08-011-checkout-quote-and-placing-with-the-new-price-parts.md)
- [I02-E08-017 — Five orders in progress at once](../../I02-foundations/I02-E08-fakes-for-the-extended-features/I02-E08-017-five-orders-in-progress-at-once.md)
- [I02-E08-024 — Delivery instructions, leave at the door and the 18+ handover](../../I02-foundations/I02-E08-fakes-for-the-extended-features/I02-E08-024-delivery-instructions-leave-at-the-door-and-the-18-handover.md)

## Sources and evidence

- [Project foundation: FND-8](../../../design/decisions/project-foundation.md#fnd-8--payment)
- [Project foundation: FND-14](../../../design/decisions/project-foundation.md#fnd-14--when-sign-in-is-required)
- [Project foundation: O-3](../../../design/decisions/project-foundation.md#o-3--backend-api-conventions)
- [Project foundation: FND-54](../../../design/decisions/project-foundation.md#fnd-54--the-finished-app-has-more-features-all-production-ready)
- [Project foundation: FND-64](../../../design/decisions/project-foundation.md#fnd-64--up-to-five-orders-in-progress-at-once)
- [Project foundation: FND-73](../../../design/decisions/project-foundation.md#fnd-73--scheduled-orders-same-day)
- [Project foundation: FND-79](../../../design/decisions/project-foundation.md#fnd-79--orders-can-be-paid-by-card-or-cash)
- [Project foundation: FND-87](../../../design/decisions/project-foundation.md#fnd-87--age-restricted-products)
- [Project foundation: FND-100](../../../design/decisions/project-foundation.md#fnd-100--rules-the-extended-features-need)
- [Requirements: Checkout](../../../design/requirements.md#checkout)
- [Requirements: Platforms and layout](../../../design/requirements.md#platforms-and-layout)

## Status history

- 2026-12-03 — Created as Proposed.
- 2026-12-04 — Scope updated for FND-54, FND-64, FND-73, FND-79 and FND-87 (FND-98).
- 2026-12-04 — Question answered by FND-100 (U152); criteria updated, and the rule for scheduled
  orders lives in I03-E14-003.
