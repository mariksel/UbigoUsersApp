# I02-E01-003 — Prettier, EditorConfig and Stylelint

| Field | Value |
| --- | --- |
| ID | `I02-E01-003` |
| Parent | [I02-E01 — Repository and tooling](I02-E01-repository-and-tooling-backlog.md) |
| Status | Done |
| Priority | High |
| Evidence | Approved; Implemented |
| Created | 2026-12-03 |
| Last updated | 2026-12-03 |
| Completed | 2026-12-03 |

## Scope

Formatting with Prettier and EditorConfig, and Stylelint for styles, set up as the code-style page
says (O-1).

## Acceptance criteria

- The format check and the style lint pass on the empty app.
- Stylelint rejects a colour or spacing value that is not a CSS variable.

## Dependencies

- [I02-E01-001 — Package and build with Vite and Analog](I02-E01-001-package-and-build-with-vite-and-analog.md)

## Sources and evidence

- [Project foundation: FND-2](../../../design/decisions/project-foundation.md#fnd-2--stack-and-architecture-style)
- [Project foundation: FND-29](../../../design/decisions/project-foundation.md#fnd-29--theme)
- [Project foundation: O-1](../../../design/decisions/project-foundation.md#o-1--deliveriessimulator-stack-and-style)
- [Code style](../../../design/governance/code-style.md)

## Status history

- 2026-12-03 — Created as Proposed.
- 2026-12-03 — Ready. Its dependency, I02-E01-001, is Done.
- 2026-12-03 — In Progress. Work started.
- 2026-12-03 — Done. `.editorconfig` and Prettier are set up, and `npm run check:format` and
  `npm run check:styles` pass on the tooling. Stylelint rejects a colour or spacing value that is
  not a CSS variable: `color: red` and `margin: 4px` fail it.
