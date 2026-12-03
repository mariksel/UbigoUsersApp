# I02-E01-004 — ESLint rules from the code style

| Field | Value |
| --- | --- |
| ID | `I02-E01-004` |
| Parent | [I02-E01 — Repository and tooling](I02-E01-repository-and-tooling-backlog.md) |
| Status | Done |
| Priority | High |
| Evidence | Approved; Implemented |
| Created | 2026-12-03 |
| Last updated | 2026-12-03 |
| Completed | 2026-12-03 |

## Scope

ESLint with the functional, jsdoc and Angular rules the code-style page names (O-1).

## Acceptance criteria

- Each rule the code-style page names is configured.
- `npm run lint` passes on the empty app, and a planted violation fails it.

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
- 2026-12-03 — Done. `eslint.config.mjs` configures the rules the code-style page gives to ESLint,
  and `npm run lint` passes. A planted unbraced `if` on a number fails it (`curly` and
  `strict-boolean-expressions`).
