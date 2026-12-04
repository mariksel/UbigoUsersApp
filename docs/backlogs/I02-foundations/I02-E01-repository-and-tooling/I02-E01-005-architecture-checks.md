# I02-E01-005 — Architecture checks

| Field | Value |
| --- | --- |
| ID | `I02-E01-005` |
| Parent | [I02-E01 — Repository and tooling](I02-E01-repository-and-tooling-backlog.md) |
| Status | Done |
| Priority | High |
| Evidence | Approved; Implemented |
| Created | 2026-12-03 |
| Last updated | 2026-12-04 |
| Completed | 2026-12-04 |

## Scope

dependency-cruiser rules for the layers, and module rules parsed from the module map, as in
DeliveriesSimulator. A separate type check for the framework-free core (domain and
application-core) with no Angular or DOM types (O-1).

## Acceptance criteria

- An import that breaks the layer rules fails the check.
- A module import that the module map's graph does not allow fails the check.
- The core type check fails when the core uses DOM types.
- An Angular import in the core fails the architecture checks: dependency-cruiser's
  `core-is-framework-free` rule in `npm run check:architecture`, and
  `scripts/core-purity.spec.mjs` in the tests.

## Dependencies

- [I02-E01-002 — TypeScript configs](I02-E01-002-typescript-configs.md)

## Sources and evidence

- [Project foundation: FND-2](../../../design/decisions/project-foundation.md#fnd-2--stack-and-architecture-style)
- [Project foundation: FND-21](../../../design/decisions/project-foundation.md#fnd-21--how-the-backend-is-mocked)
- [Project foundation: O-1](../../../design/decisions/project-foundation.md#o-1--deliveriessimulator-stack-and-style)
- [Layers](../../../design/architecture/layers.md)
- [Module map](../../../design/modules/README.md)

## Status history

- 2026-12-03 — Created as Proposed.
- 2026-12-03 — In Progress. Work started on the TypeScript configs of I02-E01-002, which is not
  Done only for its missing `typecheck` script. `npm run check:architecture` passes. On a copy of
  the repository, a Domain file importing UI fails the layer rules, a Cart file importing Orders
  fails the module-map graph, and DOM types in the core fail the core type check. Not Done: an
  Angular import in the core passes the core type check (`tsc -p tsconfig.core.json`); only
  dependency-cruiser's `core-is-framework-free` rule, in the same script, catches it. Either the
  core type check is made to fail on it, or the user accepts that rule as meeting the criterion.
- 2026-12-03 — Criterion reworded at the coordinator's request: an Angular import in the core is
  caught by dependency-cruiser's `core-is-framework-free` rule and by
  `scripts/core-purity.spec.mjs`, not by the core type check, which still catches DOM types. The
  user confirms the rewording at the I02 stage gate. Still In Progress until then and until the
  full `npm run check` passes.
- 2026-12-04 — Done; I02 stage gate passed (FND-53).
  The user approved the stage with the reworded criterion: dependency-cruiser's
  `core-is-framework-free` rule and `scripts/core-purity.spec.mjs` catch an Angular import in
  the core.
