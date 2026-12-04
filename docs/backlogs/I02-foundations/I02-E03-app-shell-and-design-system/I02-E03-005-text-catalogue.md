# I02-E03-005 — Text catalogue

| Field | Value |
| --- | --- |
| ID | `I02-E03-005` |
| Parent | [I02-E03 — App shell and design system in code](I02-E03-app-shell-and-design-system-backlog.md) |
| Status | Done |
| Priority | High |
| Evidence | Approved; Implemented |
| Created | 2026-12-03 |
| Last updated | 2026-12-04 |
| Completed | 2026-12-04 |

## Scope

All UI text in one catalogue, in English, so another language can be added later (FND-10).

## Acceptance criteria

- Components and pages read their text from the catalogue.
- A check fails when a template holds user-visible literal text.

## Dependencies

- [I02-E02-001 — Layer folders and composition root](../I02-E02-architecture-skeleton/I02-E02-001-layer-folders-and-composition-root.md)

## Sources and evidence

- [Project foundation: FND-10](../../../design/decisions/project-foundation.md#fnd-10--languages)
- [Requirements: Platforms and layout](../../../design/requirements.md#platforms-and-layout)
- [Module: system](../../../design/modules/system.md)

## Status history

- 2026-12-03 — Created as Proposed.
- 2026-12-03 — In Progress. Work started today, before I02-E02-001 was Done.
- 2026-12-04 — Done; I02 stage gate passed (FND-53).
