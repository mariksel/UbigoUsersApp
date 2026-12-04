# I02 — Foundations

| ID | Status | Created | Last updated | Completed |
| --- | --- | --- | --- | --- |
| `I02` | In Progress | 2026-12-03 | 2026-12-04 | Not completed |

The second initiative (FND-18): the repository and tooling, the architecture skeleton, the app
shell and design system in code, and the whole fake backend, so that the feature initiative only
builds features (FND-22). The app is a pure web app tested in Chrome; there is no Capacitor or
native work here, it moves to I05 (FND-32, FND-33). It must be finished on 2026-12-03 (FND-19) and
closes with a stage gate (FND-28).

It passed that gate on 2026-12-04 (FND-53) and was reopened the same day (FND-96) with three new
epics: moving the project into the devbox environment (FND-94, FND-95), the fakes the features of
FND-55 to FND-97 need, and a second stage gate before I03 starts (FND-98). The first gate, I02-E05,
stays Done. On 2026-12-04 the fakes of I02-E08 are built: twenty-four of its items are Done, and
two await the user's approval at I02-E09. The devbox migration, I02-E07, has run only simulated,
on Windows under Node 22.21.0; three of its items are Done, and the rest await the run in the
devbox itself. Linked design and decision documents remain authoritative for product rules and
architecture; the backlog is canonical for work lifecycle.

## Epics

- [I02-E05 — Stage gate](I02-E05-stage-gate/I02-E05-stage-gate-backlog.md) — Done — Priority: Critical — Last updated: 2026-12-04
- [I02-E09 — Second stage gate](I02-E09-second-stage-gate/I02-E09-second-stage-gate-backlog.md) — In Progress — Priority: Critical — Last updated: 2026-12-04
- [I02-E01 — Repository and tooling](I02-E01-repository-and-tooling/I02-E01-repository-and-tooling-backlog.md) — Done — Priority: High — Last updated: 2026-12-04
- [I02-E02 — Architecture skeleton](I02-E02-architecture-skeleton/I02-E02-architecture-skeleton-backlog.md) — Done — Priority: High — Last updated: 2026-12-04
- [I02-E03 — App shell and design system in code](I02-E03-app-shell-and-design-system/I02-E03-app-shell-and-design-system-backlog.md) — Done — Priority: High — Last updated: 2026-12-04
- [I02-E04 — Fake backend](I02-E04-fake-backend/I02-E04-fake-backend-backlog.md) — Done — Priority: High — Last updated: 2026-12-04
- [I02-E06 — Read-only key screens](I02-E06-read-only-key-screens/I02-E06-read-only-key-screens-backlog.md) — Done — Priority: High — Last updated: 2026-12-04
- [I02-E07 — Devbox migration](I02-E07-devbox-migration/I02-E07-devbox-migration-backlog.md) — In Progress — Priority: High — Last updated: 2026-12-04
- [I02-E08 — Fakes for the extended features](I02-E08-fakes-for-the-extended-features/I02-E08-fakes-for-the-extended-features-backlog.md) — In Progress — Priority: High — Last updated: 2026-12-04
