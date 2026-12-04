# I03-E28-004 — Chat with the driver

| Field | Value |
| --- | --- |
| ID | `I03-E28-004` |
| Parent | [I03-E28 — Driver chat and delivery instructions](I03-E28-driver-chat-and-delivery-instructions-backlog.md) |
| Status | Proposed |
| Priority | High |
| Evidence | Approved; Planned |
| Created | 2026-12-04 |
| Last updated | 2026-12-04 |
| Completed | Not completed |

## Scope

While an order is on its way, the customer and the driver chat by text in the app; there are no
phone calls with the driver, masked or otherwise (FND-90). The fake plays the driver. The chat
opens when a driver is assigned, the customer can write until 1 hour after delivery, and after that
it stays readable in the order (FND-100).

## Acceptance criteria

- The tracking screen offers the chat from when a driver is assigned (FND-100, answering U177), and
  the fake driver replies.
- There is no call button or phone number for the driver anywhere in the app.
- A new driver message shows as an in-app banner when the chat is not open, and in the
  notifications list (FND-100, answering U177).
- The customer can write until 1 hour after delivery; after that the chat stays readable in the
  order (FND-100, answering U177).
- Loading and error states are shown, and empty states where a list can be empty; when a call
  fails, as the fake's "fail the next call" switch makes it, the customer is told and can try again
  (FND-54).
- The screens work at the phone and tablet sizes, meet WCAG 2.2 AA, give every control an
  accessible name (REQ-PLAT-13), and take their words from the text catalogue.

## Dependencies

- [I03-E28-001 — Design the driver chat and delivery instruction screens](I03-E28-001-design-the-driver-chat-and-delivery-instruction-screens.md)
- [I03-E07-002 — Order status from waiting to delivered](../I03-E07-order-tracking/I03-E07-002-order-status-from-waiting-to-delivered.md)
- [I03-E11-002 — Order and chat banners](../I03-E11-notifications/I03-E11-002-order-and-chat-banners.md)
- [I02-E08-023 — Driver chat](../../I02-foundations/I02-E08-fakes-for-the-extended-features/I02-E08-023-driver-chat.md)

## Sources and evidence

- [Project foundation: FND-90](../../../design/decisions/project-foundation.md#fnd-90--chatting-with-the-driver)
- [Project foundation: FND-17](../../../design/decisions/project-foundation.md#fnd-17--contact-and-support)
- [Project foundation: FND-54](../../../design/decisions/project-foundation.md#fnd-54--the-finished-app-has-more-features-all-production-ready)
- [Project foundation: FND-100](../../../design/decisions/project-foundation.md#fnd-100--rules-the-extended-features-need)
- [Requirements: Platforms and layout](../../../design/requirements.md#platforms-and-layout)
- [Requirements: Delivery preferences and driver chat](../../../design/requirements.md#delivery-preferences-and-driver-chat)

## Status history

- 2026-12-04 — Created as Proposed.
- 2026-12-04 — Questions answered by FND-100 (U177); criteria updated.
