# I02-E08-025 — Developer controls for the extended features

| Field | Value |
| --- | --- |
| ID | `I02-E08-025` |
| Parent | [I02-E08 — Fakes for the extended features](I02-E08-fakes-for-the-extended-features-backlog.md) |
| Status | Done |
| Priority | High |
| Evidence | Approved; Implemented |
| Created | 2026-12-04 |
| Last updated | 2026-12-04 |
| Completed | 2026-12-04 |

## Scope

The Demo page gains controls that put each new fake into the states that I03 builds and tests,
without waiting for the simulated world, as I02-E04-013 did for the first fakes. The list of
controls is proposed on the fake-backend page as the builder's call and approved by the user.

Module: Demo.

## Acceptance criteria

- The fake-backend page lists the new controls, and the user has approved the list. It covers at
  least: accept or decline one part of a combined delivery; make the next card payment fail; mark
  an item sold out with a substitute; decide a problem report; grant goodwill credits; expire a
  credit grant now; post a restaurant's reply to a review and hide a review; send the driver's chat
  reply now; make the ID check fail; add a sample member's items to a group order; end the
  membership trial or renew now; and empty a warehouse's stock of a product. There is no
  control that issues a gift card code: Demo has no edge to Gift Cards (U200), so the seeded
  code `DEMA-GFTC-2345` is used to try redeeming (FND-100, U226).
- Every control follows the module graph; reset demo data and "fail the next call" reach every new
  store through System (FND-30).
- Reset demo data restores every new fake's sample data.
- The Demo page works at phone and tablet sizes, every control has an accessible name and can be
  used with the keyboard, and refusals show their message (FND-54).
- An end-to-end test in Chromium drives each control (FND-32).

## Dependencies

- [I02-E04-013 — Developer controls](../I02-E04-fake-backend/I02-E04-013-developer-controls.md)
- [I02-E08-003 — Discovery sorting and filters](I02-E08-003-discovery-sorting-and-filters.md)
- [I02-E08-009 — Membership](I02-E08-009-membership.md)
- [I02-E08-010 — Gift cards](I02-E08-010-gift-cards.md)
- [I02-E08-014 — Adding to a placed delivery, with re-timing](I02-E08-014-adding-to-a-placed-delivery-with-re-timing.md)
- [I02-E08-015 — Scheduled orders](I02-E08-015-scheduled-orders.md)
- [I02-E08-016 — Pickup](I02-E08-016-pickup.md)
- [I02-E08-017 — Five orders in progress at once](I02-E08-017-five-orders-in-progress-at-once.md)
- [I02-E08-018 — Group orders](I02-E08-018-group-orders.md)
- [I02-E08-019 — Favourites](I02-E08-019-favourites.md)
- [I02-E08-020 — Sold-out prompt](I02-E08-020-sold-out-prompt.md)
- [I02-E08-021 — Problem reports and refunds](I02-E08-021-problem-reports-and-refunds.md)
- [I02-E08-022 — Public reviews, replies and ratings of combined deliveries](I02-E08-022-public-reviews-replies-and-ratings-of-combined-deliveries.md)
- [I02-E08-023 — Driver chat](I02-E08-023-driver-chat.md)
- [I02-E08-024 — Delivery instructions, leave at the door and the 18+ handover](I02-E08-024-delivery-instructions-leave-at-the-door-and-the-18-handover.md)

## Sources and evidence

- [Project foundation: FND-30](../../../design/decisions/project-foundation.md#fnd-30--fake-backend-state-is-kept-on-the-device)
- [Project foundation: FND-54](../../../design/decisions/project-foundation.md#fnd-54--the-finished-app-has-more-features-all-production-ready)
- [Project foundation: FND-32](../../../design/decisions/project-foundation.md#fnd-32--supported-browsers-and-devices-for-now)
- [Project foundation: FND-46](../../../design/decisions/project-foundation.md#fnd-46--the-demo-decline-control-arms-the-next-order)
- [Project foundation: FND-47](../../../design/decisions/project-foundation.md#fnd-47--the-demo-advance-control-moves-to-the-next-status)
- [Module: Demo](../../../design/modules/demo.md)
- [Module: System](../../../design/modules/system.md)
- [Fake backend](../../../design/integrations/fake-backend.md)
- [Project foundation: FND-100](../../../design/decisions/project-foundation.md#fnd-100--rules-the-extended-features-need)
- [Project foundation: FND-99](../../../design/decisions/project-foundation.md#fnd-99--module-map-for-the-extended-features)
- [Project foundation: FND-102](../../../design/decisions/project-foundation.md#fnd-102--second-i02-stage-gate-passed)

## Status history

- 2026-12-04 — Created as Proposed.
- 2026-12-04 — In Progress. Demo may reach the new modules (FND-99, U200), and the controls are
  being built; the fake-backend and Demo pages list them.
- 2026-12-04 — Still In Progress. Missing: no control issues a gift card code; the end-to-end test
  does not drive a friend adding an item or approving a refund; there is no keyboard or
  accessibility test of the Demo page; refusals show the raw failure code. The list of controls is
  the builder's call, approved by no record yet.
- 2026-12-04 — Still In Progress. The gift card criterion aligned with U226 (FND-100): no Demo
  control issues a gift card code, and the seeded code stands in, so that is no longer missing.
- 2026-12-04 — Still In Progress. Closed: the end-to-end test drives a friend adding an item and
  approving a partial refund of the sample problem report; it checks every control's accessible
  name, 48 px touch target and keyboard use at each size; refusals show a plain sentence per
  code from the text catalogue, with the code in brackets; and "Make a card refund arrive now"
  is built (U216). Remaining: the user's approval of the list of controls, and no automated
  axe audit, since the project has no such package.
- 2026-12-04 — Still In Progress, awaiting the user's approval at I02-E09. Every other criterion
  holds, the end-to-end test that drives each control among them. From a clean `npm ci` under Node
  22.21.0 (npm 10.9.4), the full `npm run check` passes in 413 s: 4,905 unit tests in 287 files,
  coverage 99.09% of statements, 96.17% of branches, 99.38% of functions and 99.08% of lines, no
  architecture violation in 1,094 modules, and 110 end-to-end tests passing in the installed
  Chrome, 25 skipped by viewport design; committed locally as `172c8bb`. The list of controls is
  put to the user at the gate (U229).
- 2026-12-04 — Done; the second I02 stage gate passed, answering U234, as recorded in
  [FND-102](../../../design/decisions/project-foundation.md#fnd-102--second-i02-stage-gate-passed).
  The user approved the list of Demo controls (U229). The last full `npm run check` under Node
  22.21.0 passed in 603 s: 4,971 unit tests in 288 files, and 113 end-to-end tests passed, 25
  skipped by viewport design; committed locally as `7b0fff5`.
