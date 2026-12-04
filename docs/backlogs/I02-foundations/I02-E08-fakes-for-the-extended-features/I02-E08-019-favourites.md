# I02-E08-019 — Favourites

| Field | Value |
| --- | --- |
| ID | `I02-E08-019` |
| Parent | [I02-E08 — Fakes for the extended features](I02-E08-fakes-for-the-extended-features-backlog.md) |
| Status | Done |
| Priority | High |
| Evidence | Approved; Implemented; Planned |
| Created | 2026-12-04 |
| Last updated | 2026-12-04 |
| Completed | 2026-12-04 |

## Scope

A port and fake for favourite restaurants and dishes (FND-76), which the profile's list and the row
on Home show.

Module: Favourites, a new module approved in FND-99 (I02-E08-001), which Restaurants uses.

## Acceptance criteria

- A customer can mark and unmark restaurants and dishes as favourites (FND-76).
- The port lists the favourites for the profile list and the Home row (FND-76).
- Favourites need sign-in: a guest who taps the heart is asked to sign in; any restaurant, shop
  (Ubigo's store included), dish or product can be a favourite; a closed or out-of-range favourite
  stays listed, greyed, with the reason (FND-100, U174).
- How a favourite whose restaurant or dish no longer exists is shown is not decided, so it stays
  out of this item until the user decides it; it is on the open decisions page.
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
- [I02-E04-004 — Account fake with the SMS code on screen](../I02-E04-fake-backend/I02-E04-004-account-fake.md)

## Sources and evidence

- [Project foundation: FND-76](../../../design/decisions/project-foundation.md#fnd-76--favourite-restaurants-and-dishes)
- [Project foundation: FND-86](../../../design/decisions/project-foundation.md#fnd-86--a-marketplace-of-any-kind-of-shop)
- [Project foundation: FND-99](../../../design/decisions/project-foundation.md#fnd-99--module-map-for-the-extended-features)
- [Module: Favourites](../../../design/modules/favourites.md)
- [Fake backend](../../../design/integrations/fake-backend.md)
- [Project foundation: FND-100](../../../design/decisions/project-foundation.md#fnd-100--rules-the-extended-features-need)

## Status history

- 2026-12-04 — Created as Proposed.
- 2026-12-04 — Scope updated for FND-99.
- 2026-12-04 — In Progress. Its fake was built in the first wave of I02-E08, as the module and
  fake-backend pages describe; the questions it needed answered were settled by FND-100, and its
  criteria now state the answers. Joining it to the other fakes is being finished.
- 2026-12-04 — Done. Implemented; targeted checks pass; full npm run check by I02-E09. A favourite
  that no longer exists was since settled (U209) and is built.
- 2026-12-04 — Still Done; the full check it left to I02-E09 has run. From a clean `npm ci` under
  Node 22.21.0 (npm 10.9.4), the full `npm run check` passes in 413 s: 4,905 unit tests in 287
  files, coverage 99.09% of statements, 96.17% of branches, 99.38% of functions and 99.08% of
  lines, no architecture violation in 1,094 modules, and 110 end-to-end tests passing in the
  installed Chrome, 25 skipped by viewport design; committed locally as `172c8bb`.
