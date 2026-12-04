# I02-E06-002 — Cart and checkout screens

| Field | Value |
| --- | --- |
| ID | `I02-E06-002` |
| Parent | [I02-E06 — Read-only key screens](I02-E06-read-only-key-screens-backlog.md) |
| Status | Done |
| Priority | High |
| Evidence | Approved; Implemented |
| Created | 2026-12-03 |
| Last updated | 2026-12-04 |
| Completed | 2026-12-04 |

## Scope

The cart and checkout screens, read-only, showing the cart kept on the device and the quote from
the orders fake.

## Acceptance criteria

- The cart shows its lines, options, quantities, subtotal, fee and total (FND-39), with the
  steppers shown but inactive.
- Checkout shows the address, cash on delivery with the optional "pay with" amount, the quote and
  the place-order button, shown but inactive.
- An empty cart shows its empty state.
- Phone and tablet layouts match the approved mockups.

## Dependencies

- [I02-E03-004 — Core components](../I02-E03-app-shell-and-design-system/I02-E03-004-core-components.md)

## Sources and evidence

- [Project foundation: FND-50](../../../design/decisions/project-foundation.md#fnd-50--read-only-key-screens-in-the-foundations)
- [Mockups](../../../design/ui/mockups/README.md)
- [Module: cart](../../../design/modules/cart.md)
- [Module: orders](../../../design/modules/orders.md)

## Status history

- 2026-12-03 — Created as Proposed.
- 2026-12-03 — In Progress. The code is built: the cart page in `src/ui/cart/` and checkout in
  `src/ui/orders/`. Not Done: the coordinator marks it Done after the full check for the I02 stage
  gate.
- 2026-12-04 — Done; I02 stage gate passed (FND-53).
