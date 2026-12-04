# I02-E07-006 — No secrets or real personal data

| Field | Value |
| --- | --- |
| ID | `I02-E07-006` |
| Parent | [I02-E07 — Devbox migration](I02-E07-devbox-migration-backlog.md) |
| Status | Done |
| Priority | High |
| Evidence | Approved; Observed; Implemented |
| Created | 2026-12-04 |
| Last updated | 2026-12-04 |
| Completed | 2026-12-04 |

## Scope

The repository holds no secrets, no `.env` files and no real personal data, only obvious dummy
values (FND-94). Extends the public-safety check of I02-E01-009, which already scans for email
addresses and private paths. The real Tirana street names are approved (FND-48), and the copyright
holder's name in `LICENSE` is approved by FND-95.

## Acceptance criteria

- The public-safety check fails on any `.env` file, private key, or token or password value in a
  tracked file (FND-94).
- Every person, phone number, card number, code and address number in the sample data and the tests
  is fictional and obviously dummy; restaurants, people and demo data stay fictional (FND-94,
  FND-48).
- The check allows the copyright holder's name in `LICENSE` (FND-95) and the real Tirana street
  names (FND-48).
- The git history holds no secret or `.env` file.
- The public-safety check runs in `npm run check` and passes.
- The design pages that describe the tooling, including the roadmap, say what was built, and the
  manual validation of the backlog system guide passes.

## Dependencies

- [I02-E01-009 — Public-safety check](../I02-E01-repository-and-tooling/I02-E01-009-public-safety-check.md)

## Sources and evidence

- [Project foundation: FND-94](../../../design/decisions/project-foundation.md#fnd-94--the-software-must-be-developable-in-the-devbox-environment)
- [Project foundation: FND-95](../../../design/decisions/project-foundation.md#fnd-95--mit-licence)
- [Project foundation: FND-48](../../../design/decisions/project-foundation.md#fnd-48--real-tirana-street-names-on-the-synthetic-map)
- [Project foundation: FND-44](../../../design/decisions/project-foundation.md#fnd-44--builders-proposals-approved-at-the-i01-gate)
- [Document governance: public safety](../../../design/governance/document-governance.md#public-safety)

## Status history

- 2026-12-04 — Created as Proposed.
- 2026-12-04 — In Progress. `npm run check:public-safety` runs in `npm run check` and passes (1,631
  files, no finding); it fails on a private key, an access token, or a password, secret or key
  value in any file git would publish, and, looking for patterns rather than names, it lets the
  name in `LICENSE` and the street names pass. The git history, 6 commits, holds no `.env` file and
  nothing those patterns match. Missing: the check does not fail on a `.env` file as such, and
  `.gitignore` does not leave one out; the sample data and tests were not checked for dummy values
  here (see I02-E08-026).
- 2026-12-04 — Done. Settled by U231, a builder's call listed at the gate: a `.env` file
  anywhere fails the public-safety check and is ignored by git. Built:
  `npm run check:public-safety` also fails on a `.env` or `.env.*` file anywhere in the working
  folder, ignored by git or not, outside `node_modules` and `.git`, and `.gitignore` ignores
  `.env*`. Its spec covers the names and the search, and the check failed as it should with a
  `.env.local` added for a trial run. Observed: the git history, 6 commits, holds no `.env`
  file; the phone numbers in the sample data and the tests are dummies such as
  `+355 69 000 0001` and `+355 69 123 4567`, the card numbers are the usual test numbers such as
  `4242 4242 4242 4242`, and the people and places are fictional, as I02-E08-026 also records.
  In the passing `npm run check` the check read 1,635 files, with no finding and no `.env` file.
  The code style and document governance pages describe it.
