# I03-E12-001 — I03 stage gate

| Field | Value |
| --- | --- |
| ID | `I03-E12-001` |
| Parent | [I03-E12 — Stage gate](I03-E12-stage-gate-backlog.md) |
| Status | Proposed |
| Priority | Critical |
| Evidence | Approved; Planned |
| Created | 2026-12-03 |
| Last updated | 2026-12-04 |
| Completed | Not completed |

## Scope

The stage gate for I03: every first-release feature works against the fakes. Evidence changes to
Implemented only where code exists.

Since FND-54 the stage gate also covers the extended features of FND-55 to FND-97, in the eleven
updated epics and in I03-E13 to I03-E30 (FND-98), every one production ready and developed and
tested in the devbox environment (FND-94).

## Acceptance criteria

- Every requirements section has its features and end-to-end test.
- No fake was added outside the I02 ports; the fakes of the extended features come from I02-E08
  (FND-22, FND-96).
- The design pages match the code, with Implemented evidence where code exists.
- `npm run check` passes in the devbox environment, offline, with no single command taking more
  than 20 minutes (FND-94).
- The user has used the app in Chrome at phone, tablet and desktop sizes and approved the stage.
- Every feature is production ready, not a demo: loading, empty and error states, accessibility
  (REQ-PLAT-13) and the phone and tablet layouts are covered by its items and tests (FND-54).

## Dependencies

- [I02-E09-001 — Second I02 stage gate](../../I02-foundations/I02-E09-second-stage-gate/I02-E09-001-second-i02-stage-gate.md)
- [I03-E01-005 — End-to-end test for sign-in and account](../I03-E01-sign-in-and-account/I03-E01-005-end-to-end-test-for-sign-in-and-account.md)
- [I03-E02-005 — End-to-end test for delivery address](../I03-E02-delivery-address/I03-E02-005-end-to-end-test-for-delivery-address.md)
- [I03-E03-005 — End-to-end test for discover restaurants](../I03-E03-discover-restaurants/I03-E03-005-end-to-end-test-for-discover-restaurants.md)
- [I03-E04-004 — End-to-end test for restaurant and menu](../I03-E04-restaurant-and-menu/I03-E04-004-end-to-end-test-for-restaurant-and-menu.md)
- [I03-E05-004 — End-to-end test for cart](../I03-E05-cart/I03-E05-004-end-to-end-test-for-cart.md)
- [I03-E06-004 — End-to-end test for checkout](../I03-E06-checkout/I03-E06-004-end-to-end-test-for-checkout.md)
- [I03-E07-005 — End-to-end test for order tracking](../I03-E07-order-tracking/I03-E07-005-end-to-end-test-for-order-tracking.md)
- [I03-E08-005 — End-to-end test for after delivery](../I03-E08-after-delivery/I03-E08-005-end-to-end-test-for-after-delivery.md)
- [I03-E09-005 — End-to-end test for profile](../I03-E09-profile/I03-E09-005-end-to-end-test-for-profile.md)
- [I03-E10-004 — End-to-end test for support chat](../I03-E10-support-chat/I03-E10-004-end-to-end-test-for-support-chat.md)
- [I03-E11-004 — End-to-end test for notifications](../I03-E11-notifications/I03-E11-004-end-to-end-test-for-notifications.md)
- [I03-E13-009 — End-to-end test for combined deliveries and add-ons](../I03-E13-combined-deliveries-and-add-ons/I03-E13-009-end-to-end-test-for-combined-deliveries-and-add-ons.md)
- [I03-E14-004 — End-to-end test for scheduled orders](../I03-E14-scheduled-orders/I03-E14-004-end-to-end-test-for-scheduled-orders.md)
- [I03-E15-004 — End-to-end test for pickup](../I03-E15-pickup/I03-E15-004-end-to-end-test-for-pickup.md)
- [I03-E16-005 — End-to-end test for group orders](../I03-E16-group-orders/I03-E16-005-end-to-end-test-for-group-orders.md)
- [I03-E17-004 — End-to-end test for favourites](../I03-E17-favourites/I03-E17-004-end-to-end-test-for-favourites.md)
- [I03-E18-004 — End-to-end test for card payments](../I03-E18-card-payments/I03-E18-004-end-to-end-test-for-card-payments.md)
- [I03-E19-007 — End-to-end test for promotions and the Offers page](../I03-E19-promotions-and-the-offers-page/I03-E19-007-end-to-end-test-for-promotions-and-the-offers-page.md)
- [I03-E20-006 — End-to-end test for credits and wallet](../I03-E20-credits-and-wallet/I03-E20-006-end-to-end-test-for-credits-and-wallet.md)
- [I03-E21-005 — End-to-end test for membership](../I03-E21-membership/I03-E21-005-end-to-end-test-for-membership.md)
- [I03-E22-004 — End-to-end test for gift cards](../I03-E22-gift-cards/I03-E22-004-end-to-end-test-for-gift-cards.md)
- [I03-E23-005 — End-to-end test for tips and service fee](../I03-E23-tips-and-service-fee/I03-E23-005-end-to-end-test-for-tips-and-service-fee.md)
- [I03-E24-006 — End-to-end test for shops marketplace](../I03-E24-shops-marketplace/I03-E24-006-end-to-end-test-for-shops-marketplace.md)
- [I03-E25-006 — End-to-end test for filters, sorting and dietary tags](../I03-E25-filters-sorting-and-dietary-tags/I03-E25-006-end-to-end-test-for-filters-sorting-and-dietary-tags.md)
- [I03-E26-004 — End-to-end test for public reviews](../I03-E26-public-reviews/I03-E26-004-end-to-end-test-for-public-reviews.md)
- [I03-E27-004 — End-to-end test for problem reports and refunds](../I03-E27-problem-reports-and-refunds/I03-E27-004-end-to-end-test-for-problem-reports-and-refunds.md)
- [I03-E28-006 — End-to-end test for driver chat and delivery instructions](../I03-E28-driver-chat-and-delivery-instructions/I03-E28-006-end-to-end-test-for-driver-chat-and-delivery-instructions.md)
- [I03-E29-004 — End-to-end test for sold-out handling](../I03-E29-sold-out-handling/I03-E29-004-end-to-end-test-for-sold-out-handling.md)
- [I03-E30-005 — End-to-end test for Ubigo products](../I03-E30-ubigo-products/I03-E30-005-end-to-end-test-for-ubigo-products.md)

## Sources and evidence

- [Project foundation: FND-7](../../../design/decisions/project-foundation.md#fnd-7--first-release-scope)
- [Project foundation: FND-22](../../../design/decisions/project-foundation.md#fnd-22--backend-contract-timing-and-the-mock-in-foundations)
- [Project foundation: FND-28](../../../design/decisions/project-foundation.md#fnd-28--stage-gates)
- [Project foundation: FND-32](../../../design/decisions/project-foundation.md#fnd-32--supported-browsers-and-devices-for-now)
- [Project foundation: FND-54](../../../design/decisions/project-foundation.md#fnd-54--the-finished-app-has-more-features-all-production-ready)
- [Project foundation: FND-94](../../../design/decisions/project-foundation.md#fnd-94--the-software-must-be-developable-in-the-devbox-environment)
- [Project foundation: FND-96](../../../design/decisions/project-foundation.md#fnd-96--i02-reopens-for-the-devbox-migration-and-the-new-fakes)
- [Project foundation: FND-98](../../../design/decisions/project-foundation.md#fnd-98--backlog-shape-for-the-extended-features)
- [Implementation roadmap](../../../design/roadmap/implementation-roadmap.md)
- [Requirements: Platforms and layout](../../../design/requirements.md#platforms-and-layout)

## Status history

- 2026-12-03 — Created as Proposed.
- 2026-12-04 — Scope updated for FND-54, FND-94, FND-96 and FND-98 (FND-98).
