# I02-E08-021 — Problem reports and refunds

| Field | Value |
| --- | --- |
| ID | `I02-E08-021` |
| Parent | [I02-E08 — Fakes for the extended features](I02-E08-fakes-for-the-extended-features-backlog.md) |
| Status | Done |
| Priority | High |
| Evidence | Approved; Implemented; Planned |
| Created | 2026-12-04 |
| Last updated | 2026-12-04 |
| Completed | 2026-12-04 |

## Scope

A port and fake for reporting a problem with a delivered order and for the refund support gives
(FND-82), with goodwill credits from support (FND-66). In the fake, support's review is a developer
control (I02-E08-025).

Module: Problem Reports, a new module approved in FND-99 (I02-E08-001); Support stays chat only.

## Acceptance criteria

- After delivery, and up to 24 hours after it, the customer can report a problem from the order: a
  missing, wrong or damaged item, or a very late delivery (FND-82).
- A report names the items concerned and may hold a photo, kept on the device (FND-82, FND-30).
- A report more than 24 hours after delivery is refused with its own failure code (FND-82).
- Support reviews the report; a refund is given as credits, or back to the card if the order was
  paid by card (FND-82).
- For a card-paid order the customer chooses credits, at once, or the card, in a few days; a cash
  order is always refunded as credits (FND-82).
- Support can grant goodwill credits when something goes wrong (FND-66).
- A report names the affected items and the problem: missing, wrong, damaged, or very late (more
  than 30 minutes past the latest estimate); missing items are refunded automatically at their
  price, and other problems are reviewed by Ubigo, which approves a full or partial amount
  (FND-100, U178).
- The customer chooses credits or card when reporting; there is one report per order, with up to 3
  photos (FND-100, U178).
- A refund for an item covers what was paid for it: the line's price after any promotions on it,
  per unit, so one of several units can be reported; Ubigo's review can approve at most the order's
  food total plus its delivery fee (FND-100, U201).
- The photo's size is not decided, so it stays out of this item until the user decides it; it is on
  the open decisions page.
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
- [I02-E04-011 — Support chat fake with auto-replies](../I02-E04-fake-backend/I02-E04-011-support-chat-fake-with-auto-replies.md)

## Sources and evidence

- [Project foundation: FND-82](../../../design/decisions/project-foundation.md#fnd-82--reporting-a-problem-with-an-order-and-refunds)
- [Project foundation: FND-66](../../../design/decisions/project-foundation.md#fnd-66--how-credits-are-earned)
- [Project foundation: FND-30](../../../design/decisions/project-foundation.md#fnd-30--fake-backend-state-is-kept-on-the-device)
- [Project foundation: FND-99](../../../design/decisions/project-foundation.md#fnd-99--module-map-for-the-extended-features)
- [Module: Problem Reports](../../../design/modules/problem-reports.md)
- [Module: Support](../../../design/modules/support.md)
- [Fake backend](../../../design/integrations/fake-backend.md)
- [Project foundation: FND-100](../../../design/decisions/project-foundation.md#fnd-100--rules-the-extended-features-need)

## Status history

- 2026-12-04 — Created as Proposed.
- 2026-12-04 — Scope updated for FND-99.
- 2026-12-04 — In Progress. Its fake was built in the first wave of I02-E08, as the module and
  fake-backend pages describe; the questions it needed answered were settled by FND-100, and its
  criteria now state the answers. Joining it to the other fakes is being finished.
- 2026-12-04 — The open question on refund amounts answered by FND-100 (U201); criteria updated.
- 2026-12-04 — Done. Implemented; targeted checks pass; full npm run check by I02-E09. The photo
  size was since settled (U209) and is built.
- 2026-12-04 — Still Done; the full check it left to I02-E09 has run. From a clean `npm ci` under
  Node 22.21.0 (npm 10.9.4), the full `npm run check` passes in 413 s: 4,905 unit tests in 287
  files, coverage 99.09% of statements, 96.17% of branches, 99.38% of functions and 99.08% of
  lines, no architecture violation in 1,094 modules, and 110 end-to-end tests passing in the
  installed Chrome, 25 skipped by viewport design; committed locally as `172c8bb`.
