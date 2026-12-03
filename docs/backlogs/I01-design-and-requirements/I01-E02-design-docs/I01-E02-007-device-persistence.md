# I01-E02-007 — Device persistence

| Field | Value |
| --- | --- |
| ID | `I01-E02-007` |
| Parent | [I01-E02 — Design docs](I01-E02-design-docs-backlog.md) |
| Status | Done |
| Priority | High |
| Evidence | Approved; Implemented |
| Created | 2026-12-03 |
| Last updated | 2026-12-03 |
| Completed | 2026-12-03 |

## Scope

Write the persistence page: the IndexedDB stores that keep the fakes' state and the device-only
cart, the schema version, how a schema change is migrated, and how reset demo data works (FND-30).

## Acceptance criteria

- Each store is listed with what it holds and that it survives a restart (FND-30).
- Reset demo data and schema migration are described.

## Dependencies

- [I01-E02-006 — Fake backend design](I01-E02-006-fake-backend-design.md)

## Sources and evidence

- [Project foundation: FND-30](../../../design/decisions/project-foundation.md#fnd-30--fake-backend-state-is-kept-on-the-device)
- [Project foundation: FND-21](../../../design/decisions/project-foundation.md#fnd-21--how-the-backend-is-mocked)
- [Project foundation: O-1](../../../design/decisions/project-foundation.md#o-1--deliveriessimulator-stack-and-style)
- [Project foundation: FND-44](../../../design/decisions/project-foundation.md#fnd-44--builders-proposals-approved-at-the-i01-gate)
- [Device persistence](../../../design/data/persistence.md)

## Status history

- 2026-12-03 — Created as In Progress.
- 2026-12-03 — Done. The user approved the docs, mockups and backlog at the I01 stage gate (FND-34
  to FND-44); the doc checks pass. Its builder's calls are approved by FND-44.
