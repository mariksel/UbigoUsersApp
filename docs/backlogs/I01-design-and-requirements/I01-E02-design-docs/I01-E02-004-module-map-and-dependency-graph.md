# I01-E02-004 — Module map and dependency graph

| Field | Value |
| --- | --- |
| ID | `I01-E02-004` |
| Parent | [I01-E02 — Design docs](I01-E02-design-docs-backlog.md) |
| Status | Done |
| Priority | High |
| Evidence | Approved; Implemented |
| Created | 2026-12-03 |
| Last updated | 2026-12-03 |
| Completed | 2026-12-03 |

## Scope

Write the module map with its dependency graph, the module page template, and one page per module:
system, account, addresses, restaurants, cart, orders, tracking, ratings, support, notifications,
maps and demo.

## Acceptance criteria

- The module map holds the graph in the form the architecture check parses (I02-E01).
- The graph has no cycles.
- Each module page names its ports, its fakes, and the requirements it serves.

## Dependencies

- [I01-E01-002 — Write the requirements page](../I01-E01-requirements-and-decisions/I01-E01-002-write-the-requirements-page.md)

## Sources and evidence

- [Project foundation: FND-2](../../../design/decisions/project-foundation.md#fnd-2--stack-and-architecture-style)
- [Project foundation: FND-21](../../../design/decisions/project-foundation.md#fnd-21--how-the-backend-is-mocked)
- [Project foundation: FND-22](../../../design/decisions/project-foundation.md#fnd-22--backend-contract-timing-and-the-mock-in-foundations)
- [Project foundation: O-1](../../../design/decisions/project-foundation.md#o-1--deliveriessimulator-stack-and-style)
- [Project foundation: FND-44](../../../design/decisions/project-foundation.md#fnd-44--builders-proposals-approved-at-the-i01-gate)
- [Module map](../../../design/modules/README.md)
- [Module page template](../../../design/modules/_module-template.md)

## Status history

- 2026-12-03 — Created as In Progress.
- 2026-12-03 — Done. The user approved the docs, mockups and backlog at the I01 stage gate (FND-34
  to FND-44); the doc checks pass. Its builder's calls are approved by FND-44.
