# I03-E27-002 — Report a problem with a delivered order

| Field | Value |
| --- | --- |
| ID | `I03-E27-002` |
| Parent | [I03-E27 — Problem reports and refunds](I03-E27-problem-reports-and-refunds-backlog.md) |
| Status | Proposed |
| Priority | High |
| Evidence | Approved; Planned |
| Created | 2026-12-04 |
| Last updated | 2026-12-04 |
| Completed | Not completed |

## Scope

Up to 24 hours after delivery, the customer reports a missing, wrong or damaged item or a very late
delivery from the order, choosing the items and optionally adding a photo (FND-82). There is one
report per order, with up to 3 photos (FND-100).

## Acceptance criteria

- The report is offered on a delivered order until 24 hours after delivery, and not after; declined
  and cancelled orders offer none.
- The customer chooses one of: missing item, wrong item, damaged item, very late delivery.
- A very late delivery is one more than 30 minutes past the latest estimate (FND-100, answering
  U178).
- The customer chooses the items concerned from the order's items.
- The customer can report one of several units of a line (FND-100, answering U201).
- Up to 3 photos can be added from the device (FND-100, answering U178), and the report can be sent
  without one.
- An order has one report (FND-100, answering U178).
- Loading and error states are shown, and empty states where a list can be empty; when a call
  fails, as the fake's "fail the next call" switch makes it, the customer is told and can try again
  (FND-54).
- The screens work at the phone and tablet sizes, meet WCAG 2.2 AA, give every control an
  accessible name (REQ-PLAT-13), and take their words from the text catalogue.

## Dependencies

- [I03-E27-001 — Design the problem report screens](I03-E27-001-design-the-problem-report-screens.md)
- [I03-E08-002 — Order history and receipt](../I03-E08-after-delivery/I03-E08-002-order-history-and-receipt.md)
- [I02-E08-021 — Problem reports and refunds](../../I02-foundations/I02-E08-fakes-for-the-extended-features/I02-E08-021-problem-reports-and-refunds.md)

## Sources and evidence

- [Project foundation: FND-82](../../../design/decisions/project-foundation.md#fnd-82--reporting-a-problem-with-an-order-and-refunds)
- [Project foundation: FND-54](../../../design/decisions/project-foundation.md#fnd-54--the-finished-app-has-more-features-all-production-ready)
- [Project foundation: FND-100](../../../design/decisions/project-foundation.md#fnd-100--rules-the-extended-features-need)
- [Requirements: Platforms and layout](../../../design/requirements.md#platforms-and-layout)
- [Requirements: Problem reports and refunds](../../../design/requirements.md#problem-reports-and-refunds)

## Status history

- 2026-12-04 — Created as Proposed.
- 2026-12-04 — Question answered by FND-100 (U178); criteria updated.
- 2026-12-04 — Rule of FND-100 added (U201).
