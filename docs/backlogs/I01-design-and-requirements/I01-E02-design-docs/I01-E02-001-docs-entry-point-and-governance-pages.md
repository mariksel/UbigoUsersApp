# I01-E02-001 — Docs entry point and governance pages

| Field | Value |
| --- | --- |
| ID | `I01-E02-001` |
| Parent | [I01-E02 — Design docs](I01-E02-design-docs-backlog.md) |
| Status | Done |
| Priority | High |
| Evidence | Approved; Implemented |
| Created | 2026-12-03 |
| Last updated | 2026-12-03 |
| Completed | 2026-12-03 |

## Scope

Write the docs entry point, the design index, and the governance pages for code style, document
governance and versioning, adapted from DeliveriesSimulator to this app (FND-2, FND-20).

## Acceptance criteria

- The docs entry point and the design index link to every design page.
- The code-style page names the rules that ESLint, Stylelint and the architecture checks enforce
  in I02-E01.
- Document governance says how FND records, the evidence vocabulary and the versions `D0.1.0` and
  `A0.1.0` are used.
- Every relative link on these pages resolves.

## Dependencies

- [I01-E01-001 — Record the project foundation decisions](../I01-E01-requirements-and-decisions/I01-E01-001-record-the-project-foundation-decisions.md)

## Sources and evidence

- [Project foundation: FND-2](../../../design/decisions/project-foundation.md#fnd-2--stack-and-architecture-style)
- [Project foundation: FND-20](../../../design/decisions/project-foundation.md#fnd-20--docs-and-backlog-system)
- [Project foundation: O-1](../../../design/decisions/project-foundation.md#o-1--deliveriessimulator-stack-and-style)
- [Project foundation: FND-44](../../../design/decisions/project-foundation.md#fnd-44--builders-proposals-approved-at-the-i01-gate)
- [Docs entry point](../../../README.md)
- [Design index](../../../design/README.md)
- [Code style](../../../design/governance/code-style.md)
- [Document governance](../../../design/governance/document-governance.md)
- [Versioning](../../../design/governance/versioning.md)

## Status history

- 2026-12-03 — Created as In Progress.
- 2026-12-03 — Done. The user approved the docs, mockups and backlog at the I01 stage gate (FND-34
  to FND-44); the doc checks pass. Its builder's calls are approved by FND-44.
