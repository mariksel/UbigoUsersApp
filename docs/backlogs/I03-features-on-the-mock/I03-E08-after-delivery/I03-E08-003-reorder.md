# I03-E08-003 — Reorder

| Field | Value |
| --- | --- |
| ID | `I03-E08-003` |
| Parent | [I03-E08 — After delivery](I03-E08-after-delivery-backlog.md) |
| Status | Proposed |
| Priority | High |
| Evidence | Approved; Planned |
| Created | 2026-12-03 |
| Last updated | 2026-12-03 |
| Completed | Not completed |

## Scope

Put a past order's items into the cart, leaving out items no longer available, and asking before
replacing a cart that has items.

## Acceptance criteria

- Available items go into the cart with their options and add-ons.
- Unavailable items are left out with a message.
- A cart with items is replaced only after the customer confirms.

## Dependencies

- [I03-E08-002 — Order history and receipt](I03-E08-002-order-history-and-receipt.md)
- [I03-E05-002 — Add items to a one-restaurant cart](../I03-E05-cart/I03-E05-002-add-items-to-a-one-restaurant-cart.md)

## Sources and evidence

- [Project foundation: FND-7](../../../design/decisions/project-foundation.md#fnd-7--first-release-scope)
- [Requirements: After delivery](../../../design/requirements.md#after-delivery)
- [Requirements: Cart](../../../design/requirements.md#cart)

## Status history

- 2026-12-03 — Created as Proposed.
