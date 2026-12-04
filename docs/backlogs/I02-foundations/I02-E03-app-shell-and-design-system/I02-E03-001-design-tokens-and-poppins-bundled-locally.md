# I02-E03-001 — Design tokens and Poppins bundled locally

| Field | Value |
| --- | --- |
| ID | `I02-E03-001` |
| Parent | [I02-E03 — App shell and design system in code](I02-E03-app-shell-and-design-system-backlog.md) |
| Status | Done |
| Priority | High |
| Evidence | Approved; Implemented |
| Created | 2026-12-03 |
| Last updated | 2026-12-04 |
| Completed | 2026-12-04 |

## Scope

The design system's tokens as CSS variables, and the Poppins font files bundled with the app so it
works offline (FND-13, FND-21, FND-29).

## Acceptance criteria

- Every token on the design system page is a CSS variable.
- Poppins loads with the network off.
- There is one light theme; colours come only from tokens.

## Dependencies

- [I01-E05-001 — I01 stage gate](../../I01-design-and-requirements/I01-E05-stage-gate/I01-E05-001-i01-stage-gate.md)
- [I02-E01-003 — Prettier, EditorConfig and Stylelint](../I02-E01-repository-and-tooling/I02-E01-003-prettier-editorconfig-and-stylelint.md)

## Sources and evidence

- [Project foundation: FND-13](../../../design/decisions/project-foundation.md#fnd-13--font)
- [Project foundation: FND-21](../../../design/decisions/project-foundation.md#fnd-21--how-the-backend-is-mocked)
- [Project foundation: FND-29](../../../design/decisions/project-foundation.md#fnd-29--theme)
- [Project foundation: P-2](../../../design/decisions/project-foundation.md#p-2--brand-colours)
- [Requirements: Platforms and layout](../../../design/requirements.md#platforms-and-layout)
- [Design system](../../../design/ui/design-system.md)

## Status history

- 2026-12-03 — Created as Proposed.
- 2026-12-03 — Ready. Its dependencies, the I01 stage gate and I02-E01-003, are Done.
- 2026-12-03 — In Progress. Work started today.
- 2026-12-04 — Done; I02 stage gate passed (FND-53).
