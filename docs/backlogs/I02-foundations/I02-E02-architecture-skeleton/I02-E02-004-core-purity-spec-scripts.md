# I02-E02-004 — Core purity spec scripts

| Field | Value |
| --- | --- |
| ID | `I02-E02-004` |
| Parent | [I02-E02 — Architecture skeleton](I02-E02-architecture-skeleton-backlog.md) |
| Status | Done |
| Priority | High |
| Evidence | Approved; Implemented |
| Created | 2026-12-03 |
| Last updated | 2026-12-04 |
| Completed | 2026-12-04 |

## Scope

Spec scripts that keep the pure core pure: they fail when domain or application-core code reads
the system time, uses randomness, or touches browser or framework APIs, so time and IDs come
through ports (O-1).

## Acceptance criteria

- A core file that reads the system time or uses randomness fails the spec.
- A core file that uses a browser or Angular API fails the spec.
- The spec passes on the skeleton and runs in `npm run check`.

## Dependencies

- [I02-E02-002 — System module basics](I02-E02-002-system-module-basics.md)
- [I02-E01-010 — npm run check](../I02-E01-repository-and-tooling/I02-E01-010-npm-run-check.md)

## Sources and evidence

- [Project foundation: FND-2](../../../design/decisions/project-foundation.md#fnd-2--stack-and-architecture-style)
- [Project foundation: O-1](../../../design/decisions/project-foundation.md#o-1--deliveriessimulator-stack-and-style)
- [Layers](../../../design/architecture/layers.md)

## Status history

- 2026-12-03 — Created as Proposed.
- 2026-12-03 — In Progress. Work started today, before I02-E02-002 was Done.
- 2026-12-04 — Done; I02 stage gate passed (FND-53).
