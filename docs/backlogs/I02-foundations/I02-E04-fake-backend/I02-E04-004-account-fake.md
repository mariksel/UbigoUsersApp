# I02-E04-004 — Account fake with the SMS code on screen

| Field | Value |
| --- | --- |
| ID | `I02-E04-004` |
| Parent | [I02-E04 — Fake backend](I02-E04-fake-backend-backlog.md) |
| Status | Done |
| Priority | High |
| Evidence | Approved; Implemented |
| Created | 2026-12-03 |
| Last updated | 2026-12-04 |
| Completed | 2026-12-04 |

## Scope

The account port and its fake: send and verify a one-time code, create the account on first
sign-in, session, profile, sign out, and delete. The fake shows the code on screen in a banner
(FND-9, FND-27).

## Acceptance criteria

- The code is shown on screen, and a wrong or expired code is refused.
- Code timing and lockout follow the account module page.
- The session survives a restart; delete removes the account's data.

## Dependencies

- [I02-E04-001 — Fake storage engine](I02-E04-001-fake-storage-engine.md)
- [I02-E02-003 — Phone numbers and Albanian cities](../I02-E02-architecture-skeleton/I02-E02-003-phone-numbers-and-albanian-cities.md)

## Sources and evidence

- [Project foundation: FND-9](../../../design/decisions/project-foundation.md#fnd-9--sign-up-and-sign-in-method)
- [Project foundation: FND-27](../../../design/decisions/project-foundation.md#fnd-27--outside-services-are-fakes-for-now)
- [Project foundation: FND-30](../../../design/decisions/project-foundation.md#fnd-30--fake-backend-state-is-kept-on-the-device)
- [Requirements: Sign-in and account](../../../design/requirements.md#sign-in-and-account)
- [Module: account](../../../design/modules/account.md)

## Status history

- 2026-12-03 — Created as Proposed.
- 2026-12-03 — In Progress. The code is built: `FakeAuthApi`, `FakeProfileApi`, `FakeSmsInbox` and
  `IndexedDbSessionStore` in `src/infrastructure/account/`. Not Done: the coordinator marks it Done
  once the full `npm run check` passes for the I02 stage gate.
- 2026-12-04 — Done; I02 stage gate passed (FND-53).
