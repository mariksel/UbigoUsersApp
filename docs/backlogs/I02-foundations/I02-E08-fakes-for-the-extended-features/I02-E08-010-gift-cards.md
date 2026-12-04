# I02-E08-010 — Gift cards

| Field | Value |
| --- | --- |
| ID | `I02-E08-010` |
| Parent | [I02-E08 — Fakes for the extended features](I02-E08-fakes-for-the-extended-features-backlog.md) |
| Status | Done |
| Priority | High |
| Evidence | Approved; Implemented; Planned |
| Created | 2026-12-04 |
| Last updated | 2026-12-04 |
| Completed | 2026-12-04 |

## Scope

A port and fake for gift cards (FND-93): buying one by card for someone else, the code the buyer
shares, and redeeming it in the wallet as credits (I02-E08-007).

Module: Gift Cards, a new module approved in FND-99 (I02-E08-001).

## Acceptance criteria

- A gift card comes in a fixed amount of 1,000, 2,000 or 5,000 ALL and is paid by card (FND-93).
- The buyer gets a code to share any way they like (FND-93).
- Redeeming the code in the wallet adds its amount as credits to the account that redeems it, with
  the 12-month expiry of FND-68 (FND-93).
- A code adds credits once; an unknown or already redeemed code is refused, each with its own
  failure code.
- A code can be redeemed once, by anyone including the buyer; an unredeemed code expires 12 months
  after purchase, and its credits' own 12 months start at redemption; the buyer sees the cards they
  bought and whether each was redeemed (FND-100, U172).
- Codes take the form XXXX-XXXX-XXXX (FND-100, U190).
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

- [I02-E08-007 — Credits ledger](I02-E08-007-credits-ledger.md)
- [I02-E08-008 — Card payments and refunds](I02-E08-008-card-payments-and-refunds.md)

## Sources and evidence

- [Project foundation: FND-93](../../../design/decisions/project-foundation.md#fnd-93--gift-cards)
- [Project foundation: FND-68](../../../design/decisions/project-foundation.md#fnd-68--credits-expire-after-12-months)
- [Project foundation: FND-99](../../../design/decisions/project-foundation.md#fnd-99--module-map-for-the-extended-features)
- [Module: Gift Cards](../../../design/modules/gift-cards.md)
- [Fake backend](../../../design/integrations/fake-backend.md)
- [Project foundation: FND-100](../../../design/decisions/project-foundation.md#fnd-100--rules-the-extended-features-need)

## Status history

- 2026-12-04 — Created as Proposed.
- 2026-12-04 — Scope updated for FND-99.
- 2026-12-04 — In Progress. Its fake was built in the first wave of I02-E08, as the module and
  fake-backend pages describe; the questions it needed answered were settled by FND-100, and its
  criteria now state the answers. Joining it to the other fakes is being finished.
- 2026-12-04 — Done. Implemented; targeted checks pass; full npm run check by I02-E09.
- 2026-12-04 — Still Done; the full check it left to I02-E09 has run. From a clean `npm ci` under
  Node 22.21.0 (npm 10.9.4), the full `npm run check` passes in 413 s: 4,905 unit tests in 287
  files, coverage 99.09% of statements, 96.17% of branches, 99.38% of functions and 99.08% of
  lines, no architecture violation in 1,094 modules, and 110 end-to-end tests passing in the
  installed Chrome, 25 skipped by viewport design; committed locally as `172c8bb`.
