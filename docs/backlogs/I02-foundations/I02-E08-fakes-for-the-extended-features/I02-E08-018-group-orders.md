# I02-E08-018 — Group orders

| Field | Value |
| --- | --- |
| ID | `I02-E08-018` |
| Parent | [I02-E08 — Fakes for the extended features](I02-E08-fakes-for-the-extended-features-backlog.md) |
| Status | Done |
| Priority | High |
| Evidence | Approved; Implemented; Planned |
| Created | 2026-12-04 |
| Last updated | 2026-12-04 |
| Completed | 2026-12-04 |

## Scope

A port and fake for group orders (FND-75): a host starts one and shares a link; signed-in friends
add their own items, labelled with their names, to one shared cart kept by the fake backend; the
host places the order and pays. Up to three restaurants, under the combined-delivery rules.
Offline, other members are simulated through the developer controls (I02-E08-025).

Module: Group Orders, a new module approved in FND-99 (I02-E08-001), with its own backend port
for the shared cart; Orders uses it when the host places the order.

## Acceptance criteria

- A signed-in customer can start a group order and gets a link to share (FND-75).
- Only signed-in app users can join through the link; joining without a session is refused
  (FND-75).
- Each member adds their own items to one shared cart, each line labelled with the member's name
  (FND-75).
- The host places the order and pays (FND-75).
- A group order may include up to three restaurants under the same rules as any combined delivery
  (FND-75, FND-57).
- The host must be signed in; friends join by link, signed in, up to 10 people in all; each person
  edits only their own items, and the host can remove anyone's; each line shows whose it is
  (FND-100, U173).
- The link works until the host places or cancels the order; friends then see its status, read-only
  (FND-100, U173).
- Whether a friend or the host can leave, and the link's form, are not decided, so they stay out of
  this item until the user decides them; they are on the open decisions page.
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

- [I02-E08-012 — Combined deliveries: parts, answers and cancelling](I02-E08-012-combined-deliveries-parts-answers-and-cancelling.md)
- [I02-E04-004 — Account fake with the SMS code on screen](../I02-E04-fake-backend/I02-E04-004-account-fake.md)

## Sources and evidence

- [Project foundation: FND-75](../../../design/decisions/project-foundation.md#fnd-75--group-orders)
- [Project foundation: FND-57](../../../design/decisions/project-foundation.md#fnd-57--at-most-three-restaurants-close-together)
- [Project foundation: FND-14](../../../design/decisions/project-foundation.md#fnd-14--when-sign-in-is-required)
- [Project foundation: FND-99](../../../design/decisions/project-foundation.md#fnd-99--module-map-for-the-extended-features)
- [Module: Group Orders](../../../design/modules/group-orders.md)
- [Module: Cart](../../../design/modules/cart.md)
- [Fake backend](../../../design/integrations/fake-backend.md)
- [Project foundation: FND-100](../../../design/decisions/project-foundation.md#fnd-100--rules-the-extended-features-need)

## Status history

- 2026-12-04 — Created as Proposed.
- 2026-12-04 — Scope updated for FND-99.
- 2026-12-04 — In Progress. Its fake was built in the first wave of I02-E08, as the module and
  fake-backend pages describe; the questions it needed answered were settled by FND-100, and its
  criteria now state the answers. Joining it to the other fakes is being finished.
- 2026-12-04 — Done. Implemented; targeted checks pass; full npm run check by I02-E09. Leaving and
  the link were since settled (U207) and are built; how friends read the placed order's live status
  stays open, on the open decisions page.
- 2026-12-04 — Fix, still Done. Group checkout checks the group order before charging and
  handles a failed `markPlaced`: a refusal (`groupOrder.notFound`, `notHost`, `closed`) makes
  nothing, and if marking fails after the order is made it is withdrawn and the money given
  back (the builder's call), with tests.
- 2026-12-04 — Still Done; the full check it left to I02-E09 has run. From a clean `npm ci` under
  Node 22.21.0 (npm 10.9.4), the full `npm run check` passes in 413 s: 4,905 unit tests in 287
  files, coverage 99.09% of statements, 96.17% of branches, 99.38% of functions and 99.08% of
  lines, no architecture violation in 1,094 modules, and 110 end-to-end tests passing in the
  installed Chrome, 25 skipped by viewport design; committed locally as `172c8bb`. How friends read
  the placed order's live status is still open, on the open decisions page, for the user's answer
  at I02-E09.
- 2026-12-04 — Still Done. How friends read the placed order's live status is settled (U231,
  U233) and built: members follow it through Orders' `getGroupOrderProgress`, read only, with
  tests; it is no longer open.
