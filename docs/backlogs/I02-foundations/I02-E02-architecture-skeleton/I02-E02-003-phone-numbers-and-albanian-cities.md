# I02-E02-003 — Phone numbers and Albanian cities

| Field | Value |
| --- | --- |
| ID | `I02-E02-003` |
| Parent | [I02-E02 — Architecture skeleton](I02-E02-architecture-skeleton-backlog.md) |
| Status | Done |
| Priority | High |
| Evidence | Approved; Implemented |
| Created | 2026-12-03 |
| Last updated | 2026-12-04 |
| Completed | 2026-12-04 |

## Scope

Albanian phone numbers with the +355 prefix, and the 16 cities the backend accepts, in the system
module (FND-9, FND-11).

## Acceptance criteria

- A valid Albanian number is accepted and kept with +355; others are refused with a typed error.
- The city list matches the 16 cities on the requirements page.

## Dependencies

- [I02-E02-002 — System module basics](I02-E02-002-system-module-basics.md)

## Sources and evidence

- [Project foundation: FND-9](../../../design/decisions/project-foundation.md#fnd-9--sign-up-and-sign-in-method)
- [Project foundation: FND-11](../../../design/decisions/project-foundation.md#fnd-11--launch-market)
- [Requirements: Sign-in and account](../../../design/requirements.md#sign-in-and-account)
- [Requirements: Delivery address](../../../design/requirements.md#delivery-address)
- [Module: system](../../../design/modules/system.md)

## Status history

- 2026-12-03 — Created as Proposed.
- 2026-12-03 — In Progress. Work started today, before I02-E02-002 was Done.
- 2026-12-04 — Done; I02 stage gate passed (FND-53).
