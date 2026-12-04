# I02-E03-003 — Lazy routes per section

| Field | Value |
| --- | --- |
| ID | `I02-E03-003` |
| Parent | [I02-E03 — App shell and design system in code](I02-E03-app-shell-and-design-system-backlog.md) |
| Status | Done |
| Priority | High |
| Evidence | Approved; Implemented |
| Created | 2026-12-03 |
| Last updated | 2026-12-04 |
| Completed | 2026-12-04 |

## Scope

One lazily loaded route for each section on the UI page, with a placeholder page, and a not-found
page.

## Acceptance criteria

- Each section loads its own chunk.
- An unknown address shows the not-found page.

## Dependencies

- [I02-E03-002 — Responsive shell](I02-E03-002-responsive-shell.md)

## Sources and evidence

- [Project foundation: FND-1](../../../design/decisions/project-foundation.md#fnd-1--product-and-platforms)
- [UI shell and layout](../../../design/ui/README.md)

## Status history

- 2026-12-03 — Created as Proposed.
- 2026-12-03 — In Progress. Work started today, before I02-E03-002 was Done.
- 2026-12-04 — Done; I02 stage gate passed (FND-53).
