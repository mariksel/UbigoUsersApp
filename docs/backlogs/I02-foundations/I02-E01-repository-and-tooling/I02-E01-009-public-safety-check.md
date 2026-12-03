# I02-E01-009 — Public-safety check

| Field | Value |
| --- | --- |
| ID | `I02-E01-009` |
| Parent | [I02-E01 — Repository and tooling](I02-E01-repository-and-tooling-backlog.md) |
| Status | Done |
| Priority | High |
| Evidence | Approved; Implemented |
| Created | 2026-12-03 |
| Last updated | 2026-12-03 |
| Completed | 2026-12-03 |

## Scope

A scan of the repository files for email addresses, drive paths, home-folder paths, file URLs and
secrets, as in DeliveriesSimulator. It skips installed packages and build output. Native platform
folders are excluded when I05 adds them (FND-33).

## Acceptance criteria

- A planted email address or drive path fails the check.
- The check passes on the current repository, docs included.

## Dependencies

- [I02-E01-001 — Package and build with Vite and Analog](I02-E01-001-package-and-build-with-vite-and-analog.md)

## Sources and evidence

- [Project foundation: FND-26](../../../design/decisions/project-foundation.md#fnd-26--source-repository)
- [Project foundation: FND-33](../../../design/decisions/project-foundation.md#fnd-33--native-work-moves-to-the-release-initiative)
- [Project foundation: O-1](../../../design/decisions/project-foundation.md#o-1--deliveriessimulator-stack-and-style)
- [Document governance](../../../design/governance/document-governance.md)

## Status history

- 2026-12-03 — Created as Proposed.
- 2026-12-03 — Ready. Its dependency, I02-E01-001, is Done.
- 2026-12-03 — In Progress. Work started.
- 2026-12-03 — Done. `npm run check:public-safety` passes on the repository, docs included, with no
  findings. Its tests show that an email address, a drive path and the other patterns fail it. It
  skips what `.gitignore` leaves out, such as `node_modules/` and `dist/`.
