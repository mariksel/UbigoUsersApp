# I02-E08-002 — Shops catalogue: kinds, packs, 18+, over the counter, dietary tags and price levels

| Field | Value |
| --- | --- |
| ID | `I02-E08-002` |
| Parent | [I02-E08 — Fakes for the extended features](I02-E08-fakes-for-the-extended-features-backlog.md) |
| Status | Done |
| Priority | High |
| Evidence | Approved; Implemented; Planned |
| Created | 2026-12-04 |
| Last updated | 2026-12-04 |
| Completed | 2026-12-04 |

## Scope

Extends the restaurants port and fake from restaurants to any kind of shop (FND-86): each place has
a kind; a shop's products are browsed like a menu; goods normally sold by weight are fixed packs
(FND-88); alcohol and tobacco are 18+ (FND-87); pharmacies sell over-the-counter products only
(FND-87); dishes carry dietary tags (FND-84); and restaurants carry a price level (FND-83). Sorting
and filtering are I02-E08-003. Other ways shops differ from restaurants are left to be settled, as
FND-86 says.

Module: Restaurants.

## Acceptance criteria

- Every restaurant and shop has a kind: a restaurant, or a shop such as a grocery, a pharmacy, a
  florist or an electronics shop (FND-86).
- A shop's products are served by the same calls as a restaurant's menu, so the cart, checkout and
  combined deliveries can treat a shop as a restaurant (FND-86).
- A product normally sold by weight is listed only as a fixed pack at a fixed price, such as
  "Apples, 1 kg bag"; no product is priced by weight, and no price changes after ordering (FND-88).
- Alcohol and tobacco products are marked 18+, and the mark comes with the item wherever it is
  served: menu, quote and order (FND-87).
- A pharmacy lists over-the-counter products only; no prescription medicine is listed (FND-87).
- A dish can carry the dietary tags vegetarian, vegan, gluten-free, halal and spicy; there are no
  allergen lists (FND-84).
- Each restaurant is tagged with a price level from one to three (FND-83).
- Shops work like restaurants: they accept or decline orders, keep opening hours, follow the same
  delivery fee rules, are rated and publicly reviewed, and their products can have options, a price
  level and dietary tags where relevant; search finds shop products, and kinds of shop appear as
  categories (FND-100, U179).
- The list of shop kinds (restaurant, grocery, pharmacy, florist, electronics, Ubigo) is the
  builder's call, Proposed until the second I02 stage gate.
- Its state is kept in the fake backend's IndexedDB stores, registered with System, so it survives
  a restart, and reset demo data restores its sample data (FND-30).
- Every call honours System's "fail the next call" switch, and every refusal is a typed failure
  with a dotted code under the module's prefix, as FND-49 names them.
- Its rules read the time from the `Clock` port and randomness from `RandomSource`; unit tests with
  a manual clock cover every rule and every refusal named here.
- The architecture check passes: no import that the module graph does not show, fakes included.
- The module page and the fake-backend page describe the port, the rules and the failure codes as
  built.

## Dependencies

- [I02-E08-001 — Modules and graph edges for the extended features](I02-E08-001-modules-and-graph-edges-for-the-extended-features.md)
- [I02-E04-007 — Restaurants and menus fake](../I02-E04-fake-backend/I02-E04-007-restaurants-and-menus-fake.md)

## Sources and evidence

- [Project foundation: FND-83](../../../design/decisions/project-foundation.md#fnd-83--filters-and-sorting)
- [Project foundation: FND-84](../../../design/decisions/project-foundation.md#fnd-84--dietary-tags-on-dishes)
- [Project foundation: FND-86](../../../design/decisions/project-foundation.md#fnd-86--a-marketplace-of-any-kind-of-shop)
- [Project foundation: FND-87](../../../design/decisions/project-foundation.md#fnd-87--age-restricted-products)
- [Project foundation: FND-88](../../../design/decisions/project-foundation.md#fnd-88--weighed-goods-only-as-fixed-packs)
- [Module: Restaurants](../../../design/modules/restaurants.md)
- [Fake backend](../../../design/integrations/fake-backend.md)
- [Project foundation: FND-100](../../../design/decisions/project-foundation.md#fnd-100--rules-the-extended-features-need)

## Status history

- 2026-12-04 — Created as Proposed.
- 2026-12-04 — In Progress. Its fake was built in the first wave of I02-E08, as the module and
  fake-backend pages describe; the questions it needed answered were settled by FND-100, and its
  criteria now state the answers. Joining it to the other fakes is being finished.
- 2026-12-04 — Still In Progress. Missing: the 18+ mark does not come with the item on the quote's
  or the order's lines, only on the menu. Showing it there is added to I03-E24-004.
- 2026-12-04 — Still In Progress. Closed: quote and order lines carry the item's 18+ mark
  (`isAgeRestricted`), stored with the order; the `orders` store moves to schema 2 and
  `delivery-parts` to schema 3, older lines marked from the sample menus, with tests.
- 2026-12-04 — Still In Progress. An approved sold-out substitute carries its own menu item's
  18+ mark (U228), kept on the prompt (`order-extras` schema 3, with a migration), with tests.
- 2026-12-04 — Done. Every criterion that needs no screen holds: quote, order and substitute lines
  carry the 18+ mark, kept with the order, with migrations and tests; shops have no price level
  (U219). The list of shop kinds stays the builder's call, for approval at I02-E09. The screens are
  I03-E03-003 (search finds shop products), I03-E03-004 (kinds of shop as categories), I03-E24-002
  (shops and their products) and I03-E24-004 (the 18+ mark). From a clean `npm ci` under Node
  22.21.0 (npm 10.9.4), the full `npm run check` passes in 413 s: 4,905 unit tests in 287 files,
  coverage 99.09% of statements, 96.17% of branches, 99.38% of functions and 99.08% of lines, no
  architecture violation in 1,094 modules, and 110 end-to-end tests passing in the installed
  Chrome, 25 skipped by viewport design; committed locally as `172c8bb`.
