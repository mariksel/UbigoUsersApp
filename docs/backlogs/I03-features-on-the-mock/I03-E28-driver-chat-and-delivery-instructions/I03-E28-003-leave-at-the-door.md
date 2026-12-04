# I03-E28-003 — Leave at the door

| Field | Value |
| --- | --- |
| ID | `I03-E28-003` |
| Parent | [I03-E28 — Driver chat and delivery instructions](I03-E28-driver-chat-and-delivery-instructions-backlog.md) |
| Status | Proposed |
| Priority | High |
| Evidence | Approved; Planned |
| Created | 2026-12-04 |
| Last updated | 2026-12-04 |
| Completed | Not completed |

## Scope

The customer can choose "leave at the door", except when cash is to be collected or the order holds
18+ items (FND-89, FND-87).

## Acceptance criteria

- Leave at the door is chosen per order at checkout, defaulting to the address's last choice
  (FND-100, answering U176).
- It cannot be chosen when the driver is to collect cash, or when the order holds 18+ items, and
  the app says why.
- When credits cover the whole total, so no cash is collected (FND-67), it can be chosen.
- Loading and error states are shown, and empty states where a list can be empty; when a call
  fails, as the fake's "fail the next call" switch makes it, the customer is told and can try again
  (FND-54).
- The screens work at the phone and tablet sizes, meet WCAG 2.2 AA, give every control an
  accessible name (REQ-PLAT-13), and take their words from the text catalogue.

## Dependencies

- [I03-E28-002 — Delivery instructions go with the order](I03-E28-002-delivery-instructions-go-with-the-order.md)
- [I03-E06-003 — Place the order](../I03-E06-checkout/I03-E06-003-place-the-order.md)
- [I03-E24-004 — Age-restricted products](../I03-E24-shops-marketplace/I03-E24-004-age-restricted-products.md)
- [I02-E08-024 — Delivery instructions, leave at the door and the 18+ handover](../../I02-foundations/I02-E08-fakes-for-the-extended-features/I02-E08-024-delivery-instructions-leave-at-the-door-and-the-18-handover.md)

## Sources and evidence

- [Project foundation: FND-89](../../../design/decisions/project-foundation.md#fnd-89--delivery-instructions-and-leave-at-the-door)
- [Project foundation: FND-87](../../../design/decisions/project-foundation.md#fnd-87--age-restricted-products)
- [Project foundation: FND-67](../../../design/decisions/project-foundation.md#fnd-67--spending-credits-at-checkout)
- [Project foundation: FND-54](../../../design/decisions/project-foundation.md#fnd-54--the-finished-app-has-more-features-all-production-ready)
- [Project foundation: FND-100](../../../design/decisions/project-foundation.md#fnd-100--rules-the-extended-features-need)
- [Requirements: Platforms and layout](../../../design/requirements.md#platforms-and-layout)
- [Requirements: Delivery preferences and driver chat](../../../design/requirements.md#delivery-preferences-and-driver-chat)

## Status history

- 2026-12-04 — Created as Proposed.
- 2026-12-04 — Where leave at the door is chosen, left to I03-E28-001, is now answered by FND-100
  (U176); criteria updated.
