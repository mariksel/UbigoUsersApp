# I03-E10-004 — End-to-end test for support chat

| Field | Value |
| --- | --- |
| ID | `I03-E10-004` |
| Parent | [I03-E10 — Support chat](I03-E10-support-chat-backlog.md) |
| Status | Proposed |
| Priority | High |
| Evidence | Approved; Planned |
| Created | 2026-12-03 |
| Last updated | 2026-12-03 |
| Completed | Not completed |

## Scope

A Playwright test that walks through the support chat requirements against the fakes, starting
from reset demo data, in Chromium at the phone, tablet and desktop sizes (FND-32).

## Acceptance criteria

- Each requirement in the support chat section is covered by a step of the test.
- The test passes at the phone, tablet and desktop sizes and runs in `npm run check`.

## Dependencies

- [I03-E10-002 — Chat with support](I03-E10-002-chat-with-support.md)
- [I03-E10-003 — Chat about an order](I03-E10-003-chat-about-an-order.md)

## Sources and evidence

- [Project foundation: FND-32](../../../design/decisions/project-foundation.md#fnd-32--supported-browsers-and-devices-for-now)
- [Requirements: Support chat](../../../design/requirements.md#support-chat)

## Status history

- 2026-12-03 — Created as Proposed.
