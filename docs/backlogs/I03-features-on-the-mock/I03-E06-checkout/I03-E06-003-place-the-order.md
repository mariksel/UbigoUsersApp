# I03-E06-003 — Place the order

| Field | Value |
| --- | --- |
| ID | `I03-E06-003` |
| Parent | [I03-E06 — Checkout](I03-E06-checkout-backlog.md) |
| Status | Proposed |
| Priority | High |
| Evidence | Approved; Planned |
| Created | 2026-12-03 |
| Last updated | 2026-12-03 |
| Completed | Not completed |

## Scope

Place the order through the orders port once, signed in; refuse it with a clear reason when it
cannot be placed; then empty the cart and open tracking.

## Acceptance criteria

- Placing asks for sign-in when signed out (FND-14).
- Pressing place order twice creates one order.
- A closed restaurant, unavailable item or unserved address gives a clear reason.
- After placing, the cart is empty and the tracking screen opens.

## Dependencies

- [I03-E06-002 — Order summary and price breakdown](I03-E06-002-order-summary-and-price-breakdown.md)
- [I03-E01-003 — Sign-in when placing an order](../I03-E01-sign-in-and-account/I03-E01-003-sign-in-when-placing-an-order.md)
- [I02-E04-008 — Orders fake with accept, decline, cancel and progress](../../I02-foundations/I02-E04-fake-backend/I02-E04-008-orders-fake.md)

## Sources and evidence

- [Project foundation: FND-8](../../../design/decisions/project-foundation.md#fnd-8--payment)
- [Project foundation: FND-14](../../../design/decisions/project-foundation.md#fnd-14--when-sign-in-is-required)
- [Project foundation: O-3](../../../design/decisions/project-foundation.md#o-3--backend-api-conventions)
- [Requirements: Checkout](../../../design/requirements.md#checkout)

## Status history

- 2026-12-03 — Created as Proposed.
