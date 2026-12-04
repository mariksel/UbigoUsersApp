# I02-E08-023 — Driver chat

| Field | Value |
| --- | --- |
| ID | `I02-E08-023` |
| Parent | [I02-E08 — Fakes for the extended features](I02-E08-fakes-for-the-extended-features-backlog.md) |
| Status | Done |
| Priority | High |
| Evidence | Approved; Implemented; Planned |
| Created | 2026-12-04 |
| Last updated | 2026-12-04 |
| Completed | 2026-12-04 |

## Scope

A port and fake for chatting with the driver by text while an order is on its way (FND-90), with
the fake driver replying on the simulated clock as support's fake does. There are no phone calls
with the driver.

Module: Support, which holds the chat with the driver as a second kind of conversation, tied to
the order (FND-99).

## Acceptance criteria

- While an order is on its way, the customer and the driver can chat by text in the app (FND-90).
- There is no call to the driver, masked or otherwise (FND-90).
- The fake driver replies on the simulated clock, the same way every run with the same random seed.
- The customer can send messages from the driver's assignment until 1 hour after delivery,
  whether the order is on its way or delivered; after that the chat is read-only, and sending is
  refused with its own failure code (FND-100, U225).
- Sending twice with one idempotency key adds one message (O-3).
- The chat opens when a driver is assigned, and the customer can write until 1 hour after delivery;
  after that it stays readable in the order (FND-100, U177).
- Driver messages appear as in-app banners and in the notifications list, following the
  order-updates setting (FND-100, U177, U192, U193).
- A delivery, combined or not, has one chat, opened when the driver is assigned; the fake driver
  writes "On my way" at the first pick-up, "I am outside" on arrival, and "OK, noted" about 20
  seconds after each customer message (FND-100, U206).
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

- [I02-E04-009 — Tracking fake with driver movement](../I02-E04-fake-backend/I02-E04-009-tracking-fake-with-driver-movement.md)
- [I02-E04-011 — Support chat fake with auto-replies](../I02-E04-fake-backend/I02-E04-011-support-chat-fake-with-auto-replies.md)
- [I02-E04-012 — Notifications as in-app banners](../I02-E04-fake-backend/I02-E04-012-notifications-as-in-app-banners.md)

## Sources and evidence

- [Project foundation: FND-90](../../../design/decisions/project-foundation.md#fnd-90--chatting-with-the-driver)
- [Project foundation: FND-40](../../../design/decisions/project-foundation.md#fnd-40--notifications-list)
- [Project foundation: FND-17](../../../design/decisions/project-foundation.md#fnd-17--contact-and-support)
- [Project foundation: O-3](../../../design/decisions/project-foundation.md#o-3--backend-api-conventions)
- [Project foundation: FND-99](../../../design/decisions/project-foundation.md#fnd-99--module-map-for-the-extended-features)
- [Module: Tracking](../../../design/modules/tracking.md)
- [Module: Support](../../../design/modules/support.md)
- [Module: Notifications](../../../design/modules/notifications.md)
- [Fake backend](../../../design/integrations/fake-backend.md)
- [Project foundation: FND-100](../../../design/decisions/project-foundation.md#fnd-100--rules-the-extended-features-need)

## Status history

- 2026-12-04 — Created as Proposed.
- 2026-12-04 — Scope updated for FND-99.
- 2026-12-04 — In Progress. Its fake was built in the first wave of I02-E08, as the module and
  fake-backend pages describe; the questions it needed answered were settled by FND-100, and its
  criteria now state the answers. Joining it to the other fakes is being finished.
- 2026-12-04 — Done. Implemented; targeted checks pass; full npm run check by I02-E09. When a
  combined delivery's chat opens and how the fake driver replies were since settled (U206) and are
  built.
- 2026-12-04 — Criterion aligned with U225 (FND-100): sending is refused once writing ends, 1
  hour after delivery, not whenever the order is not on its way; the fake already did so, and a
  test with the manual clock covers the exact boundary.
- 2026-12-04 — The combined-delivery chat and the fake driver's replies follow U206, which
  settled them; the criterion that left them out is replaced.
- 2026-12-04 — Still Done; the full check it left to I02-E09 has run. From a clean `npm ci` under
  Node 22.21.0 (npm 10.9.4), the full `npm run check` passes in 413 s: 4,905 unit tests in 287
  files, coverage 99.09% of statements, 96.17% of branches, 99.38% of functions and 99.08% of
  lines, no architecture violation in 1,094 modules, and 110 end-to-end tests passing in the
  installed Chrome, 25 skipped by viewport design; committed locally as `172c8bb`.
