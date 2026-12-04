# I02-E08-007 — Credits ledger

| Field | Value |
| --- | --- |
| ID | `I02-E08-007` |
| Parent | [I02-E08 — Fakes for the extended features](I02-E08-fakes-for-the-extended-features-backlog.md) |
| Status | Done |
| Priority | High |
| Evidence | Approved; Implemented; Planned |
| Created | 2026-12-04 |
| Last updated | 2026-12-04 |
| Completed | 2026-12-04 |

## Scope

A port and fake for each customer's credits: a ledger of grants and spends (FND-66 to FND-69).
Grants come from promotions (I02-E08-006), support refunds and goodwill (I02-E08-021) and gift
cards (I02-E08-010); credits are spent at checkout (I02-E08-011) and on tips after delivery
(FND-80).

Module: Credits, a new module approved in FND-99 (I02-E08-001).

## Acceptance criteria

- A grant records its source (cashback, a refund or goodwill from support, a promotion reward, or a
  gift card), its amount and when it was earned; there are no referral credits (FND-66, FND-93).
- Each grant expires 12 months after it was earned, whatever its source, and an expired grant no
  longer counts in the balance (FND-68).
- The port gives the balance and the credits that expire soon (FND-68, FND-72).
- Credits are spent only when the customer turns on "Use credits", in the amount the customer
  chooses, up to the balance and the order's total (FND-67).
- Credits can pay for everything, food, delivery fee and surcharges; when they cover the whole
  total, nothing is left to collect (FND-67).
- Spending takes the grants closest to expiry first (FND-68).
- Credits spent on an order that is declined or cancelled return with their original expiry dates,
  as if never spent; a grant whose expiry has passed in the meantime returns expired (FND-69).
- When only part of a combined delivery drops, the cash due goes down first; credits stay applied
  and come back only for the amount by which they exceed the new total (FND-69).
- A spend or a return is never applied twice for one idempotency key (O-3).
- Credits expiring within 30 days are shown as expiring soon, with reminders 30 and 7 days before
  they expire (FND-100, U169).
- When the total of an order paid by card and credits drops, the card is refunded first, and
  credits come back, with their expiry, only for any amount beyond what the card paid (FND-100,
  U148).
- Credits can pay the whole total, including the service fee and the driver tip; 12 months are
  calendar months, so a grant of 29 February expires on 28 February (FND-100, U146, U190).
- When only part of an order's spent credits comes back, the latest-expiring credits are returned
  first, each with its own expiry date (FND-100, U202).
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

- [Project foundation: FND-66](../../../design/decisions/project-foundation.md#fnd-66--how-credits-are-earned)
- [Project foundation: FND-67](../../../design/decisions/project-foundation.md#fnd-67--spending-credits-at-checkout)
- [Project foundation: FND-68](../../../design/decisions/project-foundation.md#fnd-68--credits-expire-after-12-months)
- [Project foundation: FND-69](../../../design/decisions/project-foundation.md#fnd-69--credits-come-back-when-an-order-does-not-go-ahead)
- [Project foundation: FND-72](../../../design/decisions/project-foundation.md#fnd-72--where-promotions-are-shown)
- [Project foundation: FND-80](../../../design/decisions/project-foundation.md#fnd-80--tipping-the-driver)
- [Project foundation: FND-93](../../../design/decisions/project-foundation.md#fnd-93--gift-cards)
- [Project foundation: O-3](../../../design/decisions/project-foundation.md#o-3--backend-api-conventions)
- [Project foundation: FND-99](../../../design/decisions/project-foundation.md#fnd-99--module-map-for-the-extended-features)
- [Module: Credits](../../../design/modules/credits.md)
- [Fake backend](../../../design/integrations/fake-backend.md)
- [Project foundation: FND-100](../../../design/decisions/project-foundation.md#fnd-100--rules-the-extended-features-need)

## Status history

- 2026-12-04 — Created as Proposed.
- 2026-12-04 — Scope updated for FND-99.
- 2026-12-04 — In Progress. Its fake was built in the first wave of I02-E08, as the module and
  fake-backend pages describe; the questions it needed answered were settled by FND-100, and its
  criteria now state the answers. Joining it to the other fakes is being finished.
- 2026-12-04 — The open question on partial returns answered by FND-100 (U202); criterion updated.
- 2026-12-04 — Done. Implemented; targeted checks pass; full npm run check by I02-E09.
- 2026-12-04 — Still Done; the full check it left to I02-E09 has run. From a clean `npm ci` under
  Node 22.21.0 (npm 10.9.4), the full `npm run check` passes in 413 s: 4,905 unit tests in 287
  files, coverage 99.09% of statements, 96.17% of branches, 99.38% of functions and 99.08% of
  lines, no architecture violation in 1,094 modules, and 110 end-to-end tests passing in the
  installed Chrome, 25 skipped by viewport design; committed locally as `172c8bb`.
