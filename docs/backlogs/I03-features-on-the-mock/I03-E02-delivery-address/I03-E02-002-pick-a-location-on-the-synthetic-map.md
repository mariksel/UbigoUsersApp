# I03-E02-002 — Pick a location on the synthetic map

| Field | Value |
| --- | --- |
| ID | `I03-E02-002` |
| Parent | [I03-E02 — Delivery address](I03-E02-delivery-address-backlog.md) |
| Status | Proposed |
| Priority | High |
| Evidence | Approved; Planned |
| Created | 2026-12-03 |
| Last updated | 2026-12-03 |
| Completed | Not completed |

## Scope

Set the address from the fake device location or by placing a pin on the synthetic map, refused
outside the 16 cities (FND-11, FND-25, FND-27).

## Acceptance criteria

- The fake device location places the pin.
- Moving the pin sets the position; a position outside the 16 cities is refused.

## Dependencies

- [I03-E02-001 — Design the delivery address screens](I03-E02-001-design-the-delivery-address-screens.md)
- [I02-E04-006 — Addresses and location fake](../../I02-foundations/I02-E04-fake-backend/I02-E04-006-addresses-and-location-fake.md)

## Sources and evidence

- [Project foundation: FND-11](../../../design/decisions/project-foundation.md#fnd-11--launch-market)
- [Project foundation: FND-25](../../../design/decisions/project-foundation.md#fnd-25--maps)
- [Project foundation: FND-27](../../../design/decisions/project-foundation.md#fnd-27--outside-services-are-fakes-for-now)
- [Requirements: Delivery address](../../../design/requirements.md#delivery-address)

## Status history

- 2026-12-03 — Created as Proposed.
