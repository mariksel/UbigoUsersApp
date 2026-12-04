# I02-E08-011 — Checkout quote and placing with the new price parts

| Field | Value |
| --- | --- |
| ID | `I02-E08-011` |
| Parent | [I02-E08 — Fakes for the extended features](I02-E08-fakes-for-the-extended-features-backlog.md) |
| Status | Done |
| Priority | High |
| Evidence | Approved; Implemented; Planned |
| Created | 2026-12-04 |
| Last updated | 2026-12-04 |
| Completed | 2026-12-04 |

## Scope

Extends the orders port and fake so checkout puts the engines together: a quote with every price
part, and placing with the payment method, credits, promo code and tip (FND-67, FND-70, FND-79,
FND-80, FND-81); the receipt summary (FND-92); and a tip added after delivery (FND-80). It replaces
the cash-only rule of FND-8. Combined deliveries, scheduling, pickup and the order limit are later
items.

Module: Orders.

## Acceptance criteria

- The quote lists the food total, the delivery fee and each surcharge, the service fee, each
  promotion's discount, the tip, the credits used, and what is left to pay by card or in cash
  (FND-58, FND-67, FND-70, FND-80, FND-81).
- Placing takes a payment method, a saved card or cash on delivery, and credits work with both
  (FND-79); when credits cover the whole total, the driver collects nothing (FND-67).
- Placing applies at most one promo code and refuses one that does not apply, naming the condition
  that stops it (FND-70, FND-71).
- The order keeps its price parts, and its receipt summary shows them; the app shows no fiscal
  invoice (FND-92).
- After delivery, a tip can be added together with the rating, paid by card or credits (FND-80).
- Placing twice with one idempotency key makes one order, one charge and one credits spend (O-3).
- Its state is kept in the fake backend's IndexedDB stores, registered with System, so it survives
  a restart, and reset demo data restores its sample data (FND-30).
- Every call honours System's "fail the next call" switch, and every refusal is a typed failure
  with a dotted code under the module's prefix, as FND-49 names them.
- Its rules read the time from the `Clock` port and randomness from `RandomSource`; unit tests with
  a manual clock cover every rule and every refusal named here.
- The architecture check passes: no import that the module graph does not show, fakes included.
- The module page and the fake-backend page describe the port, the rules and the failure codes as
  built.

## Dependencies

- [I02-E08-005 — Pricing engine](I02-E08-005-pricing-engine.md)
- [I02-E08-006 — Promotions engine](I02-E08-006-promotions-engine.md)
- [I02-E08-007 — Credits ledger](I02-E08-007-credits-ledger.md)
- [I02-E08-008 — Card payments and refunds](I02-E08-008-card-payments-and-refunds.md)
- [I02-E04-008 — Orders fake with accept, decline, cancel and progress](../I02-E04-fake-backend/I02-E04-008-orders-fake.md)

## Sources and evidence

- [Project foundation: FND-8](../../../design/decisions/project-foundation.md#fnd-8--payment)
- [Project foundation: FND-58](../../../design/decisions/project-foundation.md#fnd-58--delivery-fee-for-a-delivery-from-several-restaurants)
- [Project foundation: FND-67](../../../design/decisions/project-foundation.md#fnd-67--spending-credits-at-checkout)
- [Project foundation: FND-70](../../../design/decisions/project-foundation.md#fnd-70--combining-promotions)
- [Project foundation: FND-71](../../../design/decisions/project-foundation.md#fnd-71--promo-code-conditions)
- [Project foundation: FND-79](../../../design/decisions/project-foundation.md#fnd-79--orders-can-be-paid-by-card-or-cash)
- [Project foundation: FND-80](../../../design/decisions/project-foundation.md#fnd-80--tipping-the-driver)
- [Project foundation: FND-81](../../../design/decisions/project-foundation.md#fnd-81--a-service-fee-and-no-other-extra-fees)
- [Project foundation: FND-92](../../../design/decisions/project-foundation.md#fnd-92--fiscal-receipts-on-paper)
- [Project foundation: O-3](../../../design/decisions/project-foundation.md#o-3--backend-api-conventions)
- [Module: Orders](../../../design/modules/orders.md)
- [Fake backend](../../../design/integrations/fake-backend.md)
- [Project foundation: FND-100](../../../design/decisions/project-foundation.md#fnd-100--rules-the-extended-features-need)

## Status history

- 2026-12-04 — Created as Proposed.
- 2026-12-04 — In Progress. The Checkout fake quotes every price part and places the order with its
  bill (Orders page); joining single, pickup, scheduled and combined orders and every refund to one
  placing path is being built with the rules of FND-100.
- 2026-12-04 — Still In Progress. Missing tests: none at the Orders level for `payment.cardExpired`
  or `order.tipNotOffered`, and none for the receipt under "fail the next call".
- 2026-12-04 — Still In Progress. Closed: tests for `payment.cardExpired` (nothing made, credits
  back), `order.tipNotOffered` on quoting and placing a pickup, the receipt under "fail the next
  call", and the 18+ mark on the quote's and the order's lines.
- 2026-12-04 — Done. Every criterion that needs no screen holds: tests cover `payment.cardExpired`,
  `order.tipNotOffered`, the receipt under "fail the next call" and the 18+ mark on the quote's and
  the order's lines. The screens are I03-E06-002 (the price breakdown), I03-E08-002 (the receipt
  summary, with no fiscal invoice) and I03-E23-004 (a tip after delivery). From a clean `npm ci`
  under Node 22.21.0 (npm 10.9.4), the full `npm run check` passes in 413 s: 4,905 unit tests in
  287 files, coverage 99.09% of statements, 96.17% of branches, 99.38% of functions and 99.08% of
  lines, no architecture violation in 1,094 modules, and 110 end-to-end tests passing in the
  installed Chrome, 25 skipped by viewport design; committed locally as `172c8bb`.
