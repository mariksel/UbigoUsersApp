# I03-E28-002 — Delivery instructions go with the order

| Field | Value |
| --- | --- |
| ID | `I03-E28-002` |
| Parent | [I03-E28 — Driver chat and delivery instructions](I03-E28-driver-chat-and-delivery-instructions-backlog.md) |
| Status | Proposed |
| Priority | High |
| Evidence | Approved; Planned |
| Created | 2026-12-04 |
| Last updated | 2026-12-04 |
| Completed | Not completed |

## Scope

The free-text instructions for the driver that a saved address holds (REQ-ADDR-6, kept with the
address in I03-E02-003) go with every order to that address, so the driver gets them (FND-89).

## Acceptance criteria

- An order placed to an address with instructions carries a copy of them, and the order details
  show them.
- Changing the address's instructions later does not change an order already placed.
- Loading and error states are shown, and empty states where a list can be empty; when a call
  fails, as the fake's "fail the next call" switch makes it, the customer is told and can try again
  (FND-54).
- The screens work at the phone and tablet sizes, meet WCAG 2.2 AA, give every control an
  accessible name (REQ-PLAT-13), and take their words from the text catalogue.

## Dependencies

- [I03-E28-001 — Design the driver chat and delivery instruction screens](I03-E28-001-design-the-driver-chat-and-delivery-instruction-screens.md)
- [I03-E02-003 — Save and manage addresses](../I03-E02-delivery-address/I03-E02-003-save-and-manage-addresses.md)
- [I02-E08-024 — Delivery instructions, leave at the door and the 18+ handover](../../I02-foundations/I02-E08-fakes-for-the-extended-features/I02-E08-024-delivery-instructions-leave-at-the-door-and-the-18-handover.md)

## Sources and evidence

- [Project foundation: FND-89](../../../design/decisions/project-foundation.md#fnd-89--delivery-instructions-and-leave-at-the-door)
- [Project foundation: FND-54](../../../design/decisions/project-foundation.md#fnd-54--the-finished-app-has-more-features-all-production-ready)
- [Requirements: Platforms and layout](../../../design/requirements.md#platforms-and-layout)
- [Requirements: Delivery preferences and driver chat](../../../design/requirements.md#delivery-preferences-and-driver-chat)

## Status history

- 2026-12-04 — Created as Proposed.
