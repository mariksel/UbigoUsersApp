# I01-E02-003 — Architecture and layers

| Field | Value |
| --- | --- |
| ID | `I01-E02-003` |
| Parent | [I01-E02 — Design docs](I01-E02-design-docs-backlog.md) |
| Status | Done |
| Priority | High |
| Evidence | Approved; Implemented |
| Created | 2026-12-03 |
| Last updated | 2026-12-03 |
| Completed | 2026-12-03 |

## Scope

Write the architecture overview and the layers page: the six layers, what each may import, ports
as abstract classes in the pure core, fakes in infrastructure, and the composition root that binds
them (FND-2, FND-21).

## Acceptance criteria

- Each layer's allowed imports are written so the architecture check in I02-E01 can enforce them.
- Every outside service is a port, so a real adapter can replace its fake (FND-27).
- The pure core is framework-free, as in DeliveriesSimulator (O-1).

## Dependencies

- [I01-E01-001 — Record the project foundation decisions](../I01-E01-requirements-and-decisions/I01-E01-001-record-the-project-foundation-decisions.md)

## Sources and evidence

- [Project foundation: FND-2](../../../design/decisions/project-foundation.md#fnd-2--stack-and-architecture-style)
- [Project foundation: FND-21](../../../design/decisions/project-foundation.md#fnd-21--how-the-backend-is-mocked)
- [Project foundation: FND-27](../../../design/decisions/project-foundation.md#fnd-27--outside-services-are-fakes-for-now)
- [Project foundation: O-1](../../../design/decisions/project-foundation.md#o-1--deliveriessimulator-stack-and-style)
- [Project foundation: FND-44](../../../design/decisions/project-foundation.md#fnd-44--builders-proposals-approved-at-the-i01-gate)
- [Architecture overview](../../../design/architecture/overview.md)
- [Layers](../../../design/architecture/layers.md)

## Status history

- 2026-12-03 — Created as In Progress.
- 2026-12-03 — Done. The user approved the docs, mockups and backlog at the I01 stage gate (FND-34
  to FND-44); the doc checks pass. Its builder's calls are approved by FND-44.
