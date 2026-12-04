# I02-E07-007 — CLAUDE.md stays; no other agent or workflow files

| Field | Value |
| --- | --- |
| ID | `I02-E07-007` |
| Parent | [I02-E07 — Devbox migration](I02-E07-devbox-migration-backlog.md) |
| Status | Done |
| Priority | High |
| Evidence | Approved; Observed; Implemented |
| Created | 2026-12-04 |
| Last updated | 2026-12-04 |
| Completed | 2026-12-04 |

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
- 2026-12-04 — Still Proposed. Observed: `CLAUDE.md` is in the repository and the paths it names
  exist, and the repository holds no `AGENTS.md`, `.github/` or `.claude/` folder and no skill or
  workflow file; no check in `npm run check` fails when one is added. It awaits the user's decision
  at I02-E09 on which paths count as skill and workflow files.
- 2026-12-04 — Ready. Settled by U231, a builder's call listed at the gate: the files that
  count are AGENTS.md, GEMINI.md, .cursorrules, .claude/, .cursor/, .github/workflows/ and any
  SKILL.md, with CLAUDE.md allowed. Its dependency, I02-E01-009, is Done.
- 2026-12-04 — In Progress. The check is built into the public-safety check.
- 2026-12-04 — Done. `npm run check:public-safety` fails when git tracks `AGENTS.md`,
  `GEMINI.md`, `.cursorrules` or `SKILL.md` in any folder, or a file in `.claude/`, `.cursor/` or
  `.github/workflows/`. It reads `git ls-files`, so a local tool folder git does not track does
  not fail it. Its spec covers each name, and lets `CLAUDE.md` through; the check failed as it
  should with an `AGENTS.md` added to the index for a trial run. Observed: git tracks none of
  these files, and the working folder has no `.claude/` folder; `CLAUDE.md` stays, and the paths
  it names exist. The check passes in the passing `npm run check`, and the code style and
  document governance pages describe it.
