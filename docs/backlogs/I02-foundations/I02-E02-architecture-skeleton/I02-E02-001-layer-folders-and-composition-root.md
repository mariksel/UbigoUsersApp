# I02-E02-001 — Layer folders and composition root

| Field | Value |
| --- | --- |
| ID | `I02-E02-001` |
| Parent | [I02-E02 — Architecture skeleton](I02-E02-architecture-skeleton-backlog.md) |
| Status | Done |
| Priority | High |
| Evidence | Approved; Implemented |
| Created | 2026-12-03 |
| Last updated | 2026-12-04 |
| Completed | 2026-12-04 |

## Scope

Create the five layer folders (domain, application-core, application, infrastructure, ui) and
the composition root outside them that binds each port to its adapter, as the layers page says
(FND-2, FND-21).

## Acceptance criteria

- A layer holds a folder for each module on the module map that has code in that layer. As the
  layers page says, the Domain and Infrastructure roots hold module folders only, besides a
  `.gitkeep`; the UI root also holds the shell, `styles.css` and `test-setup.ts`.
- The composition root is the only place that binds a port to an adapter.
- The architecture checks pass.

## Dependencies

- [I02-E01-005 — Architecture checks](../I02-E01-repository-and-tooling/I02-E01-005-architecture-checks.md)

## Sources and evidence

- [Project foundation: FND-2](../../../design/decisions/project-foundation.md#fnd-2--stack-and-architecture-style)
- [Project foundation: FND-21](../../../design/decisions/project-foundation.md#fnd-21--how-the-backend-is-mocked)
- [Project foundation: O-1](../../../design/decisions/project-foundation.md#o-1--deliveriessimulator-stack-and-style)
- [Layers](../../../design/architecture/layers.md)
- [Module map](../../../design/modules/README.md)

## Status history

- 2026-12-03 — Created as Proposed.
- 2026-12-03 — In Progress. Work started today, before I02-E01-005 was Done.
- 2026-12-03 — The first criterion is aligned with the layers page, where only the Domain and
  Infrastructure roots must hold module folders only; it had said no layer root holds any other
  folder, which the UI root's `shell/` breaks. `scripts/layer-folders.spec.mjs` checks each root.
  Still In Progress until the full `npm run check` passes.
- 2026-12-04 — Done; I02 stage gate passed (FND-53).
