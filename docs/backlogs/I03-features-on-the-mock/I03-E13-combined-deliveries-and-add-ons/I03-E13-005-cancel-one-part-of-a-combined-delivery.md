# I03-E13-005 — Cancel one part of a combined delivery

| Field | Value |
| --- | --- |
| ID | `I03-E13-005` |
| Parent | [I03-E13 — Combined deliveries and add-ons](I03-E13-combined-deliveries-and-add-ons-backlog.md) |
| Status | Proposed |
| Priority | High |
| Evidence | Approved; Planned |
| Created | 2026-12-04 |
| Last updated | 2026-12-04 |
| Completed | Not completed |

## Scope

Cancel one restaurant's part of a combined delivery until that restaurant accepts it, FND-16
applied per part; the rest continues with the total and fee recalculated as in FND-59 (FND-61).

## Acceptance criteria

- Each part can be cancelled, after confirming, only while its restaurant has not accepted it;
  after acceptance the screen offers support chat instead (FND-17).
- After a part is cancelled, the rest continues, its items and surcharge are taken off the total,
  and cancelling the first restaurant's part makes the next restaurant the base for the fee, as in
  FND-59.
- When every part is cancelled by the customer, the order is cancelled; when every part drops and
  at least one restaurant declined, it ends as declined (FND-100, answering U162).
- When a part is cancelled, the service fee is worked out again on the remaining food, with the
  same rounding and bounds, and the difference is refunded (FND-100, answering U203).
- Loading and error states are shown, and empty states where a list can be empty; when a call
  fails, as the fake's "fail the next call" switch makes it, the customer is told and can try
  again.
- The screens work at the phone and tablet sizes, meet WCAG 2.2 AA, give every control an
  accessible name (REQ-PLAT-13), and take their words from the text catalogue.

## Dependencies

- [I03-E13-004 — One restaurant declines while the others accept](I03-E13-004-one-restaurant-declines-while-the-others-accept.md)
- [I03-E07-003 — Cancel while waiting and get help](../I03-E07-order-tracking/I03-E07-003-cancel-while-waiting-and-get-help.md)
- [I02-E08-012 — Combined deliveries: parts, answers and cancelling](../../I02-foundations/I02-E08-fakes-for-the-extended-features/I02-E08-012-combined-deliveries-parts-answers-and-cancelling.md)

## Sources and evidence

- [Project foundation: FND-61](../../../design/decisions/project-foundation.md#fnd-61--cancelling-a-part-of-a-combined-delivery)
- [Project foundation: FND-59](../../../design/decisions/project-foundation.md#fnd-59--one-restaurant-declining-does-not-stop-the-others)
- [Project foundation: FND-16](../../../design/decisions/project-foundation.md#fnd-16--customer-cancellation)
- [Project foundation: FND-17](../../../design/decisions/project-foundation.md#fnd-17--contact-and-support)
- [Project foundation: FND-54](../../../design/decisions/project-foundation.md#fnd-54--the-finished-app-has-more-features-all-production-ready)
- [Requirements: Platforms and layout](../../../design/requirements.md#platforms-and-layout)
- [Orders module](../../../design/modules/orders.md)
- [Project foundation: FND-100](../../../design/decisions/project-foundation.md#fnd-100--rules-the-extended-features-need)

## Status history

- 2026-12-04 — Created as Proposed.
- 2026-12-04 — Rules of FND-100 added (U162, U203).
