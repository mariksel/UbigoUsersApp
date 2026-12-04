# I03-E11-001 — Design the notifications screens

| Field | Value |
| --- | --- |
| ID | `I03-E11-001` |
| Parent | [I03-E11 — Notifications](I03-E11-notifications-backlog.md) |
| Status | Proposed |
| Priority | High |
| Evidence | Approved; Planned |
| Created | 2026-12-03 |
| Last updated | 2026-12-04 |
| Completed | Not completed |

## Scope

Design the notifications screens on phone and tablet from the design system, including the
notifications list behind the home bell with its unread marker (FND-40). Screens not covered by
the key mockups are designed inside the epic (FND-23).

## Acceptance criteria

- Every screen and state the notifications requirements need, including loading, empty and error
  states, has a phone and a tablet mockup (FND-54).
- The mockups use only the design system's tokens and components and meet WCAG 2.2 AA
  (REQ-PLAT-13).
- The mockups show an in-app banner and a notifications list entry for each of these events: the
  sold-out prompt, a restaurant's part declined, ready for pickup, a scheduled order accepted and a
  driver message; a problem report's outcome or refund, credits received and credits expiring (30
  and 7 days before); the trial ending in 2 days, a renewal charged and a renewal refused; and a
  friend joining a group order and the host placing it (FND-100, answering U192).
- The notification settings mockup adds two switches, Money and membership and Group orders; order
  and driver events follow the existing order-updates setting (FND-100, answering U193).
- The user has approved the mockups, and the approval is recorded here.

## Dependencies

- [I02-E09-001 — Second I02 stage gate](../../I02-foundations/I02-E09-second-stage-gate/I02-E09-001-second-i02-stage-gate.md)
- [I02-E05-001 — I02 stage gate](../../I02-foundations/I02-E05-stage-gate/I02-E05-001-i02-stage-gate.md)
- [I01-E03-002 — Key screen mockups on phone and tablet](../../I01-design-and-requirements/I01-E03-visual-design/I01-E03-002-key-screen-mockups-on-phone-and-tablet.md)

## Sources and evidence

- [Project foundation: FND-23](../../../design/decisions/project-foundation.md#fnd-23--visual-design-in-the-design-initiative)
- [Project foundation: FND-27](../../../design/decisions/project-foundation.md#fnd-27--outside-services-are-fakes-for-now)
- [Project foundation: FND-40](../../../design/decisions/project-foundation.md#fnd-40--notifications-list)
- [Project foundation: FND-54](../../../design/decisions/project-foundation.md#fnd-54--the-finished-app-has-more-features-all-production-ready)
- [Project foundation: FND-59](../../../design/decisions/project-foundation.md#fnd-59--one-restaurant-declining-does-not-stop-the-others)
- [Project foundation: FND-64](../../../design/decisions/project-foundation.md#fnd-64--up-to-five-orders-in-progress-at-once)
- [Project foundation: FND-74](../../../design/decisions/project-foundation.md#fnd-74--pickup)
- [Project foundation: FND-77](../../../design/decisions/project-foundation.md#fnd-77--sold-out-items-after-ordering)
- [Project foundation: FND-90](../../../design/decisions/project-foundation.md#fnd-90--chatting-with-the-driver)
- [Project foundation: FND-100](../../../design/decisions/project-foundation.md#fnd-100--rules-the-extended-features-need)
- [Requirements: Notifications](../../../design/requirements.md#notifications)
- [UI shell and layout](../../../design/ui/README.md)
- [Requirements: Platforms and layout](../../../design/requirements.md#platforms-and-layout)

## Status history

- 2026-12-03 — Created as Proposed.
- 2026-12-04 — Scope updated for FND-54, FND-59, FND-64, FND-74, FND-77 and FND-90 (FND-98).
- 2026-12-04 — Questions answered by FND-100 (U192, U193); criteria updated.
