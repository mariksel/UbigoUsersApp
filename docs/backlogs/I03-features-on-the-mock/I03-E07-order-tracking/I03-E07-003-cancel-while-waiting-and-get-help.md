# I03-E07-003 — Cancel while waiting and get help

| Field | Value |
| --- | --- |
| ID | `I03-E07-003` |
| Parent | [I03-E07 — Order tracking](I03-E07-order-tracking-backlog.md) |
| Status | Proposed |
| Priority | High |
| Evidence | Approved; Planned |
| Created | 2026-12-03 |
| Last updated | 2026-12-04 |
| Completed | Not completed |

## Scope

Cancel the order after confirming while it waits for the restaurant; after acceptance there is no
cancel button and the screen points to support chat (FND-16, FND-17).

In a delivery from several restaurants, each restaurant's part can be cancelled separately until
that restaurant accepts it, and the rest continues with the total and fee recalculated (FND-61). A
scheduled order can be cancelled until the restaurant accepts it close to its preparation time
(FND-73). Credits spent on a cancelled order come back (FND-69). Text chat with the driver while
the order is on its way is built in I03-E28 (FND-90), which changes the "no driver contact" of
FND-17 for text chat only.

## Acceptance criteria

- Cancel is offered only while the order waits, and asks to confirm.
- After acceptance the screen offers support chat about the order instead.
- There are no call buttons and no restaurant contact; the only contact with the driver is the text
  chat of FND-90 while the order is on its way.
- Cancelling one part of a delivery from several restaurants is in
  [I03-E13-005 — Cancel one part of a combined delivery](../I03-E13-combined-deliveries-and-add-ons/I03-E13-005-cancel-one-part-of-a-combined-delivery.md),
  cancelling a scheduled order in
  [I03-E14-003 — A scheduled order until the restaurant accepts it](../I03-E14-scheduled-orders/I03-E14-003-a-scheduled-order-until-the-restaurant-accepts-it.md),
  and the credits that come back in
  [I03-E20-005 — Credits come back when an order does not go ahead](../I03-E20-credits-and-wallet/I03-E20-005-credits-come-back-when-an-order-does-not-go-ahead.md).
- Loading and error states are shown, and empty states where a list can be empty; when a call
  fails, as the fake's "fail the next call" switch makes it, the customer is told and can try again
  (FND-54).
- The screens work at the phone and tablet sizes, meet WCAG 2.2 AA, give every control an
  accessible name (REQ-PLAT-13), and take their words from the text catalogue.

## Dependencies

- [I03-E07-002 — Order status from waiting to delivered](I03-E07-002-order-status-from-waiting-to-delivered.md)
- [I02-E08-012 — Combined deliveries: parts, answers and cancelling](../../I02-foundations/I02-E08-fakes-for-the-extended-features/I02-E08-012-combined-deliveries-parts-answers-and-cancelling.md)
- [I02-E08-015 — Scheduled orders](../../I02-foundations/I02-E08-fakes-for-the-extended-features/I02-E08-015-scheduled-orders.md)

## Sources and evidence

- [Project foundation: FND-16](../../../design/decisions/project-foundation.md#fnd-16--customer-cancellation)
- [Project foundation: FND-17](../../../design/decisions/project-foundation.md#fnd-17--contact-and-support)
- [Project foundation: FND-54](../../../design/decisions/project-foundation.md#fnd-54--the-finished-app-has-more-features-all-production-ready)
- [Project foundation: FND-61](../../../design/decisions/project-foundation.md#fnd-61--cancelling-a-part-of-a-combined-delivery)
- [Project foundation: FND-69](../../../design/decisions/project-foundation.md#fnd-69--credits-come-back-when-an-order-does-not-go-ahead)
- [Project foundation: FND-73](../../../design/decisions/project-foundation.md#fnd-73--scheduled-orders-same-day)
- [Project foundation: FND-90](../../../design/decisions/project-foundation.md#fnd-90--chatting-with-the-driver)
- [Requirements: Order tracking](../../../design/requirements.md#order-tracking)
- [Requirements: Platforms and layout](../../../design/requirements.md#platforms-and-layout)

## Status history

- 2026-12-03 — Created as Proposed.
- 2026-12-04 — Scope updated for FND-54, FND-61, FND-69, FND-73 and FND-90 (FND-98).
- 2026-12-04 — Criteria shared with I03-E13-005, I03-E14-003 and I03-E20-005 moved there, so each
  rule lives in one item.
