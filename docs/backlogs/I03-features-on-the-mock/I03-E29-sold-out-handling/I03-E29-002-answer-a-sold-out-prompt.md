# I03-E29-002 — Answer a sold-out prompt

| Field | Value |
| --- | --- |
| ID | `I03-E29-002` |
| Parent | [I03-E29 — Sold-out handling](I03-E29-sold-out-handling-backlog.md) |
| Status | Proposed |
| Priority | High |
| Evidence | Approved; Planned |
| Created | 2026-12-04 |
| Last updated | 2026-12-04 |
| Completed | Not completed |

## Scope

The customer gets an in-app prompt to approve the substitute the restaurant suggests, remove the
item, or cancel the order (FND-77). A substitute is charged at its own menu price; in a delivery
from several restaurants, cancelling from the prompt cancels only that restaurant's part; an order
or part left empty by removing the item is cancelled as the restaurant's doing, and everything paid
for it comes back (FND-100).

## Acceptance criteria

- The prompt appears in the app while the order is open, and shows the sold-out item, the suggested
  substitute and the time left to answer.
- Approving puts the substitute in the order; removing takes the item off and reduces the total;
  cancelling cancels the order, or in a delivery from several restaurants only that restaurant's
  part (FND-100, answering U175).
- The order's items, total and amount to pay follow the answer.
- A substitute is charged at its own menu price, the difference added or refunded like any other
  change (FND-100, answering U175).
- When removing the item, by choice or after the 5-minute time-out, leaves an order or a part
  empty, it is cancelled as the restaurant's doing ("Cancelled, sold out"), and everything paid for
  it comes back, the card first and then credits, with the code use returned (FND-100, answering
  U175 and U194).
- Loading and error states are shown, and empty states where a list can be empty; when a call
  fails, as the fake's "fail the next call" switch makes it, the customer is told and can try again
  (FND-54).
- The screens work at the phone and tablet sizes, meet WCAG 2.2 AA, give every control an
  accessible name (REQ-PLAT-13), and take their words from the text catalogue.

## Dependencies

- [I03-E29-001 — Design the sold-out prompt](I03-E29-001-design-the-sold-out-prompt.md)
- [I03-E07-002 — Order status from waiting to delivered](../I03-E07-order-tracking/I03-E07-002-order-status-from-waiting-to-delivered.md)
- [I03-E11-002 — Order and chat banners](../I03-E11-notifications/I03-E11-002-order-and-chat-banners.md)
- [I02-E08-020 — Sold-out prompt](../../I02-foundations/I02-E08-fakes-for-the-extended-features/I02-E08-020-sold-out-prompt.md)

## Sources and evidence

- [Project foundation: FND-77](../../../design/decisions/project-foundation.md#fnd-77--sold-out-items-after-ordering)
- [Project foundation: FND-54](../../../design/decisions/project-foundation.md#fnd-54--the-finished-app-has-more-features-all-production-ready)
- [Project foundation: FND-100](../../../design/decisions/project-foundation.md#fnd-100--rules-the-extended-features-need)
- [Requirements: Platforms and layout](../../../design/requirements.md#platforms-and-layout)
- [Requirements: Sold-out items](../../../design/requirements.md#sold-out-items)

## Status history

- 2026-12-04 — Created as Proposed.
- 2026-12-04 — Questions answered by FND-100 (U175, U194); criteria updated.
