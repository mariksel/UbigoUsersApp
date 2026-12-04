# I02-E06-001 — Discovery and menu screens

| Field | Value |
| --- | --- |
| ID | `I02-E06-001` |
| Parent | [I02-E06 — Read-only key screens](I02-E06-read-only-key-screens-backlog.md) |
| Status | Done |
| Priority | High |
| Evidence | Approved; Implemented |
| Created | 2026-12-03 |
| Last updated | 2026-12-04 |
| Completed | 2026-12-04 |

## Scope

Home (current address, categories, restaurant cards), search, the restaurant page with its menu,
the item options sheet and the address picker with the map, on live fake data.

## Acceptance criteria

- Home lists the fake restaurants for the current address with fee, time, rating and open or
  closed, as in the home mockup.
- Search finds restaurants and dishes; categories filter the list.
- The restaurant page shows the menu; an item opens the options sheet with sizes, options and
  add-ons and the price, with the add button shown but inactive.
- The address picker shows the synthetic map with the pin and the found street.
- Phone and tablet layouts match the approved mockups.

## Dependencies

- [I02-E03-004 — Core components](../I02-E03-app-shell-and-design-system/I02-E03-004-core-components.md)

## Sources and evidence

- [Project foundation: FND-50](../../../design/decisions/project-foundation.md#fnd-50--read-only-key-screens-in-the-foundations)
- [Mockups](../../../design/ui/mockups/README.md)
- [Module: restaurants](../../../design/modules/restaurants.md)
- [Module: addresses](../../../design/modules/addresses.md)

## Status history

- 2026-12-03 — Created as Proposed.
- 2026-12-03 — In Progress. The code is built: `src/ui/restaurants/` (Home, search, the restaurant
  page, the item sheet) and the address picker in `src/ui/addresses/`. Not Done: the coordinator
  marks it Done after the full check for the I02 stage gate.
- 2026-12-04 — Done; I02 stage gate passed (FND-53).
