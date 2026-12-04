# I02-E08-026 — Sample data for the extended features

| Field | Value |
| --- | --- |
| ID | `I02-E08-026` |
| Parent | [I02-E08 — Fakes for the extended features](I02-E08-fakes-for-the-extended-features-backlog.md) |
| Status | Done |
| Priority | High |
| Evidence | Approved; Implemented |
| Created | 2026-12-04 |
| Last updated | 2026-12-04 |
| Completed | 2026-12-04 |

## Scope

Sample data for every new fake, so each rule of FND-55 to FND-97 can be shown and tested offline.
The mockups' data stays as it is (FND-44); everything added is fictional (FND-94).

Module: System, through each module's fake.

## Acceptance criteria

- Shops of each kind FND-86 names, with fixed packs (FND-88), 18+ products and a pharmacy of
  over-the-counter products (FND-87); dishes with every dietary tag (FND-84); and restaurants at
  each price level (FND-83).
- Restaurants and shops within 2 km of each other for combined deliveries, and some farther than 2
  km, so each limit of FND-57 can be shown.
- Several warehouses in different areas and cities, with Ubigo products and stock (FND-97).
- Promotions of every kind FND-65 approves, promo codes with each condition of FND-71, and
  member-only deals (FND-78).
- The demo customer has credits from several sources, some expiring soon (FND-68), a saved dummy
  card (FND-79), favourites (FND-76), and public reviews with replies (FND-85).
- Every name, phone number, card number and code is fictional and obviously dummy; street names
  follow FND-48 (FND-94).
- Each changed store's seed version is raised, so a device reseeds only the changed stores.
- Reset demo data restores all of it, and the existing demo data and mockup screens are unchanged
  (FND-30, FND-44).

## Dependencies

- [I02-E04-003 — Sample data](../I02-E04-fake-backend/I02-E04-003-sample-data.md)
- [I02-E08-003 — Discovery sorting and filters](I02-E08-003-discovery-sorting-and-filters.md)
- [I02-E08-009 — Membership](I02-E08-009-membership.md)
- [I02-E08-010 — Gift cards](I02-E08-010-gift-cards.md)
- [I02-E08-014 — Adding to a placed delivery, with re-timing](I02-E08-014-adding-to-a-placed-delivery-with-re-timing.md)
- [I02-E08-018 — Group orders](I02-E08-018-group-orders.md)
- [I02-E08-019 — Favourites](I02-E08-019-favourites.md)
- [I02-E08-021 — Problem reports and refunds](I02-E08-021-problem-reports-and-refunds.md)
- [I02-E08-022 — Public reviews, replies and ratings of combined deliveries](I02-E08-022-public-reviews-replies-and-ratings-of-combined-deliveries.md)
- [I02-E08-024 — Delivery instructions, leave at the door and the 18+ handover](I02-E08-024-delivery-instructions-leave-at-the-door-and-the-18-handover.md)

## Sources and evidence

- [Project foundation: FND-44](../../../design/decisions/project-foundation.md#fnd-44--builders-proposals-approved-at-the-i01-gate)
- [Project foundation: FND-48](../../../design/decisions/project-foundation.md#fnd-48--real-tirana-street-names-on-the-synthetic-map)
- [Project foundation: FND-57](../../../design/decisions/project-foundation.md#fnd-57--at-most-three-restaurants-close-together)
- [Project foundation: FND-65](../../../design/decisions/project-foundation.md#fnd-65--kinds-of-promotions-and-earned-credits)
- [Project foundation: FND-71](../../../design/decisions/project-foundation.md#fnd-71--promo-code-conditions)
- [Project foundation: FND-83](../../../design/decisions/project-foundation.md#fnd-83--filters-and-sorting)
- [Project foundation: FND-84](../../../design/decisions/project-foundation.md#fnd-84--dietary-tags-on-dishes)
- [Project foundation: FND-86](../../../design/decisions/project-foundation.md#fnd-86--a-marketplace-of-any-kind-of-shop)
- [Project foundation: FND-87](../../../design/decisions/project-foundation.md#fnd-87--age-restricted-products)
- [Project foundation: FND-88](../../../design/decisions/project-foundation.md#fnd-88--weighed-goods-only-as-fixed-packs)
- [Project foundation: FND-94](../../../design/decisions/project-foundation.md#fnd-94--the-software-must-be-developable-in-the-devbox-environment)
- [Project foundation: FND-97](../../../design/decisions/project-foundation.md#fnd-97--ubigos-own-products-from-its-warehouse)
- [Fake backend: sample data](../../../design/integrations/fake-backend.md#sample-data)
- [Data: change rules](../../../design/data/persistence.md#change-rules)
- [Project foundation: FND-100](../../../design/decisions/project-foundation.md#fnd-100--rules-the-extended-features-need)
- [Project foundation: FND-102](../../../design/decisions/project-foundation.md#fnd-102--second-i02-stage-gate-passed)

## Status history

- 2026-12-04 — Created as Proposed.
- 2026-12-04 — In Progress. The sample data is being built; what it holds is the builder's call,
  since no record decides it.
- 2026-12-04 — Still In Progress. Missing: no florist or electronics sample shop, no sample places
  more than 2 km apart, and no reviews by the demo customer, which the sample data leaves out on
  purpose.
- 2026-12-04 — Still In Progress. Closed: a florist, Lulëtorja Zambak, and an electronics shop,
  Elektro Shkëndija, on real Tirana streets; the electronics shop lies more than 2 km from some
  restaurants and the demo address; the demo customer has two public reviews, one with a reply
  (`reviews` seed version 3); and a sample problem report waits for review
  (`problem-reports` seed version 2). The mockups' prices and screens are unchanged. Remaining:
  the user's approval of the sample data, the builder's call.
- 2026-12-04 — Still In Progress, awaiting the user's approval at I02-E09. Every other criterion
  holds. From a clean `npm ci` under Node 22.21.0 (npm 10.9.4), the full `npm run check` passes in
  413 s: 4,905 unit tests in 287 files, coverage 99.09% of statements, 96.17% of branches, 99.38%
  of functions and 99.08% of lines, no architecture violation in 1,094 modules, and 110 end-to-end
  tests passing in the installed Chrome, 25 skipped by viewport design; committed locally as
  `172c8bb`. The sample data is put to the user at the gate (U229).
- 2026-12-04 — Done; the second I02 stage gate passed, answering U234, as recorded in
  [FND-102](../../../design/decisions/project-foundation.md#fnd-102--second-i02-stage-gate-passed).
  The user approved the sample data (U229). The last full `npm run check` under Node 22.21.0 passed
  in 603 s: 4,971 unit tests in 288 files, and 113 end-to-end tests passed, 25 skipped by viewport
  design; committed locally as `7b0fff5`.
