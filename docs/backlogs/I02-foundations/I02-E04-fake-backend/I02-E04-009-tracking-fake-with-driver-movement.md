# I02-E04-009 — Tracking fake with driver movement

| Field | Value |
| --- | --- |
| ID | `I02-E04-009` |
| Parent | [I02-E04 — Fake backend](I02-E04-fake-backend-backlog.md) |
| Status | Done |
| Priority | High |
| Evidence | Approved; Implemented |
| Created | 2026-12-03 |
| Last updated | 2026-12-04 |
| Completed | 2026-12-04 |

## Scope

The tracking port and its fake: once assigned, the driver rides on the synthetic map to the
restaurant and then to the address on the simulated clock, with an estimated arrival time, all
worked out from the order's timeline.

## Acceptance criteria

- The driver's position updates while the order is on the way.
- The estimated arrival time updates as the driver moves.

## Dependencies

- [I02-E04-008 — Orders fake with accept, decline, cancel and progress](I02-E04-008-orders-fake.md)
- [I02-E04-005 — Synthetic map](I02-E04-005-synthetic-map.md)

## Sources and evidence

- [Project foundation: FND-7](../../../design/decisions/project-foundation.md#fnd-7--first-release-scope)
- [Project foundation: FND-25](../../../design/decisions/project-foundation.md#fnd-25--maps)
- [Requirements: Order tracking](../../../design/requirements.md#order-tracking)
- [Module: tracking](../../../design/modules/tracking.md)

## Status history

- 2026-12-03 — Created as Proposed.
- 2026-12-03 — In Progress. The code is built: `FakeTrackingApi` in `src/infrastructure/tracking/`.
  The fake's arrival is the order's planned delivered time, which changes only when Demo advances
  the order or moves the driver on; whether that meets "the estimated arrival time updates as the
  driver moves" is put to the user at the I02 stage gate (tracking page). Not Done: the coordinator
  marks it Done once the full `npm run check` passes for the I02 stage gate.
- 2026-12-04 — Done; I02 stage gate passed (FND-53).
  The arrival time is approved as built: it is the order's planned delivered time, changed only
  when Demo advances the order or moves the driver on.
