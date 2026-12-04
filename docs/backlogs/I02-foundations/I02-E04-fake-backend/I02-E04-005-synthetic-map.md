# I02-E04-005 — Synthetic map

| Field | Value |
| --- | --- |
| ID | `I02-E04-005` |
| Parent | [I02-E04 — Fake backend](I02-E04-fake-backend-backlog.md) |
| Status | Done |
| Priority | High |
| Evidence | Approved; Implemented |
| Created | 2026-12-03 |
| Last updated | 2026-12-04 |
| Completed | 2026-12-04 |

## Scope

The maps port with its synthetic adapter: a map model of the delivery area on System's
`GeoPoint` positions, routes along the synthetic streets, and the map component that draws it
(FND-25).

## Acceptance criteria

- Positions are inside the synthetic area and convert to and from screen points.
- Features use only the port, so a real provider can replace it (FND-25).

## Dependencies

- [I02-E02-002 — System module basics](../I02-E02-architecture-skeleton/I02-E02-002-system-module-basics.md)

## Sources and evidence

- [Project foundation: FND-25](../../../design/decisions/project-foundation.md#fnd-25--maps)
- [Project foundation: FND-27](../../../design/decisions/project-foundation.md#fnd-27--outside-services-are-fakes-for-now)
- [Requirements: Delivery address](../../../design/requirements.md#delivery-address)
- [Requirements: Order tracking](../../../design/requirements.md#order-tracking)
- [Module: maps](../../../design/modules/maps.md)

## Status history

- 2026-12-03 — Created as Proposed.
- 2026-12-03 — In Progress. The code is built: `SyntheticMapProvider` in `src/infrastructure/maps/`
  and `SyntheticMapView` in `src/ui/maps/`, with real Tirana street names (FND-48). Not Done: the
  coordinator marks it Done once the full `npm run check` passes for the I02 stage gate.
- 2026-12-04 — Done; I02 stage gate passed (FND-53).
