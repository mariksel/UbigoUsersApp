# I02-E08-001 — Modules and graph edges for the extended features

| Field | Value |
| --- | --- |
| ID | `I02-E08-001` |
| Parent | [I02-E08 — Fakes for the extended features](I02-E08-fakes-for-the-extended-features-backlog.md) |
| Status | Done |
| Priority | High |
| Evidence | Approved; Implemented; Planned |
| Created | 2026-12-04 |
| Last updated | 2026-12-04 |
| Completed | 2026-12-04 |

## Scope

Before the fakes are built, the code gets the modules and dependency edges that the module map adds
for the features of FND-55 to FND-97, as the user approved them in FND-99: folders in each layer, a
port as an abstract class for each new capability, and the composition root's bindings to the
fakes (FND-21, FND-22). The new modules are Payments, Credits, Promotions, Membership, Gift Cards,
Favourites, Group Orders and Problem Reports. Shops, Ubigo's store and its warehouses, and public
reviews, fed by Ratings, stay in Restaurants, which now uses Favourites; the driver chat stays in
Support, which stays chat only. The approved modules and edges are already in the graph the
architecture check reads, and the check passes with the new modules still without code. Each new
port's name and calls are the builder's call, Proposed on its module page. This item adds no
module or edge that the map does not show.

## Acceptance criteria

- The user has approved the module map for the extended features, with every new module and edge,
  and the decision is recorded in the project foundation decisions (FND-99).
- Each new module has its folders in the layers it has code in, and each new capability has its
  port as an abstract class with its fake bound in the composition root (FND-21).
- The architecture check reads the updated graph and fails on an import it does not show, in every
  layer, fakes included.
- The core purity and layer-folder checks pass for the new folders.
- `npm run check` passes.

## Dependencies

- [I02-E07-001 — Pinned stack that runs on Node 22.21](../I02-E07-devbox-migration/I02-E07-001-pinned-stack-that-runs-on-node-22-21.md)
- [I02-E02-001 — Layer folders and composition root](../I02-E02-architecture-skeleton/I02-E02-001-layer-folders-and-composition-root.md)
- [I02-E01-005 — Architecture checks](../I02-E01-repository-and-tooling/I02-E01-005-architecture-checks.md)

## Sources and evidence

- [Project foundation: FND-21](../../../design/decisions/project-foundation.md#fnd-21--how-the-backend-is-mocked)
- [Project foundation: FND-22](../../../design/decisions/project-foundation.md#fnd-22--backend-contract-timing-and-the-mock-in-foundations)
- [Project foundation: FND-96](../../../design/decisions/project-foundation.md#fnd-96--i02-reopens-for-the-devbox-migration-and-the-new-fakes)
- [Project foundation: FND-98](../../../design/decisions/project-foundation.md#fnd-98--backlog-shape-for-the-extended-features)
- [Project foundation: FND-99](../../../design/decisions/project-foundation.md#fnd-99--module-map-for-the-extended-features)
- [Capability and module map](../../../design/modules/README.md)
- [Dependency graph](../../../design/modules/README.md#dependency-graph)
- [Architecture layers](../../../design/architecture/layers.md)

## Status history

- 2026-12-04 — Created as Proposed.
- 2026-12-04 — Scope updated for FND-99: the user approved the module map.
- 2026-12-04 — In Progress. The user approved the module map, with the Notifications and Demo edges
  (FND-99, U199, U200); the new modules have their folders and their ports and fakes are bound in
  the composition root, built in the first wave of I02-E08. Done when `npm run check` passes.
- 2026-12-04 — Done. Implemented; targeted checks pass; full npm run check by I02-E09.
- 2026-12-04 — Still Done; the full check it left to I02-E09 has run. From a clean `npm ci` under
  Node 22.21.0 (npm 10.9.4), the full `npm run check` passes in 413 s: 4,905 unit tests in 287
  files, coverage 99.09% of statements, 96.17% of branches, 99.38% of functions and 99.08% of
  lines, no architecture violation in 1,094 modules, and 110 end-to-end tests passing in the
  installed Chrome, 25 skipped by viewport design; committed locally as `172c8bb`.
