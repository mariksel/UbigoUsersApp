# I02-E08-024 — Delivery instructions, leave at the door and the 18+ handover

| Field | Value |
| --- | --- |
| ID | `I02-E08-024` |
| Parent | [I02-E08 — Fakes for the extended features](I02-E08-fakes-for-the-extended-features-backlog.md) |
| Status | Done |
| Priority | High |
| Evidence | Approved; Implemented; Planned |
| Created | 2026-12-04 |
| Last updated | 2026-12-04 |
| Completed | 2026-12-04 |

## Scope

Extends the addresses and orders fakes with the driver's instructions and "leave at the door"
(FND-89), the 18+ confirmation and the ID check at handover (FND-87), and the driver marking the
delivery delivered (FND-91). Each saved address already holds optional instructions for the driver
(Approved (FND-44)).

Module: Addresses and Orders.

## Acceptance criteria

- Each saved address can hold free-text instructions for the driver, which go with the order
  (FND-89).
- The customer can choose "leave at the door" (FND-89).
- "Leave at the door" is refused, with its own failure code, when cash is to be collected or the
  order holds 18+ items (FND-89, FND-87).
- An order with 18+ items needs the customer's confirmation of being 18 or over (FND-87).
- The driver checks ID at handover; without it, the 18+ items are not handed over (FND-87). In the
  fake, a developer control makes the check fail.
- The driver marks the delivery delivered; there is no PIN and no delivery photo, also for "leave
  at the door" (FND-91).
- Leave at the door is chosen per order at checkout, defaulting to the address's last choice
  (FND-100, U176).
- 18+ items not handed over for want of ID are taken off the order: refunded on a card, not
  collected on cash; the driver takes them back (FND-100, U176).
- Where the address's last choice is kept is not decided, so it stays out of this item until the
  user decides it; it is on the open decisions page.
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

- [I02-E08-002 — Shops catalogue: kinds, packs, 18+, over the counter, dietary tags and price levels](I02-E08-002-shops-catalogue.md)
- [I02-E08-011 — Checkout quote and placing with the new price parts](I02-E08-011-checkout-quote-and-placing-with-the-new-price-parts.md)
- [I02-E04-006 — Addresses and location fake](../I02-E04-fake-backend/I02-E04-006-addresses-and-location-fake.md)

## Sources and evidence

- [Project foundation: FND-87](../../../design/decisions/project-foundation.md#fnd-87--age-restricted-products)
- [Project foundation: FND-89](../../../design/decisions/project-foundation.md#fnd-89--delivery-instructions-and-leave-at-the-door)
- [Project foundation: FND-91](../../../design/decisions/project-foundation.md#fnd-91--the-driver-marks-a-delivery-delivered)
- [Project foundation: FND-44](../../../design/decisions/project-foundation.md#fnd-44--builders-proposals-approved-at-the-i01-gate)
- [Module: Addresses](../../../design/modules/addresses.md)
- [Module: Orders](../../../design/modules/orders.md)
- [Fake backend](../../../design/integrations/fake-backend.md)
- [Project foundation: FND-100](../../../design/decisions/project-foundation.md#fnd-100--rules-the-extended-features-need)

## Status history

- 2026-12-04 — Created as Proposed.
- 2026-12-04 — In Progress. Its fake was built in the first wave of I02-E08, as the module and
  fake-backend pages describe; the questions it needed answered were settled by FND-100, and its
  criteria now state the answers. Joining it to the other fakes is being finished.
- 2026-12-04 — Still In Progress. Missing: no test covers the money after a failed ID check, the
  refund on a card order and the lower cash due on a cash order.
- 2026-12-04 — Still In Progress. Closed: tests for the money after a failed ID check, the 18+
  items refunded on a card order and the cash due lower on a cash order.
- 2026-12-04 — Still In Progress. An approved 18+ substitute is ID-checked at handover like any
  18+ line, and an 18+ substitute is offered only to a customer who confirmed their age (U230),
  with tests.
- 2026-12-04 — Done. Every criterion that needs no screen holds: tests cover the money after a
  failed ID check, refunded on a card order and off the cash due on a cash order, and 18+
  substitutes follow U230. Where leave at the door is remembered was since settled by U209, each
  saved address's last choice, and is built. The screens are I03-E06-003 (the age confirmation),
  I03-E24-004, I03-E28-002 (instructions) and I03-E28-003 (leave at the door). From a clean
  `npm ci` under Node 22.21.0 (npm 10.9.4), the full `npm run check` passes in 413 s: 4,905 unit
  tests in 287 files, coverage 99.09% of statements, 96.17% of branches, 99.38% of functions and
  99.08% of lines, no architecture violation in 1,094 modules, and 110 end-to-end tests passing in
  the installed Chrome, 25 skipped by viewport design; committed locally as `172c8bb`.
