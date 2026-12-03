# I01-E02-002 — System overview

| Field | Value |
| --- | --- |
| ID | `I01-E02-002` |
| Parent | [I01-E02 — Design docs](I01-E02-design-docs-backlog.md) |
| Status | Done |
| Priority | High |
| Evidence | Approved; Implemented |
| Created | 2026-12-03 |
| Last updated | 2026-12-03 |
| Completed | 2026-12-03 |

## Scope

Write the system overview: what the app is, who uses it, where it runs, and which outside services
it uses, each behind a port with a fake for now.

## Acceptance criteria

- It names customers ordering food as the users (FND-5) and Albania as the market (FND-11).
- It says the app is a pure web app tested in Chrome until I05 adds Capacitor (FND-1, FND-32,
  FND-33).
- It lists every outside service (backend API, SMS, push, location, chat, maps) as a port with a
  fake (FND-21, FND-27).
- It states what the backend has today and what the mock defines first (O-2).

## Dependencies

- [I01-E01-001 — Record the project foundation decisions](../I01-E01-requirements-and-decisions/I01-E01-001-record-the-project-foundation-decisions.md)

## Sources and evidence

- [Project foundation: FND-1](../../../design/decisions/project-foundation.md#fnd-1--product-and-platforms)
- [Project foundation: FND-3](../../../design/decisions/project-foundation.md#fnd-3--backend-and-independence-from-it)
- [Project foundation: FND-5](../../../design/decisions/project-foundation.md#fnd-5--who-the-app-is-for)
- [Project foundation: FND-21](../../../design/decisions/project-foundation.md#fnd-21--how-the-backend-is-mocked)
- [Project foundation: FND-27](../../../design/decisions/project-foundation.md#fnd-27--outside-services-are-fakes-for-now)
- [Project foundation: FND-32](../../../design/decisions/project-foundation.md#fnd-32--supported-browsers-and-devices-for-now)
- [Project foundation: FND-33](../../../design/decisions/project-foundation.md#fnd-33--native-work-moves-to-the-release-initiative)
- [Project foundation: O-2](../../../design/decisions/project-foundation.md#o-2--the-backend-excludes-a-customer-facing-app-in-v0)
- [Project foundation: FND-44](../../../design/decisions/project-foundation.md#fnd-44--builders-proposals-approved-at-the-i01-gate)
- [System overview](../../../design/system/overview.md)

## Status history

- 2026-12-03 — Created as In Progress.
- 2026-12-03 — Done. The user approved the docs, mockups and backlog at the I01 stage gate (FND-34
  to FND-44); the doc checks pass. Its builder's calls are approved by FND-44.
