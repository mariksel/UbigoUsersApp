# I02-E01-006 — Vitest projects and coverage

| Field | Value |
| --- | --- |
| ID | `I02-E01-006` |
| Parent | [I02-E01 — Repository and tooling](I02-E01-repository-and-tooling-backlog.md) |
| Status | Done |
| Priority | High |
| Evidence | Approved; Implemented |
| Created | 2026-12-03 |
| Last updated | 2026-12-03 |
| Completed | 2026-12-03 |

## Scope

Vitest with a core project and a UI project, and coverage thresholds of 95/90/90 as in
DeliveriesSimulator (O-1).

## Acceptance criteria

- `npm run test` runs both projects.
- Coverage below the thresholds fails the run.

## Dependencies

- [I02-E01-002 — TypeScript configs](I02-E01-002-typescript-configs.md)

## Sources and evidence

- [Project foundation: FND-2](../../../design/decisions/project-foundation.md#fnd-2--stack-and-architecture-style)
- [Project foundation: O-1](../../../design/decisions/project-foundation.md#o-1--deliveriessimulator-stack-and-style)
- [Code style](../../../design/governance/code-style.md)

## Status history

- 2026-12-03 — Created as Proposed.
- 2026-12-03 — In Progress. Work started on the TypeScript configs of I02-E01-002, which is not
  Done only for its missing `typecheck` script.
- 2026-12-03 — Done. `npm run test` runs the core and UI projects, and a tools project for the
  scripts. Coverage below 95% of lines, 90% of branches or 90% of functions fails the run: a run on
  unfinished I02-E02 code, at 65% of lines, failed on the thresholds.
