# I03-E30-005 — End-to-end test for Ubigo products

| Field | Value |
| --- | --- |
| ID | `I03-E30-005` |
| Parent | [I03-E30 — Ubigo products](I03-E30-ubigo-products-backlog.md) |
| Status | Proposed |
| Priority | High |
| Evidence | Approved; Planned |
| Created | 2026-12-04 |
| Last updated | 2026-12-04 |
| Completed | Not completed |

## Scope

A Playwright test that walks through the Ubigo products use cases against the fakes, starting from
reset demo data, in Chromium at the phone, tablet and desktop sizes (FND-32), with Playwright
1.56.1 and no network (FND-94).

## Acceptance criteria

- Each acceptance criterion of this epic's use-case items is covered by a step of the test,
  including its error and empty states (FND-54).
- An order of Ubigo products alone shows the 100 ALL flat fee, and products added on tracking are
  refused after the first pick-up.
- The test finds controls by their accessible role and name (REQ-PLAT-13).
- The test passes at the phone, tablet and desktop sizes, offline, and runs in `npm run check`
  (FND-94).

## Dependencies

- [I03-E30-002 — Order from the Ubigo store](I03-E30-002-order-from-the-ubigo-store.md)
- [I03-E30-003 — Ubigo product suggestions in the cart and checkout](I03-E30-003-ubigo-product-suggestions-in-the-cart-and-checkout.md)
- [I03-E30-004 — Add Ubigo products from the tracking screen](I03-E30-004-add-ubigo-products-from-the-tracking-screen.md)

## Sources and evidence

- [Project foundation: FND-32](../../../design/decisions/project-foundation.md#fnd-32--supported-browsers-and-devices-for-now)
- [Project foundation: FND-94](../../../design/decisions/project-foundation.md#fnd-94--the-software-must-be-developable-in-the-devbox-environment)
- [Project foundation: FND-54](../../../design/decisions/project-foundation.md#fnd-54--the-finished-app-has-more-features-all-production-ready)
- [Project foundation: FND-97](../../../design/decisions/project-foundation.md#fnd-97--ubigos-own-products-from-its-warehouse)
- [Requirements: Ubigo products](../../../design/requirements.md#ubigo-products)

## Status history

- 2026-12-04 — Created as Proposed.
