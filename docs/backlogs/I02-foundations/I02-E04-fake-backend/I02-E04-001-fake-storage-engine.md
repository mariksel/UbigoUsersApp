# I02-E04-001 — Fake storage engine

| Field | Value |
| --- | --- |
| ID | `I02-E04-001` |
| Parent | [I02-E04 — Fake backend](I02-E04-fake-backend-backlog.md) |
| Status | Done |
| Priority | High |
| Evidence | Approved; Implemented |
| Created | 2026-12-03 |
| Last updated | 2026-12-04 |
| Completed | 2026-12-04 |

## Scope

The IndexedDB storage, as the persistence page designs it (FND-30). System's fake-backend
database, `ubigo-fake-backend`, with the registry that each module's fake adds its stores, schema
version and sample data to, the reset that restores the sample data, and the switch that makes the
next backend call fail. The device database, `ubigo-device`, for the session, the cart, the current
address and the other device data. Migrations for both.

## Acceptance criteria

- Stored data survives reloading the app.
- Raising the schema version runs its migration.
- Reset restores every registered fake's sample data and empties the device data.
- With the switch set, the next call to any fake fails with `network.unavailable`.
- Tests run against `fake-indexeddb`.

## Dependencies

- [I02-E02-001 — Layer folders and composition root](../I02-E02-architecture-skeleton/I02-E02-001-layer-folders-and-composition-root.md)

## Sources and evidence

- [Project foundation: FND-30](../../../design/decisions/project-foundation.md#fnd-30--fake-backend-state-is-kept-on-the-device)
- [Project foundation: O-1](../../../design/decisions/project-foundation.md#o-1--deliveriessimulator-stack-and-style)
- [Requirements: Demo and fake backend](../../../design/requirements.md#demo-and-fake-backend)
- [Device persistence](../../../design/data/persistence.md)

## Status history

- 2026-12-03 — Created as Proposed.
- 2026-12-03 — In Progress. The code is built: `IndexedDbFakeBackendData` in
  `src/infrastructure/system/fake-backend/`, with both databases, the store registry, migrations,
  reset and the fail-next-call switch, tested against `fake-indexeddb`. Not Done: the coordinator
  marks it Done once the full `npm run check` passes for the I02 stage gate.
- 2026-12-04 — Done; I02 stage gate passed (FND-53).
