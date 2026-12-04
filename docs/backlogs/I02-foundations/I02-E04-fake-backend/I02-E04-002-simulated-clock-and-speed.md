# I02-E04-002 — Simulated clock and speed

| Field | Value |
| --- | --- |
| ID | `I02-E04-002` |
| Parent | [I02-E04 — Fake backend](I02-E04-fake-backend-backlog.md) |
| Status | Done |
| Priority | High |
| Evidence | Approved; Implemented |
| Created | 2026-12-03 |
| Last updated | 2026-12-04 |
| Completed | 2026-12-04 |

## Scope

A simulated clock that drives every fake's progress, with a speed setting, in Europe/Tirane time
(FND-11, FND-22).

## Acceptance criteria

- The fakes schedule their progress on the simulated clock.
- Changing the speed changes how fast an order progresses.
- Tests advance the clock without waiting.

## Dependencies

- [I02-E02-002 — System module basics](../I02-E02-architecture-skeleton/I02-E02-002-system-module-basics.md)

## Sources and evidence

- [Project foundation: FND-11](../../../design/decisions/project-foundation.md#fnd-11--launch-market)
- [Project foundation: FND-22](../../../design/decisions/project-foundation.md#fnd-22--backend-contract-timing-and-the-mock-in-foundations)
- [Requirements: Demo and fake backend](../../../design/requirements.md#demo-and-fake-backend)
- [Fake backend](../../../design/integrations/fake-backend.md)

## Status history

- 2026-12-03 — Created as Proposed.
- 2026-12-03 — In Progress. The code is built: `SimulatedClock` and `SimulatedScheduler` in
  `src/infrastructure/system/time/`, with the manual clock and scheduler for tests. Not Done: the
  coordinator marks it Done once the full `npm run check` passes for the I02 stage gate.
- 2026-12-04 — Done; I02 stage gate passed (FND-53).
