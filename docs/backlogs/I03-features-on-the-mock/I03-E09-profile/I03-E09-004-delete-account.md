# I03-E09-004 — Delete account

| Field | Value |
| --- | --- |
| ID | `I03-E09-004` |
| Parent | [I03-E09 — Profile](I03-E09-profile-backlog.md) |
| Status | Proposed |
| Priority | High |
| Evidence | Approved; Planned |
| Created | 2026-12-03 |
| Last updated | 2026-12-03 |
| Completed | Not completed |

## Scope

Delete the account after confirming: sign out and remove the profile, addresses and chat from the
device; refused while an order is active.

## Acceptance criteria

- Deleting asks to confirm, then signs out and removes the customer's data.
- Deleting is refused while an order is active.

## Dependencies

- [I03-E09-002 — Account details](I03-E09-002-account-details.md)
- [I02-E04-004 — Account fake with the SMS code on screen](../../I02-foundations/I02-E04-fake-backend/I02-E04-004-account-fake.md)

## Sources and evidence

- [Project foundation: FND-7](../../../design/decisions/project-foundation.md#fnd-7--first-release-scope)
- [Project foundation: FND-30](../../../design/decisions/project-foundation.md#fnd-30--fake-backend-state-is-kept-on-the-device)
- [Requirements: Profile](../../../design/requirements.md#profile)

## Status history

- 2026-12-03 — Created as Proposed.
