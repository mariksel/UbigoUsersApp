# I02-E09-001 — Second I02 stage gate

| Field | Value |
| --- | --- |
| ID | `I02-E09-001` |
| Parent | [I02-E09 — Second stage gate](I02-E09-second-stage-gate-backlog.md) |
| Status | Done |
| Priority | Critical |
| Evidence | Approved; Observed |
| Created | 2026-12-04 |
| Last updated | 2026-12-04 |
| Completed | 2026-12-04 |

## Scope

The second stage gate for I02: the project works in the devbox, and every fake the features of
FND-55 to FND-97 need is in place, so I03 only builds features (FND-22, FND-96). Evidence changes
to Implemented only where code exists.

## Acceptance criteria

- The user has run the app in Chrome and approved the stage (FND-28).
- The full `npm run check` passes in the devbox, offline, with no single command over 20 minutes
  (FND-28, FND-94).
- Every port the features of FND-55 to FND-97 need has its fake, with sample data and developer
  controls (FND-22, FND-96).
- The design pages match the code, with Implemented evidence where code exists (FND-28).
- Every question that an I02-E07 or I02-E08 item left for the user is answered and recorded in the
  project foundation decisions.
- Every item of I02-E07 and I02-E08 is Done.

## Dependencies

- [I02-E07-001 — Pinned stack that runs on Node 22.21](../I02-E07-devbox-migration/I02-E07-001-pinned-stack-that-runs-on-node-22-21.md)
- [I02-E07-002 — Playwright 1.56.1 in Chromium only](../I02-E07-devbox-migration/I02-E07-002-playwright-1-56-1-in-chromium-only.md)
- [I02-E07-003 — Everything offline](../I02-E07-devbox-migration/I02-E07-003-everything-offline.md)
- [I02-E07-004 — Commands under 20 minutes, and Stryker in the background](../I02-E07-devbox-migration/I02-E07-004-commands-under-20-minutes-and-stryker-in-the-background.md)
- [I02-E07-005 — MIT licence and dependency licence audit](../I02-E07-devbox-migration/I02-E07-005-mit-licence-and-dependency-licence-audit.md)
- [I02-E07-006 — No secrets or real personal data](../I02-E07-devbox-migration/I02-E07-006-no-secrets-or-real-personal-data.md)
- [I02-E07-007 — CLAUDE.md stays; no other agent or workflow files](../I02-E07-devbox-migration/I02-E07-007-claude-md-stays-no-other-agent-or-workflow-files.md)
- [I02-E07-008 — README with the devbox setup steps](../I02-E07-devbox-migration/I02-E07-008-readme-with-the-devbox-setup-steps.md)
- [I02-E07-009 — Clean run in the devbox](../I02-E07-devbox-migration/I02-E07-009-clean-run-in-the-devbox.md)
- [I02-E08-001 — Modules and graph edges for the extended features](../I02-E08-fakes-for-the-extended-features/I02-E08-001-modules-and-graph-edges-for-the-extended-features.md)
- [I02-E08-002 — Shops catalogue: kinds, packs, 18+, over the counter, dietary tags and price levels](../I02-E08-fakes-for-the-extended-features/I02-E08-002-shops-catalogue.md)
- [I02-E08-003 — Discovery sorting and filters](../I02-E08-fakes-for-the-extended-features/I02-E08-003-discovery-sorting-and-filters.md)
- [I02-E08-004 — Ubigo warehouses and products](../I02-E08-fakes-for-the-extended-features/I02-E08-004-ubigo-warehouses-and-products.md)
- [I02-E08-005 — Pricing engine](../I02-E08-fakes-for-the-extended-features/I02-E08-005-pricing-engine.md)
- [I02-E08-006 — Promotions engine](../I02-E08-fakes-for-the-extended-features/I02-E08-006-promotions-engine.md)
- [I02-E08-007 — Credits ledger](../I02-E08-fakes-for-the-extended-features/I02-E08-007-credits-ledger.md)
- [I02-E08-008 — Card payments and refunds](../I02-E08-fakes-for-the-extended-features/I02-E08-008-card-payments-and-refunds.md)
- [I02-E08-009 — Membership](../I02-E08-fakes-for-the-extended-features/I02-E08-009-membership.md)
- [I02-E08-010 — Gift cards](../I02-E08-fakes-for-the-extended-features/I02-E08-010-gift-cards.md)
- [I02-E08-011 — Checkout quote and placing with the new price parts](../I02-E08-fakes-for-the-extended-features/I02-E08-011-checkout-quote-and-placing-with-the-new-price-parts.md)
- [I02-E08-012 — Combined deliveries: parts, answers and cancelling](../I02-E08-fakes-for-the-extended-features/I02-E08-012-combined-deliveries-parts-answers-and-cancelling.md)
- [I02-E08-013 — Multi-stop route and timed preparation](../I02-E08-fakes-for-the-extended-features/I02-E08-013-multi-stop-route-and-timed-preparation.md)
- [I02-E08-014 — Adding to a placed delivery, with re-timing](../I02-E08-fakes-for-the-extended-features/I02-E08-014-adding-to-a-placed-delivery-with-re-timing.md)
- [I02-E08-015 — Scheduled orders](../I02-E08-fakes-for-the-extended-features/I02-E08-015-scheduled-orders.md)
- [I02-E08-016 — Pickup](../I02-E08-fakes-for-the-extended-features/I02-E08-016-pickup.md)
- [I02-E08-017 — Five orders in progress at once](../I02-E08-fakes-for-the-extended-features/I02-E08-017-five-orders-in-progress-at-once.md)
- [I02-E08-018 — Group orders](../I02-E08-fakes-for-the-extended-features/I02-E08-018-group-orders.md)
- [I02-E08-019 — Favourites](../I02-E08-fakes-for-the-extended-features/I02-E08-019-favourites.md)
- [I02-E08-020 — Sold-out prompt](../I02-E08-fakes-for-the-extended-features/I02-E08-020-sold-out-prompt.md)
- [I02-E08-021 — Problem reports and refunds](../I02-E08-fakes-for-the-extended-features/I02-E08-021-problem-reports-and-refunds.md)
- [I02-E08-022 — Public reviews, replies and ratings of combined deliveries](../I02-E08-fakes-for-the-extended-features/I02-E08-022-public-reviews-replies-and-ratings-of-combined-deliveries.md)
- [I02-E08-023 — Driver chat](../I02-E08-fakes-for-the-extended-features/I02-E08-023-driver-chat.md)
- [I02-E08-024 — Delivery instructions, leave at the door and the 18+ handover](../I02-E08-fakes-for-the-extended-features/I02-E08-024-delivery-instructions-leave-at-the-door-and-the-18-handover.md)
- [I02-E08-025 — Developer controls for the extended features](../I02-E08-fakes-for-the-extended-features/I02-E08-025-developer-controls-for-the-extended-features.md)
- [I02-E08-026 — Sample data for the extended features](../I02-E08-fakes-for-the-extended-features/I02-E08-026-sample-data-for-the-extended-features.md)

## Sources and evidence

- [Project foundation: FND-28](../../../design/decisions/project-foundation.md#fnd-28--stage-gates)
- [Project foundation: FND-22](../../../design/decisions/project-foundation.md#fnd-22--backend-contract-timing-and-the-mock-in-foundations)
- [Project foundation: FND-94](../../../design/decisions/project-foundation.md#fnd-94--the-software-must-be-developable-in-the-devbox-environment)
- [Project foundation: FND-96](../../../design/decisions/project-foundation.md#fnd-96--i02-reopens-for-the-devbox-migration-and-the-new-fakes)
- [Project foundation: FND-98](../../../design/decisions/project-foundation.md#fnd-98--backlog-shape-for-the-extended-features)
- [Implementation roadmap](../../../design/roadmap/implementation-roadmap.md)
- [Project foundation: FND-100](../../../design/decisions/project-foundation.md#fnd-100--rules-the-extended-features-need)
- [Open decisions: extended features](../../../design/governance/open-decisions.md#extended-features-fnd-54-to-fnd-101)
- [Project foundation: FND-102](../../../design/decisions/project-foundation.md#fnd-102--second-i02-stage-gate-passed)

### Evidence gathered on 2026-12-04

Observed on a Windows machine, not in the devbox, at the local commit `172c8bb`:

- From a clean `npm ci` (71 s) under Node 22.21.0 with npm 10.9.4, `npm run check` passes in
  413 s, Playwright driving the installed Chrome. Its steps: public safety 3 s (1,631 files, no
  finding), offline 3 s (1,210 files, no remote URL), licences 2 s (955 packages, none
  copyleft), format 23 s, styles 4 s, lint 85 s, architecture 16 s (1,094 modules, no
  violation), types 38 s, unit tests with coverage 164 s (4,905 tests in 287 files; 99.09% of
  statements, 96.17% of branches, 99.38% of functions, 99.08% of lines) and end-to-end tests
  72 s (110 passed, 25 skipped by viewport design), the production build included.
- `npm run report:versions` flags none of the 37 direct dependencies or the 1,017 installed
  versions.
- `npm ci` reports 30 known vulnerabilities in the installed packages (26 moderate, 3 high, 1
  critical); they have not been reviewed.
- The machine has 20 cores and 128 GB, against the devbox's 4 cores and 16 GB, and it was
  online; no run has been made in the devbox or with the network off.
- I02-E08: 24 of its 26 items are Done; I02-E08-025 and I02-E08-026 await the user's approval.
  Each criterion that needs a screen is covered by an I03 item, named in the item's history.
- I02-E07: no item is Done. I02-E07-001, 002, 003, 004, 008 and 009 need the run in the devbox;
  I02-E07-003, 005, 006, 007 and 008 also miss parts listed in their histories.
- FND-100 records the user's answers up to U230. The design checks (links, anchors, line
  length) and the backlog checks report no problem.

### Evidence at the gate

Observed on the same Windows machine, at the local commit `7b0fff5`: the last full
`npm run check` under Node 22.21.0 passed in 603 s, with 4,971 unit tests in 288 files and 113
end-to-end tests passed, 25 skipped by viewport design. The user accepted this simulated run in
place of a run on the devbox itself (FND-102).

### Gate checklist

- Done: the user approved the stage on 2026-12-04, answering U234 (FND-28, FND-102).
- Done, simulated: the full `npm run check` passes under Node 22.21.0 in 603 s, with no command
  near 20 minutes, on Windows, online and on 20 cores. FND-102 accepts this run, simulated on
  this machine, in place of the run in the devbox, offline, on 4 cores (I02-E07-001,
  I02-E07-009).
- Done: every port the features of FND-55 to FND-97 need has its fake, with sample data and
  developer controls; the Demo controls (I02-E08-025) and the sample data (I02-E08-026) are
  approved (U229, FND-102).
- Done: the module, fake-backend and data pages were checked against the code of each I02-E08
  item. On 2026-12-04 the data page's schema versions of the `orders`, `delivery-parts` and
  `order-extras` stores and the open decisions page's row on pickup from Ubigo's store, settled
  by U220, were brought in step with the code; and the builder's calls on these pages are now
  marked **Approved (FND-102)**.
- Done: every question left for the user is answered and recorded, in FND-100 and FND-102:
  - the devbox calls settled under U231: an interrupted mutation run resumes where it stopped
    (I02-E07-004); the Poppins font's SIL Open Font License is acceptable, and the licence audit
    stays in `npm run check` (I02-E07-005); and which files count as agent, skill and workflow
    files (I02-E07-007);
  - how friends read a placed group order's live status (U231, U233; I02-E08-018);
  - the logos' licence: they are marked as Ubigo's own brand, with no open licence, in a public
    MIT repository (I02-E07-005);
  - the builder's calls recorded under U226 to U233 in FND-100; the ports of the new modules and
    the names, keys and seeds of their stores; the list of shop kinds (I02-E08-002); how the
    warehouse nearest the route is measured and what happens when no one warehouse has every
    product (I02-E08-004); and how a saved card is shown (I02-E08-008).
- Done: every item of I02-E07 and I02-E08 is Done; I02-E07-001, 002, 003, 004, 008 and 009 on
  the simulated run that FND-102 accepts.

## Status history

- 2026-12-04 — Created as Proposed.
- 2026-12-04 — In Progress. The evidence for the gate is gathered and its checklist written, under
  Sources and evidence; the approval itself awaits the user.
- 2026-12-04 — Done; the second I02 stage gate passed, answering U234, as recorded in
  [FND-102](../../../design/decisions/project-foundation.md#fnd-102--second-i02-stage-gate-passed).
  The user approved the second I02 stage as presented: the Demo controls and the sample data; the
  builder's calls U226 to U233; the ports of the new modules and the names, keys and seeds of their
  stores; the logos marked as Ubigo's own brand with no open licence; and the devbox run simulated
  on this machine in place of a run on the devbox itself. Every item of I02-E07 and I02-E08 is
  Done, and the gate checklist under Sources and evidence is ticked off. The last full
  `npm run check` under Node 22.21.0 passed in 603 s: 4,971 unit tests in 288 files, and 113
  end-to-end tests passed, 25 skipped by viewport design; committed locally as `7b0fff5`. I02 is
  closed again; I03 may start once the user says so.
