# I03-E27-003 — Report outcome and refund

| Field | Value |
| --- | --- |
| ID | `I03-E27-003` |
| Parent | [I03-E27 — Problem reports and refunds](I03-E27-problem-reports-and-refunds-backlog.md) |
| Status | Proposed |
| Priority | High |
| Evidence | Approved; Planned |
| Created | 2026-12-04 |
| Last updated | 2026-12-04 |
| Completed | Not completed |

## Scope

Support reviews the report, simulated by the fake, and the customer sees its outcome. A refund is
credits, or back to the card for a card-paid order: the customer of a card-paid order chooses
credits (at once) or the card (in 5 to 10 days); a cash order is always refunded as credits
(FND-82, U209).
The refund choice is made when reporting; missing items are refunded automatically at their price,
and other problems are reviewed by Ubigo, which approves a full or partial amount (FND-100).

## Acceptance criteria

- The order shows the report's state and outcome once support has reviewed it.
- A refund on a cash order is added as credits, with no card choice offered.
- A refund on a card-paid order goes as credits at once or to the card, as the customer chose; a
  card refund shows "Refunded, arrives in 5 to 10 days" (FND-100, answering U209).
- Refunded credits are a grant that expires after 12 months (FND-66, FND-68).
- The customer of a card-paid order chooses credits or the card when reporting (FND-100, answering
  U178).
- Missing items are refunded automatically at their price; other problems are reviewed by Ubigo,
  which approves a full or partial amount (FND-100, answering U178).
- A refund for an item covers what was paid for it: the line's price after any promotions on it,
  per unit; Ubigo's review can approve at most the order's food total plus its delivery fee
  (FND-100, answering U201).
- Loading and error states are shown, and empty states where a list can be empty; when a call
  fails, as the fake's "fail the next call" switch makes it, the customer is told and can try again
  (FND-54).
- The screens work at the phone and tablet sizes, meet WCAG 2.2 AA, give every control an
  accessible name (REQ-PLAT-13), and take their words from the text catalogue.

## Dependencies

- [I03-E27-002 — Report a problem with a delivered order](I03-E27-002-report-a-problem-with-a-delivered-order.md)
- [I03-E20 — Credits and wallet](../I03-E20-credits-and-wallet/I03-E20-credits-and-wallet-backlog.md)
- [I03-E18 — Card payments](../I03-E18-card-payments/I03-E18-card-payments-backlog.md)
- [I02-E08-021 — Problem reports and refunds](../../I02-foundations/I02-E08-fakes-for-the-extended-features/I02-E08-021-problem-reports-and-refunds.md)

## Sources and evidence

- [Project foundation: FND-82](../../../design/decisions/project-foundation.md#fnd-82--reporting-a-problem-with-an-order-and-refunds)
- [Project foundation: FND-66](../../../design/decisions/project-foundation.md#fnd-66--how-credits-are-earned)
- [Project foundation: FND-68](../../../design/decisions/project-foundation.md#fnd-68--credits-expire-after-12-months)
- [Project foundation: FND-79](../../../design/decisions/project-foundation.md#fnd-79--orders-can-be-paid-by-card-or-cash)
- [Project foundation: FND-54](../../../design/decisions/project-foundation.md#fnd-54--the-finished-app-has-more-features-all-production-ready)
- [Project foundation: FND-100](../../../design/decisions/project-foundation.md#fnd-100--rules-the-extended-features-need)
- [Requirements: Platforms and layout](../../../design/requirements.md#platforms-and-layout)
- [Requirements: Problem reports and refunds](../../../design/requirements.md#problem-reports-and-refunds)

## Status history

- 2026-12-04 — Created as Proposed.
- 2026-12-04 — Question answered by FND-100 (U178); criteria updated.
- 2026-12-04 — Rule of FND-100 added (U201).
- 2026-12-04 — Card refund timing aligned with U209 (FND-100): "Refunded, arrives in 5 to 10
  days", not "a few days".
