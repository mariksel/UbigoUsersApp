# I02-E02-002 — System module basics

| Field | Value |
| --- | --- |
| ID | `I02-E02-002` |
| Parent | [I02-E02 — Architecture skeleton](I02-E02-architecture-skeleton-backlog.md) |
| Status | Done |
| Priority | High |
| Evidence | Approved; Implemented |
| Created | 2026-12-03 |
| Last updated | 2026-12-04 |
| Completed | 2026-12-04 |

## Scope

The system module's basics in the pure core: branded IDs, money in ALL, the `Clock` and
`Scheduler` ports with Europe/Tirane time, the `RandomSource` port, validation, typed results for
expected failures (FND-11, P-4), and a position (`GeoPoint`) with the straight-line distance
between two, which Addresses, Restaurants and Maps share, as the module map proposes.

## Acceptance criteria

- IDs of different kinds cannot be mixed, and money cannot be mixed with plain numbers, without a
  conversion.
- Money is in ALL and shown as the requirements page says.
- The clock is a port; the core never reads the system time itself.
- Validation returns typed results instead of throwing for expected failures.
- `GeoPoint` and the straight-line distance live in System, and no module needs another to use
  them.

## Dependencies

- [I02-E02-001 — Layer folders and composition root](I02-E02-001-layer-folders-and-composition-root.md)

## Sources and evidence

- [Project foundation: FND-11](../../../design/decisions/project-foundation.md#fnd-11--launch-market)
- [Project foundation: P-4](../../../design/decisions/project-foundation.md#p-4--epics-of-the-first-two-initiatives)
- [Requirements: Platforms and layout](../../../design/requirements.md#platforms-and-layout)
- [Module: system](../../../design/modules/system.md)

## Status history

- 2026-12-03 — Created as Proposed.
- 2026-12-03 — In Progress. Work started today, before I02-E02-001 was Done.
- 2026-12-04 — Done; I02 stage gate passed (FND-53).
