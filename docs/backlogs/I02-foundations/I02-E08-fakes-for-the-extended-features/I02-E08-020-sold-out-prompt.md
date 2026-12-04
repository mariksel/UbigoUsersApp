# I02-E08-020 — Sold-out prompt

| Field | Value |
| --- | --- |
| ID | `I02-E08-020` |
| Parent | [I02-E08 — Fakes for the extended features](I02-E08-fakes-for-the-extended-features-backlog.md) |
| Status | Done |
| Priority | High |
| Evidence | Approved; Implemented; Planned |
| Created | 2026-12-04 |
| Last updated | 2026-12-04 |
| Completed | 2026-12-04 |

## Scope

Extends the orders fake so a restaurant can find an ordered item sold out and suggest a substitute,
and the customer answers an in-app prompt (FND-77).

Module: Orders.

## Acceptance criteria

- The fake's restaurant can find an ordered item sold out and suggest a substitute (FND-77).
- The customer gets an in-app prompt to approve the substitute, remove the item, or cancel the
  order (FND-77).
- If the customer does not answer within 5 minutes on the simulated clock, the item is removed and
  the total reduced (FND-77).
- A removal lowers the cash due, the card charge and the credits as the payment rules say (FND-69,
  I02-E08-008).
- A substitute is charged at its own menu price, the difference added or refunded like any other
  change; in a combined delivery, cancelling from the prompt cancels only that restaurant's part
  (FND-100, U175).
- When removing the item, by choice or after the 5 minutes, leaves an order or a part empty, it is
  cancelled as the restaurant's doing (Cancelled, sold out), and everything paid for it comes back,
  the card first and then credits, with the code use returned (FND-100, U194).
- The prompt comes only while the restaurant prepares the order, the builder's call, Proposed.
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

- [I02-E08-011 — Checkout quote and placing with the new price parts](I02-E08-011-checkout-quote-and-placing-with-the-new-price-parts.md)
- [I02-E08-012 — Combined deliveries: parts, answers and cancelling](I02-E08-012-combined-deliveries-parts-answers-and-cancelling.md)
- [I02-E04-012 — Notifications as in-app banners](../I02-E04-fake-backend/I02-E04-012-notifications-as-in-app-banners.md)

## Sources and evidence

- [Project foundation: FND-77](../../../design/decisions/project-foundation.md#fnd-77--sold-out-items-after-ordering)
- [Project foundation: FND-69](../../../design/decisions/project-foundation.md#fnd-69--credits-come-back-when-an-order-does-not-go-ahead)
- [Project foundation: FND-16](../../../design/decisions/project-foundation.md#fnd-16--customer-cancellation)
- [Module: Orders](../../../design/modules/orders.md)
- [Module: Notifications](../../../design/modules/notifications.md)
- [Fake backend](../../../design/integrations/fake-backend.md)
- [Project foundation: FND-100](../../../design/decisions/project-foundation.md#fnd-100--rules-the-extended-features-need)

## Status history

- 2026-12-04 — Created as Proposed.
- 2026-12-04 — In Progress. Its fake was built in the first wave of I02-E08, as the module and
  fake-backend pages describe; the questions it needed answered were settled by FND-100, and its
  criteria now state the answers. Joining it to the other fakes is being finished.
- 2026-12-04 — Done. Implemented; targeted checks pass; full npm run check by I02-E09.
- 2026-12-04 — Still Done; the full check it left to I02-E09 has run. From a clean `npm ci` under
  Node 22.21.0 (npm 10.9.4), the full `npm run check` passes in 413 s: 4,905 unit tests in 287
  files, coverage 99.09% of statements, 96.17% of branches, 99.38% of functions and 99.08% of
  lines, no architecture violation in 1,094 modules, and 110 end-to-end tests passing in the
  installed Chrome, 25 skipped by viewport design; committed locally as `172c8bb`.
