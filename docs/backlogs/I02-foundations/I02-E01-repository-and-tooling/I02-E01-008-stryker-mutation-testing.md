# I02-E01-008 — Stryker mutation testing

| Field | Value |
| --- | --- |
| ID | `I02-E01-008` |
| Parent | [I02-E01 — Repository and tooling](I02-E01-repository-and-tooling-backlog.md) |
| Status | Done |
| Priority | Normal |
| Evidence | Approved; Implemented |
| Created | 2026-12-03 |
| Last updated | 2026-12-04 |
| Completed | 2026-12-04 |

## Scope

Stryker mutation testing of the pure core, run on demand and not part of `npm run check`, as in
DeliveriesSimulator (O-1).

## Acceptance criteria

- One npm script runs Stryker on the domain and application-core layers.
- The report shows surviving mutants by file.

## Dependencies

- [I02-E01-006 — Vitest projects and coverage](I02-E01-006-vitest-projects-and-coverage.md)

## Sources and evidence

- [Project foundation: FND-2](../../../design/decisions/project-foundation.md#fnd-2--stack-and-architecture-style)
- [Project foundation: O-1](../../../design/decisions/project-foundation.md#o-1--deliveriessimulator-stack-and-style)

## Status history

- 2026-12-03 — Created as Proposed.
- 2026-12-03 — Ready. Its dependency, I02-E01-006, is Done.
- 2026-12-03 — In Progress. Work started: `npm run test:mutation` runs Stryker on the domain,
  application-core and application layers. Not Done: no core code was finished to mutate, so no
  report shows surviving mutants by file yet. The core code comes with I02-E02.
- 2026-12-03 — Stryker ran on core code, `src/domain/system/ids/branded-id.ts`: mutation score
  100%, 16 mutants killed and none survived, with the report by file. Still In Progress: the
  coordinator marks it Done.
- 2026-12-04 — Done; I02 stage gate passed (FND-53).
