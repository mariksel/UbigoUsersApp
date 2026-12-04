# I02-E06-004 — Account, support and notifications screens

| Field | Value |
| --- | --- |
| ID | `I02-E06-004` |
| Parent | [I02-E06 — Read-only key screens](I02-E06-read-only-key-screens-backlog.md) |
| Status | Done |
| Priority | High |
| Evidence | Approved; Implemented |
| Created | 2026-12-03 |
| Last updated | 2026-12-04 |
| Completed | 2026-12-04 |

## Scope

Sign-in (phone number and SMS code), profile, the support chat and the notifications list behind
the bell.

## Acceptance criteria

- Sign-in shows the phone and code steps as in the mockups, with sending shown but inactive.
- Profile shows the customer, saved addresses, notification settings, help, sign out, delete
  account and the link to the demo page.
- The support chat shows a conversation with its messages and the composer, shown but inactive.
- The notifications list shows past notifications with the unread marker.

## Dependencies

- [I02-E03-004 — Core components](../I02-E03-app-shell-and-design-system/I02-E03-004-core-components.md)

## Sources and evidence

- [Project foundation: FND-50](../../../design/decisions/project-foundation.md#fnd-50--read-only-key-screens-in-the-foundations)
- [Mockups](../../../design/ui/mockups/README.md)
- [Module: account](../../../design/modules/account.md)
- [Module: support](../../../design/modules/support.md)
- [Module: notifications](../../../design/modules/notifications.md)

## Status history

- 2026-12-03 — Created as Proposed.
- 2026-12-03 — In Progress. The code is built: sign-in and the profile in `src/ui/account/`, the
  saved addresses in `src/ui/addresses/`, the chat in `src/ui/support/` and the notifications list
  in `src/ui/notifications/`. Not Done: the coordinator marks it Done after the full check for the
  I02 stage gate.
- 2026-12-04 — Done; I02 stage gate passed (FND-53).
