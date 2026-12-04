# I02-E09-001 — Second I02 stage gate

| Field | Value |
| --- | --- |
| ID | `I02-E09-001` |
| Parent | [I02-E09 — Second stage gate](I02-E09-second-stage-gate-backlog.md) |
| Status | Proposed |
| Priority | Critical |
| Evidence | Approved; Planned |
| Created | 2026-12-04 |
| Last updated | 2026-12-04 |
| Completed | Not completed |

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

## Status history

- 2026-12-04 — Created as Proposed.
