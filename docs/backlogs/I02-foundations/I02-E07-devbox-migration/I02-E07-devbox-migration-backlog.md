# I02-E07 — Devbox migration

Moves the project into the devbox environment that FND-94 describes, so it is developed, built and
tested there until I03 is complete: a pinned stack that runs on Node 22.21 from the offline mirror,
Playwright 1.56.1 in Chromium only, everything offline, no command over 20 minutes, the MIT licence
of FND-95 with a dependency licence audit, no secrets or real personal data, CLAUDE.md kept, and a
README with the setup steps. FND-94, FND-95 and FND-96 stay authoritative; stack versions that
change from FND-31 are reopened with the user one at a time. Part of
[I02 — Foundations](../I02-foundations-backlog.md).

On 2026-12-04 every item is Done. The run in the devbox was simulated on Windows under Node
22.21.0, with a clean `npm ci` and `npm run check`, and the user accepted it at the second stage
gate in place of a run on the devbox itself (FND-102).

## Items

- [I02-E07-001 — Pinned stack that runs on Node 22.21](I02-E07-001-pinned-stack-that-runs-on-node-22-21.md) — Done — Priority: High — Last updated: 2026-12-04
- [I02-E07-002 — Playwright 1.56.1 in Chromium only](I02-E07-002-playwright-1-56-1-in-chromium-only.md) — Done — Priority: High — Last updated: 2026-12-04
- [I02-E07-003 — Everything offline](I02-E07-003-everything-offline.md) — Done — Priority: High — Last updated: 2026-12-04
- [I02-E07-004 — Commands under 20 minutes, and Stryker in the background](I02-E07-004-commands-under-20-minutes-and-stryker-in-the-background.md) — Done — Priority: High — Last updated: 2026-12-04
- [I02-E07-005 — MIT licence and dependency licence audit](I02-E07-005-mit-licence-and-dependency-licence-audit.md) — Done — Priority: High — Last updated: 2026-12-04
- [I02-E07-006 — No secrets or real personal data](I02-E07-006-no-secrets-or-real-personal-data.md) — Done — Priority: High — Last updated: 2026-12-04
- [I02-E07-007 — CLAUDE.md stays; no other agent or workflow files](I02-E07-007-claude-md-stays-no-other-agent-or-workflow-files.md) — Done — Priority: High — Last updated: 2026-12-04
- [I02-E07-008 — README with the devbox setup steps](I02-E07-008-readme-with-the-devbox-setup-steps.md) — Done — Priority: High — Last updated: 2026-12-04
- [I02-E07-009 — Clean run in the devbox](I02-E07-009-clean-run-in-the-devbox.md) — Done — Priority: High — Last updated: 2026-12-04
