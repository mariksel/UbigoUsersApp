# I02-E04-011 — Support chat fake with auto-replies

| Field | Value |
| --- | --- |
| ID | `I02-E04-011` |
| Parent | [I02-E04 — Fake backend](I02-E04-fake-backend-backlog.md) |
| Status | Done |
| Priority | High |
| Evidence | Approved; Implemented |
| Created | 2026-12-03 |
| Last updated | 2026-12-04 |
| Completed | 2026-12-04 |

## Scope

The support port and its fake: send messages, link a conversation to an order, and receive
automatic replies after a delay on the simulated clock (FND-17, FND-22).

## Acceptance criteria

- The fake agent replies on its own after a delay.
- The conversation survives a restart (FND-30).

## Dependencies

- [I02-E04-004 — Account fake with the SMS code on screen](I02-E04-004-account-fake.md)
- [I02-E04-008 — Orders fake with accept, decline, cancel and progress](I02-E04-008-orders-fake.md)

## Sources and evidence

- [Project foundation: FND-17](../../../design/decisions/project-foundation.md#fnd-17--contact-and-support)
- [Project foundation: FND-22](../../../design/decisions/project-foundation.md#fnd-22--backend-contract-timing-and-the-mock-in-foundations)
- [Project foundation: FND-30](../../../design/decisions/project-foundation.md#fnd-30--fake-backend-state-is-kept-on-the-device)
- [Requirements: Support chat](../../../design/requirements.md#support-chat)
- [Module: support](../../../design/modules/support.md)

## Status history

- 2026-12-03 — Created as Proposed.
- 2026-12-03 — In Progress. The code is built: `FakeSupportChatApi` and the auto-reply rules in
  `src/infrastructure/support/`. Not Done: the coordinator marks it Done once the full
  `npm run check` passes for the I02 stage gate.
- 2026-12-04 — Done; I02 stage gate passed (FND-53).
