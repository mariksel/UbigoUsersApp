# I03-E14-003 — A scheduled order until the restaurant accepts it

| Field | Value |
| --- | --- |
| ID | `I03-E14-003` |
| Parent | [I03-E14 — Scheduled orders](I03-E14-scheduled-orders-backlog.md) |
| Status | Proposed |
| Priority | High |
| Evidence | Approved; Planned |
| Created | 2026-12-04 |
| Last updated | 2026-12-04 |
| Completed | Not completed |

## Scope

A placed scheduled order waits until the restaurant accepts it close to its preparation time, and
the customer can cancel it until then, as FND-16 (FND-73).

The restaurant is asked to accept it 15 minutes before it would start preparing it, and it counts
toward the five orders in progress (FND-64) only once accepted (FND-100).

## Acceptance criteria

- A scheduled order shows its slot and that it is scheduled, in tracking and in the orders list.
- The restaurant is asked to accept a scheduled order 15 minutes before it would start preparing
  it (FND-100, answering U154).
- A scheduled order counts toward the five orders in progress only once its restaurant accepts it
  (FND-100, answering U152).
- Until the restaurant accepts it, the customer can cancel it after confirming; after acceptance
  there is no cancel and the screen offers support chat (FND-17).
- After acceptance the order continues like any order, planned to arrive at the start of its slot;
  any time within the slot counts as on time (FND-100, answering U195).
- Loading and error states are shown, and empty states where a list can be empty; when a call
  fails, as the fake's "fail the next call" switch makes it, the customer is told and can try
  again.
- The screens work at the phone and tablet sizes, meet WCAG 2.2 AA, give every control an
  accessible name (REQ-PLAT-13), and take their words from the text catalogue.

## Dependencies

- [I03-E14-002 — Choose as soon as possible or a delivery slot](I03-E14-002-choose-as-soon-as-possible-or-a-delivery-slot.md)
- [I03-E07-002 — Order status from waiting to delivered](../I03-E07-order-tracking/I03-E07-002-order-status-from-waiting-to-delivered.md)
- [I03-E07-003 — Cancel while waiting and get help](../I03-E07-order-tracking/I03-E07-003-cancel-while-waiting-and-get-help.md)
- [I02-E08-015 — Scheduled orders](../../I02-foundations/I02-E08-fakes-for-the-extended-features/I02-E08-015-scheduled-orders.md)

## Sources and evidence

- [Project foundation: FND-73](../../../design/decisions/project-foundation.md#fnd-73--scheduled-orders-same-day)
- [Project foundation: FND-16](../../../design/decisions/project-foundation.md#fnd-16--customer-cancellation)
- [Project foundation: FND-17](../../../design/decisions/project-foundation.md#fnd-17--contact-and-support)
- [Project foundation: FND-64](../../../design/decisions/project-foundation.md#fnd-64--up-to-five-orders-in-progress-at-once)
- [Project foundation: FND-54](../../../design/decisions/project-foundation.md#fnd-54--the-finished-app-has-more-features-all-production-ready)
- [Project foundation: FND-100](../../../design/decisions/project-foundation.md#fnd-100--rules-the-extended-features-need)
- [Requirements: Platforms and layout](../../../design/requirements.md#platforms-and-layout)
- [Orders module](../../../design/modules/orders.md)

## Status history

- 2026-12-04 — Created as Proposed.
- 2026-12-04 — Questions answered by FND-100 (U152, U154); criteria updated. The cancel rule for
  scheduled orders shared with I03-E07-003 now lives here only.
- 2026-12-04 — Rule of FND-100 added (U195).
