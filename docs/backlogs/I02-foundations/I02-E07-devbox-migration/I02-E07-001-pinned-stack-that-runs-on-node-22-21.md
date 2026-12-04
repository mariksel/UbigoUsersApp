# I02-E07-001 — Pinned stack that runs on Node 22.21

| Field | Value |
| --- | --- |
| ID | `I02-E07-001` |
| Parent | [I02-E07 — Devbox migration](I02-E07-devbox-migration-backlog.md) |
| Status | Done |
| Priority | High |
| Evidence | Approved; Implemented |
| Created | 2026-12-04 |
| Last updated | 2026-12-04 |
| Completed | 2026-12-04 |

## Scope

Re-pins every dependency so that the project installs from the devbox's offline mirror and runs on
Node 22.21 with npm (FND-94). Today `package.json` asks for Node 26 or later in `engines` and
`.nvmrc` names Node 26 (Observed), which the devbox does not have. The versions of FND-31 that do
not fit are reopened with the user one at a time, as FND-94 requires; this item does not choose
replacements on its own. Playwright is I02-E07-002. No native toolkit, Electron or mobile build is
added (FND-94, FND-33).

## Acceptance criteria

- `engines` allows Node 22.21, `.nvmrc` names 22.21, and no installed package, direct or
  transitive, declares an `engines` range that needs Node 22.22 or later or Node 26 (FND-94).
- Every dependency in `package.json` is pinned to an exact version, and every version in
  `package-lock.json` was published at least three weeks before the date it was pinned (FND-94,
  FND-31).
- Each version that differs from FND-31 was approved by the user and recorded in the project
  foundation decisions before it was pinned (FND-94).
- `npm ci` installs from the offline mirror with no other download, and no install script fetches
  anything from the internet (FND-94).
- Under Node 22.21, `npm run build` and `npm run check` pass.
- A script reports each dependency's version, publish date and `engines` range, so the first two
  criteria can be checked again after any change.
- The design pages that describe the tooling, including the roadmap, say what was built, and the
  manual validation of the backlog system guide passes.

## Dependencies

- [I02-E01-001 — Package and build with Vite and Analog](../I02-E01-repository-and-tooling/I02-E01-001-package-and-build-with-vite-and-analog.md)
- [I02-E01-010 — npm run check](../I02-E01-repository-and-tooling/I02-E01-010-npm-run-check.md)

## Sources and evidence

- [Project foundation: FND-94](../../../design/decisions/project-foundation.md#fnd-94--the-software-must-be-developable-in-the-devbox-environment)
- [Project foundation: FND-31](../../../design/decisions/project-foundation.md#fnd-31--package-versions)
- [Project foundation: FND-33](../../../design/decisions/project-foundation.md#fnd-33--native-work-moves-to-the-release-initiative)
- [Project foundation: FND-101](../../../design/decisions/project-foundation.md#fnd-101--package-versions-for-the-devbox)
- [Project foundation: FND-96](../../../design/decisions/project-foundation.md#fnd-96--i02-reopens-for-the-devbox-migration-and-the-new-fakes)
- [Implementation roadmap](../../../design/roadmap/implementation-roadmap.md)
- [Project foundation: FND-102](../../../design/decisions/project-foundation.md#fnd-102--second-i02-stage-gate-passed)

## Status history

- 2026-12-04 — Created as Proposed.
- 2026-12-04 — Moved to Ready: I02-E01-001 and I02-E01-010 are Done, and the user approved the
  versions in FND-101.
- 2026-12-04 — Moved to In Progress. `package.json` pins the FND-101 set, with `engines`
  `>=22.21.0`; `.nvmrc` names 22.21.0; the `prefer-style-binding` lint rule is removed. The
  lockfile was generated afresh under Node 22.21.0 with npm 11.6.4, `--engine-strict` and
  `--before=2026-11-13T00:00:00Z`. None of its 838 packages with an `engines.node` range excludes
  Node 22.21.0. All 1,017 distinct locked versions, the 37 direct dependencies among them, were
  published by 2026-11-12, checked against the npm registry. Under Node 22.21.0, `npm ci` with
  its npm 10.9.4 passes, and `npm run check` passes in 320 seconds, end-to-end tests included.
  Still to do: `npm ci` from the devbox's offline mirror, and the script that reports each
  dependency's version, publish date and `engines` range.
- 2026-12-04 — `npm run report:versions` (`scripts/report-versions.mjs`, with its spec) reports
  each dependency's version, publish date and `engines` range, and flags any that breaks the first
  two criteria; it is not part of `npm run check`, as it reads the registry. Against the npm
  registry it flags none of the 37 direct dependencies or the 1,017 installed versions, pinned on
  2026-12-04. Still to do: `npm ci` from the devbox's offline mirror (I02-E07-009).
- 2026-12-04 — Still In Progress. Simulated: Node 22.21.0 on Windows, clean `npm ci` and
  `npm run check` pass; the run on the devbox itself awaits the user's decision at I02-E09. From a
  clean install, `npm ci` took 71 s and `npm run check` 413 s, the production build inside its
  end-to-end step; `npm run report:versions` flags none of the 37 direct dependencies or the 1,017
  installed versions. Still to do: `npm ci` from the devbox's offline mirror (I02-E07-009).
- 2026-12-04 — Done; the second I02 stage gate passed, answering U234, as recorded in
  [FND-102](../../../design/decisions/project-foundation.md#fnd-102--second-i02-stage-gate-passed).
  The devbox run was simulated on this machine, Windows under Node 22.21.0, with a clean `npm ci`
  and `npm run check`, and was accepted by FND-102 in place of a run on the devbox itself. It
  stands for `npm ci` from the offline mirror. The last full `npm run check` under Node 22.21.0
  passed in 603 s: 4,971 unit tests in 288 files, and 113 end-to-end tests passed, 25 skipped by
  viewport design; committed locally as `7b0fff5`.
