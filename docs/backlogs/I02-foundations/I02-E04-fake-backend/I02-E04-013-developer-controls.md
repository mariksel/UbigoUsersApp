# I02-E04-013 — Developer controls

| Field | Value |
| --- | --- |
| ID | `I02-E04-013` |
| Parent | [I02-E04 — Fake backend](I02-E04-fake-backend-backlog.md) |
| Status | Done |
| Priority | High |
| Evidence | Approved; Implemented |
| Created | 2026-12-03 |
| Last updated | 2026-12-04 |
| Completed | 2026-12-04 |

## Scope

The demo module's developer controls, as its page lists them: reset demo data, advance an order
to its next status, make the restaurant decline, change the clock speed (FND-30, P-4), and the
other proposed controls (cancel as support, move the driver on, send the support reply now, show
the last SMS code, end the session, fail the next call). Reset and "fail the next call" go through
System's fake-backend registry, since Demo does not use every module.

## Acceptance criteria

- Reset demo data restores the sample data.
- Advance acts on the chosen order; decline arms the next order placed (FND-46).
- Reset and "fail the next call" reach every fake through System, with no import the module map
  does not show.
- The controls are reached as the requirements page says.

## Dependencies

- [I02-E04-001 — Fake storage engine](I02-E04-001-fake-storage-engine.md)
- [I02-E04-004 — Account fake with the SMS code on screen](I02-E04-004-account-fake.md)
- [I02-E04-008 — Orders fake with accept, decline, cancel and progress](I02-E04-008-orders-fake.md)
- [I02-E04-009 — Tracking fake with driver movement](I02-E04-009-tracking-fake-with-driver-movement.md)
- [I02-E04-011 — Support chat fake with auto-replies](I02-E04-011-support-chat-fake-with-auto-replies.md)

## Sources and evidence

- [Project foundation: FND-30](../../../design/decisions/project-foundation.md#fnd-30--fake-backend-state-is-kept-on-the-device)
- [Project foundation: P-4](../../../design/decisions/project-foundation.md#p-4--epics-of-the-first-two-initiatives)
- [Project foundation: FND-46](../../../design/decisions/project-foundation.md#fnd-46--the-demo-decline-control-arms-the-next-order)
- [Requirements: Demo and fake backend](../../../design/requirements.md#demo-and-fake-backend)
- [Module: demo](../../../design/modules/demo.md)

## Status history

- 2026-12-03 — Created as Proposed.
- 2026-12-03 — Decline criterion corrected to "the next order placed" (FND-46).
- 2026-12-03 — In Progress. The code is built: `FakeDemoControls` and the demo hooks in
  `src/infrastructure/demo/`, `DemoService`, and the page at `/demo`. The link from Profile comes
  with the profile screen in I03. Not Done: the coordinator marks it Done once the full
  `npm run check` passes for the I02 stage gate.
- 2026-12-04 — Done; I02 stage gate passed (FND-53).
