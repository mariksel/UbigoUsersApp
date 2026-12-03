# I03-E05-002 — Add items to a one-restaurant cart

| Field | Value |
| --- | --- |
| ID | `I03-E05-002` |
| Parent | [I03-E05 — Cart](I03-E05-cart-backlog.md) |
| Status | Proposed |
| Priority | High |
| Evidence | Approved; Planned |
| Created | 2026-12-03 |
| Last updated | 2026-12-03 |
| Completed | Not completed |

## Scope

Add items to a cart that holds one restaurant's items, kept on the device without sign-in; adding
from another restaurant asks to start a new cart.

## Acceptance criteria

- Added items appear in the cart with their options and add-ons.
- Adding from another restaurant asks before emptying the cart.
- The cart survives a restart, also without sign-in.
- A cart button shows the item count and subtotal while the cart has items.

## Dependencies

- [I03-E05-001 — Design the cart screens](I03-E05-001-design-the-cart-screens.md)
- [I03-E04-003 — Item details with options and add-ons](../I03-E04-restaurant-and-menu/I03-E04-003-item-details-with-options-and-add-ons.md)
- [I02-E04-001 — Fake storage engine](../../I02-foundations/I02-E04-fake-backend/I02-E04-001-fake-storage-engine.md)

## Sources and evidence

- [Project foundation: FND-7](../../../design/decisions/project-foundation.md#fnd-7--first-release-scope)
- [Project foundation: FND-14](../../../design/decisions/project-foundation.md#fnd-14--when-sign-in-is-required)
- [Requirements: Cart](../../../design/requirements.md#cart)

## Status history

- 2026-12-03 — Created as Proposed.
