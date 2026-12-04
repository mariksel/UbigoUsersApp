# I02-E04-008 — Orders fake with accept, decline, cancel and progress

| Field | Value |
| --- | --- |
| ID | `I02-E04-008` |
| Parent | [I02-E04 — Fake backend](I02-E04-fake-backend-backlog.md) |
| Status | Done |
| Priority | High |
| Evidence | Approved; Implemented |
| Created | 2026-12-03 |
| Last updated | 2026-12-04 |
| Completed | 2026-12-04 |

## Scope

The orders port and its fake: place an order paid in cash in ALL, the restaurant accepts with a
preparation time or declines with a reason, the customer cancels only while it waits, then the
status progresses to delivered; history and receipts (FND-8, FND-15, FND-16).

## Acceptance criteria

- A placed order waits, then is accepted or declined on the simulated clock.
- Cancel succeeds only while the order waits (FND-16).
- Placing the same order twice with one key creates one order (O-3).
- Orders and their statuses survive a restart (FND-30).

## Dependencies

- [I02-E04-004 — Account fake with the SMS code on screen](I02-E04-004-account-fake.md)
- [I02-E04-006 — Addresses and location fake](I02-E04-006-addresses-and-location-fake.md)
- [I02-E04-007 — Restaurants and menus fake](I02-E04-007-restaurants-and-menus-fake.md)

## Sources and evidence

- [Project foundation: FND-8](../../../design/decisions/project-foundation.md#fnd-8--payment)
- [Project foundation: FND-15](../../../design/decisions/project-foundation.md#fnd-15--restaurant-accepts-or-declines)
- [Project foundation: FND-16](../../../design/decisions/project-foundation.md#fnd-16--customer-cancellation)
- [Project foundation: FND-30](../../../design/decisions/project-foundation.md#fnd-30--fake-backend-state-is-kept-on-the-device)
- [Project foundation: O-3](../../../design/decisions/project-foundation.md#o-3--backend-api-conventions)
- [Requirements: Checkout](../../../design/requirements.md#checkout)
- [Requirements: Order tracking](../../../design/requirements.md#order-tracking)
- [Requirements: After delivery](../../../design/requirements.md#after-delivery)
- [Module: orders](../../../design/modules/orders.md)

## Status history

- 2026-12-03 — Created as Proposed.
- 2026-12-03 — In Progress. The code is built: `FakeOrdersApi` in `src/infrastructure/orders/`,
  with the timeline rules and the `RidePlanner` that Tracking serves. Not Done: the coordinator
  marks it Done once the full `npm run check` passes for the I02 stage gate.
- 2026-12-04 — Done; I02 stage gate passed (FND-53).
