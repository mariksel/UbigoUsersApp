# I02-E07-008 — README with the devbox setup steps

| Field | Value |
| --- | --- |
| ID | `I02-E07-008` |
| Parent | [I02-E07 — Devbox migration](I02-E07-devbox-migration-backlog.md) |
| Status | Proposed |
| Priority | High |
| Evidence | Approved; Planned |
| Created | 2026-12-04 |
| Last updated | 2026-12-04 |
| Completed | Not completed |

## Scope

A `README.md` at the repository root, which does not exist yet (Observed), says what the app is and
how to set it up and work on it in the devbox (FND-94), under the MIT licence (FND-95). It links
the design entry point rather than repeating it.

## Acceptance criteria

- The README says what the app is and that it is under the MIT licence (FND-95).
- It lists what the devbox needs: Node 22.21 with npm, the offline package mirror, and Chrome; and
  says that nothing needs the internet (FND-94).
- It gives the setup steps from a clean clone: installing from the mirror, starting the app in
  Chrome, `npm run check`, the end-to-end tests, and mutation testing in the background (FND-94).
- It links `docs/README.md`, and every link resolves.
- Following the steps on a clean clone in the devbox works with no step missing.
- It holds no private paths, email addresses or secrets, and the public-safety check passes.

## Dependencies

- [I02-E07-001 — Pinned stack that runs on Node 22.21](I02-E07-001-pinned-stack-that-runs-on-node-22-21.md)
- [I02-E07-002 — Playwright 1.56.1 in Chromium only](I02-E07-002-playwright-1-56-1-in-chromium-only.md)
- [I02-E07-004 — Commands under 20 minutes, and Stryker in the background](I02-E07-004-commands-under-20-minutes-and-stryker-in-the-background.md)
- [I02-E07-005 — MIT licence and dependency licence audit](I02-E07-005-mit-licence-and-dependency-licence-audit.md)

## Sources and evidence

- [Project foundation: FND-94](../../../design/decisions/project-foundation.md#fnd-94--the-software-must-be-developable-in-the-devbox-environment)
- [Project foundation: FND-95](../../../design/decisions/project-foundation.md#fnd-95--mit-licence)
- [Design index](../../../design/README.md)

## Status history

- 2026-12-04 — Created as Proposed.
