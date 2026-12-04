# I02-E07-005 — MIT licence and dependency licence audit

| Field | Value |
| --- | --- |
| ID | `I02-E07-005` |
| Parent | [I02-E07 — Devbox migration](I02-E07-devbox-migration-backlog.md) |
| Status | Done |
| Priority | High |
| Evidence | Approved; Implemented |
| Created | 2026-12-04 |
| Last updated | 2026-12-04 |
| Completed | 2026-12-04 |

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
- 2026-12-04 — In Progress. `LICENSE` holds the MIT text with Mariksel Azemaj as the copyright
  holder, and `package.json` says `MIT`. `npm run check:licences` (`scripts/check-licences.mjs`,
  with its spec) reads every installed package and fails on a copyleft licence or none; in the
  clean run it read 955 packages, none copyleft and none without a licence, and reported the
  bundled Poppins as OFL-1.1. As built, the audit runs in `npm run check` and accepts the OFL.
  Missing: the audit does not cover the brand assets. For the user at I02-E09: whether the OFL is
  acceptable under "no copyleft", and whether the audit stays in `npm run check`.
- 2026-12-04 — Done. Settled by U231, a builder's call listed at the gate: the Poppins font's
  SIL Open Font License is acceptable, and the audit stays in `npm run check`, as built. Built:
  `scripts/asset-licences.json` lists every font, image and icon the repository ships, by folder
  or file, with its licence and source, and `npm run check:licences` fails on a shipped asset no
  entry covers, an entry that covers nothing, a copyleft licence, or a licence file that does not
  hold the licence named. It now also fails on a package that names no licence, which it only
  reported before. Its spec covers each case. In the passing `npm run check` it read 955
  packages, none copyleft and none without a licence, and 7 entries covering 59 asset files:
  Poppins (OFL-1.1, with its `OFL.txt`); the illustrations, the icons and the mockup screenshots
  (MIT, drawn or made for this project); and the Ubigo logos and tab icon in `public/` and
  `docs/design/brand/`, marked `LicenseRef-Ubigo-brand` as the brand's own logo under no open
  licence. The README and the code style page describe it.
