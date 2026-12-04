# I02-E08-009 — Membership

| Field | Value |
| --- | --- |
| ID | `I02-E08-009` |
| Parent | [I02-E08 — Fakes for the extended features](I02-E08-fakes-for-the-extended-features-backlog.md) |
| Status | Done |
| Priority | High |
| Evidence | Approved; Implemented; Planned |
| Created | 2026-12-04 |
| Last updated | 2026-12-04 |
| Completed | 2026-12-04 |

## Scope

A port and fake for the paid monthly membership (FND-78): joining, the free trial, monthly renewal
paid by card, cancelling, and whether the customer is a member now, which pricing (I02-E08-005) and
promotions (I02-E08-006) read.

Module: Membership, a new module approved in FND-99 (I02-E08-001).

## Acceptance criteria

- A customer can join the membership, which costs 1,500 ALL a month, paid by card (FND-78).
- The first 14 days are a free trial; then the membership renews monthly and the card is charged,
  on the simulated clock (FND-78).
- The member can cancel in the app at any time, and the benefits last until the end of the paid
  period (FND-78).
- The port says whether the customer is a member at a given time, so a member gets free base
  delivery on food above 700 ALL before discounts and member-only deals (FND-78).
- Starting the trial needs a saved card, and each customer gets one trial ever; cancelling during
  the trial keeps the benefits until the trial ends, with no charge; a refused renewal charge is
  retried for 3 days, then the membership ends (FND-100, U170).
- A customer whose membership has ended can rejoin without a new trial, with the first month
  charged at once; cancelling while a refused renewal is retried ends the benefits at once; a
  removed card at renewal counts as a refused charge (FND-100, U190).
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
- [I02-E08-008 — Card payments and refunds](I02-E08-008-card-payments-and-refunds.md)

## Sources and evidence

- [Project foundation: FND-78](../../../design/decisions/project-foundation.md#fnd-78--paid-membership)
- [Project foundation: FND-79](../../../design/decisions/project-foundation.md#fnd-79--orders-can-be-paid-by-card-or-cash)
- [Project foundation: FND-99](../../../design/decisions/project-foundation.md#fnd-99--module-map-for-the-extended-features)
- [Module: Membership](../../../design/modules/membership.md)
- [Fake backend](../../../design/integrations/fake-backend.md)
- [Project foundation: FND-100](../../../design/decisions/project-foundation.md#fnd-100--rules-the-extended-features-need)

## Status history

- 2026-12-04 — Created as Proposed.
- 2026-12-04 — Scope updated for FND-99.
- 2026-12-04 — In Progress. Its fake was built in the first wave of I02-E08, as the module and
  fake-backend pages describe; the questions it needed answered were settled by FND-100, and its
  criteria now state the answers. Joining it to the other fakes is being finished.
- 2026-12-04 — Done. Implemented; targeted checks pass; full npm run check by I02-E09.
- 2026-12-04 — Still Done. Renewal follows U222: the same day each month in Tirana, or the
  month's last day, never drifting; rejoining with an expired card is refused as
  `payment.cardExpired` (U209).
- 2026-12-04 — Still Done. Starting the trial with an expired card is refused as
  `payment.cardExpired` too (U227).
- 2026-12-04 — Still Done; the full check it left to I02-E09 has run. From a clean `npm ci` under
  Node 22.21.0 (npm 10.9.4), the full `npm run check` passes in 413 s: 4,905 unit tests in 287
  files, coverage 99.09% of statements, 96.17% of branches, 99.38% of functions and 99.08% of
  lines, no architecture violation in 1,094 modules, and 110 end-to-end tests passing in the
  installed Chrome, 25 skipped by viewport design; committed locally as `172c8bb`.
