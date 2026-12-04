# I03-E28-006 — End-to-end test for driver chat and delivery instructions

| Field | Value |
| --- | --- |
| ID | `I03-E28-006` |
| Parent | [I03-E28 — Driver chat and delivery instructions](I03-E28-driver-chat-and-delivery-instructions-backlog.md) |
| Status | Proposed |
| Priority | High |
| Evidence | Approved; Planned |
| Created | 2026-12-04 |
| Last updated | 2026-12-04 |
| Completed | Not completed |

## Scope

A Playwright test that walks through the driver chat and delivery instruction use cases against the
fakes, starting from reset demo data, in Chromium at the phone, tablet and desktop sizes (FND-32),
with Playwright 1.56.1 and no network (FND-94).

## Acceptance criteria

- Each acceptance criterion of this epic's use-case items is covered by a step of the test,
  including its error and empty states (FND-54).
- Leave at the door is refused for a cash order and allowed when credits cover the total.
- The test finds controls by their accessible role and name (REQ-PLAT-13).
- The test passes at the phone, tablet and desktop sizes, offline, and runs in `npm run check`
  (FND-94).

## Dependencies

- [I03-E28-002 — Delivery instructions go with the order](I03-E28-002-delivery-instructions-go-with-the-order.md)
- [I03-E28-003 — Leave at the door](I03-E28-003-leave-at-the-door.md)
- [I03-E28-004 — Chat with the driver](I03-E28-004-chat-with-the-driver.md)
- [I03-E28-005 — The driver confirms delivery](I03-E28-005-the-driver-confirms-delivery.md)

## Sources and evidence

- [Project foundation: FND-32](../../../design/decisions/project-foundation.md#fnd-32--supported-browsers-and-devices-for-now)
- [Project foundation: FND-94](../../../design/decisions/project-foundation.md#fnd-94--the-software-must-be-developable-in-the-devbox-environment)
- [Project foundation: FND-54](../../../design/decisions/project-foundation.md#fnd-54--the-finished-app-has-more-features-all-production-ready)
- [Project foundation: FND-89](../../../design/decisions/project-foundation.md#fnd-89--delivery-instructions-and-leave-at-the-door)
- [Project foundation: FND-90](../../../design/decisions/project-foundation.md#fnd-90--chatting-with-the-driver)
- [Project foundation: FND-91](../../../design/decisions/project-foundation.md#fnd-91--the-driver-marks-a-delivery-delivered)
- [Requirements: Delivery preferences and driver chat](../../../design/requirements.md#delivery-preferences-and-driver-chat)

## Status history

- 2026-12-04 — Created as Proposed.
