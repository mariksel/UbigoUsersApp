# I03-E12-001 — I03 stage gate

| Field | Value |
| --- | --- |
| ID | `I03-E12-001` |
| Parent | [I03-E12 — Stage gate](I03-E12-stage-gate-backlog.md) |
| Status | Proposed |
| Priority | Critical |
| Evidence | Approved; Planned |
| Created | 2026-12-03 |
| Last updated | 2026-12-03 |
| Completed | Not completed |

## Scope

The stage gate for I03: every first-release feature works against the fakes. Evidence changes to
Implemented only where code exists.

## Acceptance criteria

- Every requirements section has its features and end-to-end test.
- No fake was added outside the I02 ports (FND-22).
- The design pages match the code, with Implemented evidence where code exists.
- `npm run check` passes.
- The user has used the app in Chrome at phone, tablet and desktop sizes and approved the stage.

## Dependencies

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

## Sources and evidence

- [Project foundation: FND-7](../../../design/decisions/project-foundation.md#fnd-7--first-release-scope)
- [Project foundation: FND-22](../../../design/decisions/project-foundation.md#fnd-22--backend-contract-timing-and-the-mock-in-foundations)
- [Project foundation: FND-28](../../../design/decisions/project-foundation.md#fnd-28--stage-gates)
- [Project foundation: FND-32](../../../design/decisions/project-foundation.md#fnd-32--supported-browsers-and-devices-for-now)
- [Implementation roadmap](../../../design/roadmap/implementation-roadmap.md)

## Status history

- 2026-12-03 — Created as Proposed.
