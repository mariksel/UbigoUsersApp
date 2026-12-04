# I02-E07-007 — CLAUDE.md stays; no other agent or workflow files

| Field | Value |
| --- | --- |
| ID | `I02-E07-007` |
| Parent | [I02-E07 — Devbox migration](I02-E07-devbox-migration-backlog.md) |
| Status | Proposed |
| Priority | High |
| Evidence | Approved; Planned |
| Created | 2026-12-04 |
| Last updated | 2026-12-04 |
| Completed | Not completed |

## Scope

The devbox rules exclude AGENTS.md, CLAUDE.md, skill and workflow files from the repository; the
user set aside the rule for CLAUDE.md, which stays (FND-94, answering U124). The other files stay
out.

## Acceptance criteria

- `CLAUDE.md` stays in the repository, and its links to the design entry point resolve (FND-94).
- The repository holds no `AGENTS.md`, no agent skill files and no workflow files, and a check in
  `npm run check` fails if one is added (FND-94).
- Which paths count as skill and workflow files (for example `.github/workflows/` or a `.claude/`
  folder) is decided by the user before this item is Ready.
- The design pages that describe the tooling, including the roadmap, say what was built, and the
  manual validation of the backlog system guide passes.

## Dependencies

- [I02-E01-009 — Public-safety check](../I02-E01-repository-and-tooling/I02-E01-009-public-safety-check.md)

## Sources and evidence

- [Project foundation: FND-94](../../../design/decisions/project-foundation.md#fnd-94--the-software-must-be-developable-in-the-devbox-environment)

## Status history

- 2026-12-04 — Created as Proposed.
