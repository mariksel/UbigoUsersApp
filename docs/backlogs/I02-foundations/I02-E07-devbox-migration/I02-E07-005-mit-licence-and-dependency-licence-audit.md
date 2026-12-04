# I02-E07-005 — MIT licence and dependency licence audit

| Field | Value |
| --- | --- |
| ID | `I02-E07-005` |
| Parent | [I02-E07 — Devbox migration](I02-E07-devbox-migration-backlog.md) |
| Status | Proposed |
| Priority | High |
| Evidence | Approved; Planned |
| Created | 2026-12-04 |
| Last updated | 2026-12-04 |
| Completed | Not completed |

## Scope

The public repository is licensed under the MIT licence, with Mariksel Azemaj, the owner, as the
copyright holder (FND-95), and nothing in it or in its dependencies is under a copyleft licence
(FND-94). A `LICENSE` file with the MIT text exists already (Observed); this item confirms it and
audits every dependency and bundled asset.

## Acceptance criteria

- `LICENSE` holds the MIT licence text with Mariksel Azemaj as the copyright holder, and
  `package.json` says `"license": "MIT"` (FND-95).
- One command lists every installed package, direct and transitive, with its licence, and fails on
  a copyleft licence or a package with no licence (FND-94).
- The audit also covers the files shipped inside the repository, such as the bundled Poppins font
  and the brand assets, each with its licence.
- Poppins is under the SIL Open Font License (Observed, `public/fonts/poppins/OFL.txt`); whether
  that licence is acceptable under "no copyleft" is decided by the user before this item is Ready
  (FND-13, FND-94).
- Whether the audit runs as part of `npm run check` is decided by the user before this item is
  Ready.
- The audit passes.
- The design pages that describe the tooling, including the roadmap, say what was built, and the
  manual validation of the backlog system guide passes.

## Dependencies

- [I02-E07-001 — Pinned stack that runs on Node 22.21](I02-E07-001-pinned-stack-that-runs-on-node-22-21.md)

## Sources and evidence

- [Project foundation: FND-95](../../../design/decisions/project-foundation.md#fnd-95--mit-licence)
- [Project foundation: FND-94](../../../design/decisions/project-foundation.md#fnd-94--the-software-must-be-developable-in-the-devbox-environment)
- [Project foundation: FND-13](../../../design/decisions/project-foundation.md#fnd-13--font)

## Status history

- 2026-12-04 — Created as Proposed.
