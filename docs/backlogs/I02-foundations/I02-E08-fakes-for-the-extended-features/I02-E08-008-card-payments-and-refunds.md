# I02-E08-008 — Card payments and refunds

| Field | Value |
| --- | --- |
| ID | `I02-E08-008` |
| Parent | [I02-E08 — Fakes for the extended features](I02-E08-fakes-for-the-extended-features-backlog.md) |
| Status | Done |
| Priority | High |
| Evidence | Approved; Implemented; Planned |
| Created | 2026-12-04 |
| Last updated | 2026-12-04 |
| Completed | 2026-12-04 |

## Scope

A payments port with a fake card provider (FND-79): saved cards, paying an order in the app, paying
the membership (FND-78), buying gift cards (FND-93), tips after delivery (FND-80), and refunds to
the card (FND-82). The real provider is chosen in I05 with the other providers (FND-35); the fake
needs no network and holds only obvious dummy card values (FND-94).

Module: Payments, a new module approved in FND-99 (I02-E08-001).

## Acceptance criteria

- A customer can save a card, remove it, and pay with a saved card in the app (FND-79).
- The fake accepts only the dummy card numbers listed in its sample data (FND-94).
- A card payment succeeds or is refused with a failure code; a refused payment leaves nothing half
  done: the order, membership or gift card it was for is not created.
- A refund to the card arrives a few days later on the simulated clock, 5 days (U216); a refund as
  credits arrives at once (FND-82).
- One idempotency key never charges or refunds twice (O-3).
- A card is charged in full when the order is placed; any later drop in the total (a declined or
  cancelled part, a cancelled order, a sold-out item) is refunded to the card, the card first and
  then credits (FND-100, U147, U148).
- Items added to a placed card order are charged to the same card; a pickup order can be paid by
  card in the app (FND-100, U145, U158).
- A saved card shows its brand, last four digits and expiry, the builder's call, Proposed. A card
  already expired is not saved (U223).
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

- [I02-E08-001 — Modules and graph edges for the extended features](I02-E08-001-modules-and-graph-edges-for-the-extended-features.md)
- [I02-E04-004 — Account fake with the SMS code on screen](../I02-E04-fake-backend/I02-E04-004-account-fake.md)

## Sources and evidence

- [Project foundation: FND-79](../../../design/decisions/project-foundation.md#fnd-79--orders-can-be-paid-by-card-or-cash)
- [Project foundation: FND-74](../../../design/decisions/project-foundation.md#fnd-74--pickup)
- [Project foundation: FND-78](../../../design/decisions/project-foundation.md#fnd-78--paid-membership)
- [Project foundation: FND-80](../../../design/decisions/project-foundation.md#fnd-80--tipping-the-driver)
- [Project foundation: FND-82](../../../design/decisions/project-foundation.md#fnd-82--reporting-a-problem-with-an-order-and-refunds)
- [Project foundation: FND-93](../../../design/decisions/project-foundation.md#fnd-93--gift-cards)
- [Project foundation: FND-35](../../../design/decisions/project-foundation.md#fnd-35--real-providers-are-chosen-in-i05)
- [Project foundation: FND-94](../../../design/decisions/project-foundation.md#fnd-94--the-software-must-be-developable-in-the-devbox-environment)
- [Project foundation: O-3](../../../design/decisions/project-foundation.md#o-3--backend-api-conventions)
- [Project foundation: FND-99](../../../design/decisions/project-foundation.md#fnd-99--module-map-for-the-extended-features)
- [Module: Payments](../../../design/modules/payments.md)
- [Fake backend](../../../design/integrations/fake-backend.md)
- [Project foundation: FND-100](../../../design/decisions/project-foundation.md#fnd-100--rules-the-extended-features-need)

## Status history

- 2026-12-04 — Created as Proposed.
- 2026-12-04 — Scope updated for FND-99.
- 2026-12-04 — In Progress. Its fake was built in the first wave of I02-E08, as the module and
  fake-backend pages describe; the questions it needed answered were settled by FND-100, and its
  criteria now state the answers. Joining it to the other fakes is being finished.
- 2026-12-04 — Still In Progress. Missing: a card refund's arrival is not simulated on the clock,
  the fake records only when it was made (U209 says it arrives in 5 to 10 days); no test pays a
  pickup order by card. Showing cards and refunds is added to I03-E18-002 and I03-E18-003.
- 2026-12-04 — Gaps closed, still In Progress until reviewed: a card refund is on its way, then
  arrives 5 days later on the simulated clock, the Scheduler waking the fake (U216), with Demo's
  `arriveRefundNow`; saving an expired card is refused (U223); rejoining the membership with an
  expired card is refused as `payment.cardExpired` (U209); a test pays a pickup order by card.
- 2026-12-04 — Done. Every criterion that needs no screen holds: a card refund arrives 5 days later
  on the simulated clock (U216); an already expired card is not saved (U223); a test pays a pickup
  order by card. How a saved card is shown stays the builder's call, for approval at I02-E09; the
  screens are I03-E18-002 (saved cards) and I03-E18-003 (paying by card, with refunds). From a
  clean `npm ci` under Node 22.21.0 (npm 10.9.4), the full `npm run check` passes in 413 s: 4,905
  unit tests in 287 files, coverage 99.09% of statements, 96.17% of branches, 99.38% of functions
  and 99.08% of lines, no architecture violation in 1,094 modules, and 110 end-to-end tests passing
  in the installed Chrome, 25 skipped by viewport design; committed locally as `172c8bb`.
