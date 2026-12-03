# I05-E01-001 — Plan this stage

| Field | Value |
| --- | --- |
| ID | `I05-E01-001` |
| Parent | [I05-E01 — Stage planning](I05-E01-stage-planning-backlog.md) |
| Status | Proposed |
| Priority | Normal |
| Evidence | Approved; Planned |
| Created | 2026-12-03 |
| Last updated | 2026-12-03 |
| Completed | Not completed |

## Scope

Plan the move to production with the user: Capacitor 9.0.0 (FND-31), the Android and iOS projects
for `io.ubigo.app` named "Ubigo", and all native work (FND-24, FND-33); the real providers for
maps, SMS, push and device location (FND-25, FND-27, FND-35); the other browsers and the minimum
Android and iOS versions (FND-32); and store release readiness. Building and running the iOS app
needs macOS with Xcode. Then write this stage's epics and items, ending with a stage gate.

## Acceptance criteria

- The user has chosen the real providers, and each choice is an FND record.
- The supported browsers and minimum Android and iOS versions are recorded.
- A macOS machine for the iOS build is arranged or recorded as a risk.
- The user has approved the stage's epics and items, created in the backlog and ending with a
  stage-gate epic.

## Dependencies

- [I04-E02-001 — I04 stage gate](../../I04-backend-integration/I04-E02-stage-gate/I04-E02-001-i04-stage-gate.md)

## Sources and evidence

- [Project foundation: FND-1](../../../design/decisions/project-foundation.md#fnd-1--product-and-platforms)
- [Project foundation: FND-24](../../../design/decisions/project-foundation.md#fnd-24--app-identity)
- [Project foundation: FND-25](../../../design/decisions/project-foundation.md#fnd-25--maps)
- [Project foundation: FND-27](../../../design/decisions/project-foundation.md#fnd-27--outside-services-are-fakes-for-now)
- [Project foundation: FND-31](../../../design/decisions/project-foundation.md#fnd-31--package-versions)
- [Project foundation: FND-32](../../../design/decisions/project-foundation.md#fnd-32--supported-browsers-and-devices-for-now)
- [Project foundation: FND-33](../../../design/decisions/project-foundation.md#fnd-33--native-work-moves-to-the-release-initiative)
- [Project foundation: FND-35](../../../design/decisions/project-foundation.md#fnd-35--real-providers-are-chosen-in-i05)
- [Project foundation: FND-28](../../../design/decisions/project-foundation.md#fnd-28--stage-gates)
- [Implementation roadmap](../../../design/roadmap/implementation-roadmap.md)

## Status history

- 2026-12-03 — Created as Proposed.
