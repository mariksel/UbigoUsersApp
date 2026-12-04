# I02-E08 — Fakes for the extended features

Every port, fake and engine that the features of FND-55 to FND-97 need, with their sample data and
developer controls, so that I03 only builds features on top of them (FND-22, FND-96, FND-98). This
is the foundation of I03: each item states the rules its fake must enforce, quoted from the
decision records, and names what is not decided yet, which the user settles before that item is
Ready. Every fake keeps its state on the device, works offline and follows the module graph
(FND-21, FND-30, FND-94). The project foundation decisions stay authoritative for every rule. Part
of [I02 — Foundations](../I02-foundations-backlog.md).

On 2026-12-04 the fakes of every item are built; fourteen items are Done, and each of the other
twelve says in its status history what it still misses. The full `npm run check` runs in I02-E09.

## Items

- [I02-E08-001 — Modules and graph edges for the extended features](I02-E08-001-modules-and-graph-edges-for-the-extended-features.md) — Done — Priority: High — Last updated: 2026-12-04
- [I02-E08-002 — Shops catalogue: kinds, packs, 18+, over the counter, dietary tags and price levels](I02-E08-002-shops-catalogue.md) — In Progress — Priority: High — Last updated: 2026-12-04
- [I02-E08-003 — Discovery sorting and filters](I02-E08-003-discovery-sorting-and-filters.md) — In Progress — Priority: High — Last updated: 2026-12-04
- [I02-E08-004 — Ubigo warehouses and products](I02-E08-004-ubigo-warehouses-and-products.md) — In Progress — Priority: High — Last updated: 2026-12-04
- [I02-E08-005 — Pricing engine](I02-E08-005-pricing-engine.md) — In Progress — Priority: High — Last updated: 2026-12-04
- [I02-E08-006 — Promotions engine](I02-E08-006-promotions-engine.md) — In Progress — Priority: High — Last updated: 2026-12-04
- [I02-E08-007 — Credits ledger](I02-E08-007-credits-ledger.md) — Done — Priority: High — Last updated: 2026-12-04
- [I02-E08-008 — Card payments and refunds](I02-E08-008-card-payments-and-refunds.md) — In Progress — Priority: High — Last updated: 2026-12-04
- [I02-E08-009 — Membership](I02-E08-009-membership.md) — Done — Priority: High — Last updated: 2026-12-04
- [I02-E08-010 — Gift cards](I02-E08-010-gift-cards.md) — Done — Priority: High — Last updated: 2026-12-04
- [I02-E08-011 — Checkout quote and placing with the new price parts](I02-E08-011-checkout-quote-and-placing-with-the-new-price-parts.md) — In Progress — Priority: High — Last updated: 2026-12-04
- [I02-E08-012 — Combined deliveries: parts, answers and cancelling](I02-E08-012-combined-deliveries-parts-answers-and-cancelling.md) — Done — Priority: High — Last updated: 2026-12-04
- [I02-E08-013 — Multi-stop route and timed preparation](I02-E08-013-multi-stop-route-and-timed-preparation.md) — Done — Priority: High — Last updated: 2026-12-04
- [I02-E08-014 — Adding to a placed delivery, with re-timing](I02-E08-014-adding-to-a-placed-delivery-with-re-timing.md) — In Progress — Priority: High — Last updated: 2026-12-04
- [I02-E08-015 — Scheduled orders](I02-E08-015-scheduled-orders.md) — Done — Priority: High — Last updated: 2026-12-04
- [I02-E08-016 — Pickup](I02-E08-016-pickup.md) — Done — Priority: High — Last updated: 2026-12-04
- [I02-E08-017 — Five orders in progress at once](I02-E08-017-five-orders-in-progress-at-once.md) — In Progress — Priority: High — Last updated: 2026-12-04
- [I02-E08-018 — Group orders](I02-E08-018-group-orders.md) — Done — Priority: High — Last updated: 2026-12-04
- [I02-E08-019 — Favourites](I02-E08-019-favourites.md) — Done — Priority: High — Last updated: 2026-12-04
- [I02-E08-020 — Sold-out prompt](I02-E08-020-sold-out-prompt.md) — Done — Priority: High — Last updated: 2026-12-04
- [I02-E08-021 — Problem reports and refunds](I02-E08-021-problem-reports-and-refunds.md) — Done — Priority: High — Last updated: 2026-12-04
- [I02-E08-022 — Public reviews, replies and ratings of combined deliveries](I02-E08-022-public-reviews-replies-and-ratings-of-combined-deliveries.md) — Done — Priority: High — Last updated: 2026-12-04
- [I02-E08-023 — Driver chat](I02-E08-023-driver-chat.md) — Done — Priority: High — Last updated: 2026-12-04
- [I02-E08-024 — Delivery instructions, leave at the door and the 18+ handover](I02-E08-024-delivery-instructions-leave-at-the-door-and-the-18-handover.md) — In Progress — Priority: High — Last updated: 2026-12-04
- [I02-E08-025 — Developer controls for the extended features](I02-E08-025-developer-controls-for-the-extended-features.md) — In Progress — Priority: High — Last updated: 2026-12-04
- [I02-E08-026 — Sample data for the extended features](I02-E08-026-sample-data-for-the-extended-features.md) — In Progress — Priority: High — Last updated: 2026-12-04
