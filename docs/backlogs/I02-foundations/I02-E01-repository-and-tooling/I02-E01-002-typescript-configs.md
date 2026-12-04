# I02-E01-002 — TypeScript configs

| Field | Value |
| --- | --- |
| ID | `I02-E01-002` |
| Parent | [I02-E01 — Repository and tooling](I02-E01-repository-and-tooling-backlog.md) |
| Status | Done |
| Priority | High |
| Evidence | Approved; Implemented |
| Created | 2026-12-03 |
| Last updated | 2026-12-04 |
| Completed | 2026-12-04 |

## Scope

Strict TypeScript configs for the app, the tests and the framework-free core, as in
DeliveriesSimulator (O-1). Imports use relative paths, with no path aliases, as the code-style
page says.

## Acceptance criteria

- Strict mode is on, and `npm run typecheck` passes on the empty app.
- No path alias is configured; the architecture check reads the layer from each file's folder.

## Dependencies

- [I02-E01-001 — Package and build with Vite and Analog](I02-E01-001-package-and-build-with-vite-and-analog.md)

## Sources and evidence

- [Project foundation: FND-2](../../../design/decisions/project-foundation.md#fnd-2--stack-and-architecture-style)
- [Project foundation: FND-31](../../../design/decisions/project-foundation.md#fnd-31--package-versions)
- [Project foundation: O-1](../../../design/decisions/project-foundation.md#o-1--deliveriessimulator-stack-and-style)
- [Layers](../../../design/architecture/layers.md)

## Status history

- 2026-12-03 — Created as Proposed.
- 2026-12-03 — Ready. Its dependency, I02-E01-001, is Done.
- 2026-12-03 — In Progress. Work started. The configs are strict, with no path alias, and the type
  check passes as `npm run check:types`. Not Done: the criterion names `npm run typecheck`, and
  `package.json` has no such script. Either that script is added, or the user changes the
  criterion.
- 2026-12-03 — The criterion stays as written: the integrator is adding a `typecheck` script to
  `package.json` as an alias of `check:types`. Still In Progress until it is there and passes.
- 2026-12-03 — The `typecheck` script is in `package.json`, running `check:types`, and the full
  `npm run check` passes. Still In Progress: the coordinator marks it Done.
- 2026-12-04 — Done; I02 stage gate passed (FND-53).
