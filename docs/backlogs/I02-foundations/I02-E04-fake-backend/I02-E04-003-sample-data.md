# I02-E04-003 — Sample data

| Field | Value |
| --- | --- |
| ID | `I02-E04-003` |
| Parent | [I02-E04 — Fake backend](I02-E04-fake-backend-backlog.md) |
| Status | Done |
| Priority | High |
| Evidence | Approved; Implemented |
| Created | 2026-12-03 |
| Last updated | 2026-12-04 |
| Completed | 2026-12-04 |

## Scope

Sample restaurants in Tirana with pictures, cuisines, categories, opening hours, delivery fees and
times, seeded ratings, and menus with options and add-ons, all bundled with the app, and the demo
customer, as the fake-backend page lists them (P-4). They are the mockups' restaurants, fees and
pizza sizes (FND-44). The restaurants are in the code, not stored, and their names are
fictional. No food photos exist, so the pictures are placeholders.

## Acceptance criteria

- The restaurants are the mockups' eight: Pizzeria Vesa, Byrektore Lulja, Zgara e Agimit, Kodra
  Burger Co., Hana Sushi Bar, Bowl & Leaf, Kafe Drita and Mira Sweets (FND-44).
- Every food category has restaurants; opening hours differ, so some are closed at certain
  hours, and Zgara e Agimit declines every order.
- Each restaurant has the mockups' base delivery fee and a seeded rating, and every Pizzeria Vesa
  pizza has the mockups' three sizes (FND-37, FND-44).
- Prices are in ALL, and the pictures load offline.
- Restaurants and addresses lie on the synthetic map.
- No restaurant, driver or street name is a real business's.
- The demo customer has a saved address and one delivered order.

## Dependencies

- [I02-E04-001 — Fake storage engine](I02-E04-001-fake-storage-engine.md)

## Sources and evidence

- [Project foundation: FND-11](../../../design/decisions/project-foundation.md#fnd-11--launch-market)
- [Project foundation: P-4](../../../design/decisions/project-foundation.md#p-4--epics-of-the-first-two-initiatives)
- [Project foundation: FND-37](../../../design/decisions/project-foundation.md#fnd-37--public-restaurant-ratings)
- [Project foundation: FND-44](../../../design/decisions/project-foundation.md#fnd-44--builders-proposals-approved-at-the-i01-gate)
- [Requirements: Demo and fake backend](../../../design/requirements.md#demo-and-fake-backend)
- [Requirements: Discover restaurants](../../../design/requirements.md#discover-restaurants)
- [Fake backend: sample data](../../../design/integrations/fake-backend.md#sample-data)
- [Mockups](../../../design/ui/mockups/README.md)

## Status history

- 2026-12-03 — Created as Proposed.
- 2026-12-03 — In Progress. The code is built: the eight restaurants in
  `src/infrastructure/restaurants/sample-data/`, the demo customer and the past order. The menus
  beyond the mockups' are the builder's call, pending the I02 stage gate (fake-backend page). Not
  Done: the coordinator marks it Done once the full `npm run check` passes for the I02 stage gate.
- 2026-12-04 — Done; I02 stage gate passed (FND-53).
  The menus beyond the mockups' are approved as built.
