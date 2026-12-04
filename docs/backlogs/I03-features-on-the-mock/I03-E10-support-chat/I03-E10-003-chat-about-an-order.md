# I03-E10-003 — Chat about an order

| Field | Value |
| --- | --- |
| ID | `I03-E10-003` |
| Parent | [I03-E10 — Support chat](I03-E10-support-chat-backlog.md) |
| Status | Proposed |
| Priority | High |
| Evidence | Approved; Planned |
| Created | 2026-12-03 |
| Last updated | 2026-12-04 |
| Completed | Not completed |

## Scope

Open the chat from Help in the profile or from an order; opened from an order, the conversation is
linked to it.

An order here is a whole delivery, also one from several restaurants, which counts as one order
(FND-64).

## Acceptance criteria

- Opening from an order links the conversation to that order.
- Opening from Help starts or continues the general conversation.
- Opened from a delivery from several restaurants, the conversation is linked to that one order
  (FND-64).
- Loading and error states are shown, and empty states where a list can be empty; when a call
  fails, as the fake's "fail the next call" switch makes it, the customer is told and can try again
  (FND-54).
- The screens work at the phone and tablet sizes, meet WCAG 2.2 AA, give every control an
  accessible name (REQ-PLAT-13), and take their words from the text catalogue.

## Dependencies

- [I03-E10-002 — Chat with support](I03-E10-002-chat-with-support.md)
- [I03-E07-003 — Cancel while waiting and get help](../I03-E07-order-tracking/I03-E07-003-cancel-while-waiting-and-get-help.md)

## Sources and evidence

- [Project foundation: FND-17](../../../design/decisions/project-foundation.md#fnd-17--contact-and-support)
- [Project foundation: FND-54](../../../design/decisions/project-foundation.md#fnd-54--the-finished-app-has-more-features-all-production-ready)
- [Project foundation: FND-64](../../../design/decisions/project-foundation.md#fnd-64--up-to-five-orders-in-progress-at-once)
- [Requirements: Support chat](../../../design/requirements.md#support-chat)
- [Requirements: Order tracking](../../../design/requirements.md#order-tracking)
- [Requirements: Platforms and layout](../../../design/requirements.md#platforms-and-layout)

## Status history

- 2026-12-03 — Created as Proposed.
- 2026-12-04 — Scope updated for FND-54 and FND-64 (FND-98).
