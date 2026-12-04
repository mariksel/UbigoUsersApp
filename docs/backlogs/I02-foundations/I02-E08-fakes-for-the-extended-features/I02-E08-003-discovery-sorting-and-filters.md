# I02-E08-003 — Discovery sorting and filters

| Field | Value |
| --- | --- |
| ID | `I02-E08-003` |
| Parent | [I02-E08 — Fakes for the extended features](I02-E08-fakes-for-the-extended-features-backlog.md) |
| Status | Done |
| Priority | High |
| Evidence | Approved; Implemented; Planned |
| Created | 2026-12-04 |
| Last updated | 2026-12-04 |
| Completed | 2026-12-04 |

## Scope

The discovery and search calls of the restaurants fake take the sort orders and filters of FND-83,
which the restaurant lists use in I03. The answers depend on promotions (I02-E08-006) and
membership (I02-E08-009), so a place listed as having free delivery or offers is charged that way
at checkout.

Module: Restaurants.

## Acceptance criteria

- A list can be sorted by recommended, delivery time, rating, delivery fee or distance (FND-83).
- The quick filters are open now, free delivery, has offers, rating 4.5 and above, under 30
  minutes, and member deals (FND-83).
- A list can be filtered by price level, one to three, and by the dietary options vegetarian,
  vegan, gluten-free and halal (FND-83). The price filter takes several levels at once, and a
  restaurant passes when its level is any of them (U218); shops have no price level, so with the
  price filter on only restaurants show (U219).
- "Free delivery", "has offers" and "member deals" give the same answer the quote would give the
  customer for that place.
- Recommended, the default, lists open places first, then ranks them by their stars minus 0.5 for
  each kilometre of distance, an unrated place counting as 4.0 stars; places with offers keep their
  position and show a badge (FND-100, U180, U198).
- Several filters together show only places that match all of them; a place passes "under 30
  minutes" when the fastest end of its delivery-time range is under 30 minutes; "free delivery"
  shows members the places free for them through the membership as well; a dietary filter shows a
  place with at least 3 dishes or products carrying that tag, and highlights them on its page
  (FND-100, U181, U182, U183, U184).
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
- [I02-E08-006 — Promotions engine](I02-E08-006-promotions-engine.md)
- [I02-E08-009 — Membership](I02-E08-009-membership.md)

## Sources and evidence

- [Project foundation: FND-83](../../../design/decisions/project-foundation.md#fnd-83--filters-and-sorting)
- [Project foundation: FND-78](../../../design/decisions/project-foundation.md#fnd-78--paid-membership)
- [Module: Restaurants](../../../design/modules/restaurants.md)
- [Fake backend](../../../design/integrations/fake-backend.md)
- [Project foundation: FND-100](../../../design/decisions/project-foundation.md#fnd-100--rules-the-extended-features-need)

## Status history

- 2026-12-04 — Created as Proposed.
- 2026-12-04 — In Progress. Its fake was built in the first wave of I02-E08, as the module and
  fake-backend pages describe; the questions it needed answered were settled by FND-100, and its
  criteria now state the answers. Joining it to the other fakes is being finished.
- 2026-12-04 — Still In Progress. Missing: the offer summary is worked out per place, not for the
  customer, so a first-order offer marks every place as having offers whatever the minimums; no
  test compares a summary with a quote.
- 2026-12-04 — Still In Progress, its gaps closed in wave 5: each listing's offer summary is
  summed up for the signed-in customer from each place's offers, so the first-order offer
  counts for a new customer only and a member-only deal as an offer for a member only; a test
  compares the summaries with checkout quotes. The price filter takes several levels (U218),
  and shops, with no price level, never pass it (U219). Waiting for the full check.
- 2026-12-04 — Done. Every criterion that needs no screen holds: each listing's offer summary is
  summed up for the signed-in customer, within the builder's calls of U227, and
  `offer-summary-quote.spec.ts` compares the summaries with checkout quotes; the price filter takes
  several levels (U218), and shops never pass it (U219). The screens are I03-E25-002 (the offers
  badge, places keeping their position) and I03-E25-004 (the dietary dishes highlighted on the
  place's page). From a clean `npm ci` under Node 22.21.0 (npm 10.9.4), the full `npm run check`
  passes in 413 s: 4,905 unit tests in 287 files, coverage 99.09% of statements, 96.17% of
  branches, 99.38% of functions and 99.08% of lines, no architecture violation in 1,094 modules,
  and 110 end-to-end tests passing in the installed Chrome, 25 skipped by viewport design;
  committed locally as `172c8bb`.
