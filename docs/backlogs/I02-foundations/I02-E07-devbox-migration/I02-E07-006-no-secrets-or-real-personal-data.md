# I02-E07-006 — No secrets or real personal data

| Field | Value |
| --- | --- |
| ID | `I02-E07-006` |
| Parent | [I02-E07 — Devbox migration](I02-E07-devbox-migration-backlog.md) |
| Status | Proposed |
| Priority | High |
| Evidence | Approved; Planned |
| Created | 2026-12-04 |
| Last updated | 2026-12-04 |
| Completed | Not completed |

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
