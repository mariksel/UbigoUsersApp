# I03-E28-005 — The driver confirms delivery

| Field | Value |
| --- | --- |
| ID | `I03-E28-005` |
| Parent | [I03-E28 — Driver chat and delivery instructions](I03-E28-driver-chat-and-delivery-instructions-backlog.md) |
| Status | Proposed |
| Priority | High |
| Evidence | Approved; Planned |
| Created | 2026-12-04 |
| Last updated | 2026-12-04 |
| Completed | Not completed |

## Scope

A delivery is confirmed by the driver marking it delivered, simulated by the fake; there is no PIN
and no delivery photo, also for "leave at the door" (FND-91).

## Acceptance criteria

- The order becomes Delivered when the fake driver marks it delivered.
- No screen shows a delivery PIN or asks for or shows a delivery photo, also for a left-at-the-door
  order.
- The screens work at the phone and tablet sizes, meet WCAG 2.2 AA, give every control an
  accessible name (REQ-PLAT-13), and take their words from the text catalogue.

## Dependencies

- [I03-E28-003 — Leave at the door](I03-E28-003-leave-at-the-door.md)
- [I03-E07-002 — Order status from waiting to delivered](../I03-E07-order-tracking/I03-E07-002-order-status-from-waiting-to-delivered.md)
- [I02-E08-024 — Delivery instructions, leave at the door and the 18+ handover](../../I02-foundations/I02-E08-fakes-for-the-extended-features/I02-E08-024-delivery-instructions-leave-at-the-door-and-the-18-handover.md)

## Sources and evidence

- [Project foundation: FND-91](../../../design/decisions/project-foundation.md#fnd-91--the-driver-marks-a-delivery-delivered)
- [Project foundation: FND-54](../../../design/decisions/project-foundation.md#fnd-54--the-finished-app-has-more-features-all-production-ready)
- [Requirements: Platforms and layout](../../../design/requirements.md#platforms-and-layout)
- [Requirements: Delivery preferences and driver chat](../../../design/requirements.md#delivery-preferences-and-driver-chat)

## Status history

- 2026-12-04 — Created as Proposed.
