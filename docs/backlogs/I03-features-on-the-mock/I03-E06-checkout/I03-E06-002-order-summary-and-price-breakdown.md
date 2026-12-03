# I03-E06-002 — Order summary and price breakdown

| Field | Value |
| --- | --- |
| ID | `I03-E06-002` |
| Parent | [I03-E06 — Checkout](I03-E06-checkout-backlog.md) |
| Status | Proposed |
| Priority | High |
| Evidence | Approved; Planned |
| Created | 2026-12-03 |
| Last updated | 2026-12-03 |
| Completed | Not completed |

## Scope

Checkout shows the delivery address (changeable), the items, the subtotal, delivery fee and total
in ALL, the estimated delivery time, and cash on delivery as the only payment method, with the
optional amount the customer will pay with (FND-8).

## Acceptance criteria

- The breakdown shows subtotal, delivery fee and total in ALL.
- Cash on delivery is shown with no choice to make, with the amount to pay.
- The address can be changed to another saved address or a new one.

## Dependencies

- [I03-E06-001 — Design the checkout screens](I03-E06-001-design-the-checkout-screens.md)
- [I03-E05-003 — Change quantities and add a note](../I03-E05-cart/I03-E05-003-change-quantities-and-add-a-note.md)
- [I03-E02-004 — Choose the current delivery address](../I03-E02-delivery-address/I03-E02-004-choose-the-current-delivery-address.md)

## Sources and evidence

- [Project foundation: FND-8](../../../design/decisions/project-foundation.md#fnd-8--payment)
- [Project foundation: FND-11](../../../design/decisions/project-foundation.md#fnd-11--launch-market)
- [Requirements: Checkout](../../../design/requirements.md#checkout)

## Status history

- 2026-12-03 — Created as Proposed.
