# I02-E08-006 — Promotions engine

| Field | Value |
| --- | --- |
| ID | `I02-E08-006` |
| Parent | [I02-E08 — Fakes for the extended features](I02-E08-fakes-for-the-extended-features-backlog.md) |
| Status | Done |
| Priority | High |
| Evidence | Approved; Implemented; Planned |
| Created | 2026-12-04 |
| Last updated | 2026-12-04 |
| Completed | 2026-12-04 |

## Scope

A port and fake for promotions, and the engine that applies them to a quote (FND-65, FND-70,
FND-71): every kind FND-65 approves, member-only deals (FND-78), cashback and rewards paid as
credits (FND-66), and what FND-72 shows to the customer. Each kind's amounts are data, set by the
sample data; how each kind works beyond the decision records is settled with the user, as FND-65
says.

Module: Promotions, a new module approved in FND-99 (I02-E08-001).

## Acceptance criteria

- The engine supports every kind FND-65 approves: promo codes typed at checkout; restaurant deals
  shown on the restaurant's card and menu; free or cheaper delivery; an automatic first-order
  offer; spend-X-save-Y discounts; time-limited campaigns, platform-wide or by category or time of
  day; combo and bundle deals set by a restaurant; and loyalty stamps per restaurant, where every
  Nth order earns a reward (FND-65).
- Member-only deals apply only while the customer is a member (FND-78).
- Restaurant deals, combos, free or cheaper delivery and the other automatic promotions apply
  together on their own; on top of them, at most one promo code per order (FND-70).
- A promo code can carry any of: start and end dates; a total number of uses and a number of uses
  per customer; a minimum food total; where it applies (certain restaurants, categories or cities,
  or the delivery fee only); and who can use it (new customers only, or specific customers it was
  sent to). Each condition is checked, and a refused code names the condition that stops it, each
  with its own failure code (FND-71).
- Credits are a way of paying, not a promotion, and can be used with any promotion (FND-70).
- Cashback exists only when a promotion offers it, at that promotion's own rate, and is granted as
  credits on delivered orders; rewards from campaigns and loyalty stamps can be granted as credits
  (FND-66).
- The port serves what FND-72 shows: badges for restaurant cards and menu items, banners for the
  top of Home, the Offers page's current deals and campaigns with the customer's own codes and
  stamps, and the wallet's saved promo codes and loyalty stamps per restaurant (FND-72).
- Each first-order campaign defines its own reward: free delivery, a percentage off the food or a
  fixed amount (FND-100, U164).
- Each restaurant sets how many orders earn its loyalty reward and what it is (a free dish or
  credits); a stamp is earned when an order from it is delivered, and stamps do not expire; a
  free-dish reward is offered at checkout as "Add your free dish" at 0 ALL and is valid for 30 days
  after it is earned (FND-100, U165, U189).
- Promotions apply in order: item-level deals, then order-level deals, then the promo code on what
  is left; the food total never goes below zero, and delivery discounts only lower the delivery fee
  (FND-100, U166).
- Codes reach the wallet by being typed in the wallet or at checkout, or by Ubigo adding them; a
  declined or cancelled order's code use is given back; codes match regardless of case and
  surrounding spaces, and a promotion's category is the restaurant's main cuisine (FND-100, U167,
  U190).
- Cashback is a percentage of the food total after promotions, added as credits on delivery;
  percentage promotions and cashback are rounded to the nearest 10 ALL, a half rounding up
  (FND-100, U168, U187).
- In a combined delivery, a code or deal limited to certain restaurants applies only to those
  restaurants' items (FND-100, U188).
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
- [I02-E08-002 — Shops catalogue: kinds, packs, 18+, over the counter, dietary tags and price levels](I02-E08-002-shops-catalogue.md)
- [I02-E08-007 — Credits ledger](I02-E08-007-credits-ledger.md)
- [I02-E08-009 — Membership](I02-E08-009-membership.md)

## Sources and evidence

- [Project foundation: FND-65](../../../design/decisions/project-foundation.md#fnd-65--kinds-of-promotions-and-earned-credits)
- [Project foundation: FND-66](../../../design/decisions/project-foundation.md#fnd-66--how-credits-are-earned)
- [Project foundation: FND-70](../../../design/decisions/project-foundation.md#fnd-70--combining-promotions)
- [Project foundation: FND-71](../../../design/decisions/project-foundation.md#fnd-71--promo-code-conditions)
- [Project foundation: FND-72](../../../design/decisions/project-foundation.md#fnd-72--where-promotions-are-shown)
- [Project foundation: FND-78](../../../design/decisions/project-foundation.md#fnd-78--paid-membership)
- [Project foundation: FND-99](../../../design/decisions/project-foundation.md#fnd-99--module-map-for-the-extended-features)
- [Module: Promotions](../../../design/modules/promotions.md)
- [Fake backend](../../../design/integrations/fake-backend.md)
- [Project foundation: FND-100](../../../design/decisions/project-foundation.md#fnd-100--rules-the-extended-features-need)

## Status history

- 2026-12-04 — Created as Proposed.
- 2026-12-04 — Scope updated for FND-99.
- 2026-12-04 — In Progress. Its fake was built in the first wave of I02-E08, as the module and
  fake-backend pages describe; the questions it needed answered were settled by FND-100, and its
  criteria now state the answers. Joining it to the other fakes is being finished.
- 2026-12-04 — Still In Progress. Missing: a campaign's reward paid as credits is never granted;
  only stamp cards grant credits.
- 2026-12-04 — Still In Progress, its gap closed in wave 5: a campaign or other automatic
  promotion whose reward is credits grants them on delivery, as cashback is, the builder's
  reading of FND-66 (Proposed). Waiting for the full check.
- 2026-12-04 — Done. Every criterion that needs no screen holds: a campaign's credits reward is
  granted on delivery, as cashback is (a builder's call of U227), with tests in
  `order-seams.spec.ts`. The screens are I03-E19-002 (badges and Home banners), I03-E19-005 ("Add
  your free dish"), I03-E19-006 (the Offers page) and I03-E20-003 (the wallet). From a clean
  `npm ci` under Node 22.21.0 (npm 10.9.4), the full `npm run check` passes in 413 s: 4,905 unit
  tests in 287 files, coverage 99.09% of statements, 96.17% of branches, 99.38% of functions and
  99.08% of lines, no architecture violation in 1,094 modules, and 110 end-to-end tests passing in
  the installed Chrome, 25 skipped by viewport design; committed locally as `172c8bb`.
