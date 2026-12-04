# I02-E04-006 — Addresses and location fake

| Field | Value |
| --- | --- |
| ID | `I02-E04-006` |
| Parent | [I02-E04 — Fake backend](I02-E04-fake-backend-backlog.md) |
| Status | Done |
| Priority | High |
| Evidence | Approved; Implemented |
| Created | 2026-12-03 |
| Last updated | 2026-12-04 |
| Completed | 2026-12-04 |

## Scope

The addresses port and its fake (save, list, edit, delete, current address), and the device
location port whose fake returns a position picked on the synthetic map (FND-25, FND-27).

## Acceptance criteria

- Saved addresses survive a restart (FND-30).
- A position outside the 16 cities is refused.
- The location fake returns the picked position.

## Dependencies

- [I02-E04-001 — Fake storage engine](I02-E04-001-fake-storage-engine.md)
- [I02-E04-005 — Synthetic map](I02-E04-005-synthetic-map.md)
- [I02-E02-003 — Phone numbers and Albanian cities](../I02-E02-architecture-skeleton/I02-E02-003-phone-numbers-and-albanian-cities.md)

## Sources and evidence

- [Project foundation: FND-11](../../../design/decisions/project-foundation.md#fnd-11--launch-market)
- [Project foundation: FND-25](../../../design/decisions/project-foundation.md#fnd-25--maps)
- [Project foundation: FND-27](../../../design/decisions/project-foundation.md#fnd-27--outside-services-are-fakes-for-now)
- [Requirements: Delivery address](../../../design/requirements.md#delivery-address)
- [Module: addresses](../../../design/modules/addresses.md)

## Status history

- 2026-12-03 — Created as Proposed.
- 2026-12-03 — In Progress. The code is built: `FakeAddressesApi`, `IndexedDbCurrentAddressStore`
  and `FakeDeviceLocation` in `src/infrastructure/addresses/`. Not Done: the coordinator marks it
  Done once the full `npm run check` passes for the I02 stage gate.
- 2026-12-04 — Done; I02 stage gate passed (FND-53).
