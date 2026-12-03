# I03-E08-004 — Rate an order

| Field | Value |
| --- | --- |
| ID | `I03-E08-004` |
| Parent | [I03-E08 — After delivery](I03-E08-after-delivery-backlog.md) |
| Status | Proposed |
| Priority | High |
| Evidence | Approved; Planned |
| Created | 2026-12-03 |
| Last updated | 2026-12-03 |
| Completed | Not completed |

## Scope

Rate a delivered order once, food and delivery, with an optional comment, or skip. The food
score counts toward the restaurant's public rating (FND-37).

## Acceptance criteria

- The rating is asked once after delivery and can be skipped.
- A sent rating cannot be changed; declined and cancelled orders cannot be rated.
- After a rating is sent, the restaurant's average and number of ratings include its food score
  (REQ-AFT-8); the comment is not shown to other customers.

## Dependencies

- [I03-E08-002 — Order history and receipt](I03-E08-002-order-history-and-receipt.md)
- [I02-E04-010 — Ratings fake](../../I02-foundations/I02-E04-fake-backend/I02-E04-010-ratings-fake.md)

## Sources and evidence

- [Project foundation: FND-7](../../../design/decisions/project-foundation.md#fnd-7--first-release-scope)
- [Project foundation: FND-37](../../../design/decisions/project-foundation.md#fnd-37--public-restaurant-ratings)
- [Requirements: After delivery](../../../design/requirements.md#after-delivery)

## Status history

- 2026-12-03 — Created as Proposed.
