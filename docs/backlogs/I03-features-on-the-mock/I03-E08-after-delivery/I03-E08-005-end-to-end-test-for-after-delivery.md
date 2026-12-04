# I03-E08-005 — End-to-end test for after delivery

| Field | Value |
| --- | --- |
| ID | `I03-E08-005` |
| Parent | [I03-E08 — After delivery](I03-E08-after-delivery-backlog.md) |
| Status | Proposed |
| Priority | High |
| Evidence | Approved; Planned |
| Created | 2026-12-03 |
| Last updated | 2026-12-04 |
| Completed | Not completed |

## Scope

A Playwright test that walks through the after delivery requirements against the fakes, starting
from reset demo data, in Chromium at the phone, tablet and desktop sizes (FND-32, FND-94).

## Acceptance criteria

- Each requirement in the after delivery section is covered by a step of the test.
- Each acceptance criterion of the epic's use-case items is covered by a step of the test,
  including the refusals, error states and empty states (FND-54).
- The test covers the receipt of a card-paid delivery from several restaurants, rating each
  restaurant, and a public and a private comment (FND-63, FND-79, FND-85).
- The test passes at the phone, tablet and desktop sizes and runs in `npm run check`.

## Dependencies

- [I03-E08-002 — Order history and receipt](I03-E08-002-order-history-and-receipt.md)
- [I03-E08-003 — Reorder](I03-E08-003-reorder.md)
- [I03-E08-004 — Rate an order](I03-E08-004-rate-an-order.md)

## Sources and evidence

- [Project foundation: FND-32](../../../design/decisions/project-foundation.md#fnd-32--supported-browsers-and-devices-for-now)
- [Project foundation: FND-54](../../../design/decisions/project-foundation.md#fnd-54--the-finished-app-has-more-features-all-production-ready)
- [Project foundation: FND-63](../../../design/decisions/project-foundation.md#fnd-63--rating-a-combined-delivery)
- [Project foundation: FND-79](../../../design/decisions/project-foundation.md#fnd-79--orders-can-be-paid-by-card-or-cash)
- [Project foundation: FND-85](../../../design/decisions/project-foundation.md#fnd-85--public-written-reviews)
- [Project foundation: FND-94](../../../design/decisions/project-foundation.md#fnd-94--the-software-must-be-developable-in-the-devbox-environment)
- [Requirements: After delivery](../../../design/requirements.md#after-delivery)

## Status history

- 2026-12-03 — Created as Proposed.
- 2026-12-04 — Scope updated for FND-54, FND-63, FND-79, FND-85 and FND-94 (FND-98).
