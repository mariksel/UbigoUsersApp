# Membership

Owns the paid monthly membership: joining with its free trial, renewing, cancelling, and the
benefits a member has.

## Version and status

- **Design version:** `D0.2.7`.
- **Status:** **Approved (FND-99)**: the module, its boundary and its edges, proposed on
  2026-12-04 as the builder's call, were approved by the user
  ([FND-99](../decisions/project-foundation.md#fnd-99--module-map-for-the-extended-features)).
  The rules below are Approved by the records they cite; the port's name and calls were the
  builder's call and are **Approved (FND-102)**: the user approved them at the second I02 stage
  gate ([FND-102](../decisions/project-foundation.md#fnd-102--second-i02-stage-gate-passed)).
  Its fake is Implemented in I02-E08 (I02-E08-009) and its
  screens are Planned for I03-E21
  ([FND-96](../decisions/project-foundation.md#fnd-96--i02-reopens-for-the-devbox-migration-and-the-new-fakes),
  [FND-98](../decisions/project-foundation.md#fnd-98--backlog-shape-for-the-extended-features)).

## Current and approved responsibilities

Serves the membership section of the [requirements](../requirements.md) (REQ-MEM).

- Joining, the free trial, monthly renewal paid by card, and cancelling.
- Telling [Orders](orders.md) and [Promotions](promotions.md) whether the customer is a member.
- It leaves the free delivery in the price to [Orders](orders.md), member-only deals to
  [Promotions](promotions.md), and the card charge to [Payments](payments.md).

## Key business rules

- A paid monthly membership costs 1,500 ALL a month, paid by card
  ([FND-78](../decisions/project-foundation.md#fnd-78--paid-membership)).
- Members get free delivery on orders whose food total before discounts is above 700 ALL, and
  member-only deals. Only the base delivery fee is free; multi-restaurant surcharges still apply
  ([FND-78](../decisions/project-foundation.md#fnd-78--paid-membership)).
- An order of Ubigo products alone has its flat 100 ALL fee free for members when the products
  total more than 700 ALL
  ([FND-97](../decisions/project-foundation.md#fnd-97--ubigos-own-products-from-its-warehouse)).
- The first 14 days are a free trial, then it renews monthly. The member can cancel in the app
  at any time, and the benefits last until the end of the paid period
  ([FND-78](../decisions/project-foundation.md#fnd-78--paid-membership)).
- Restaurant lists can be filtered by member deals
  ([FND-83](../decisions/project-foundation.md#fnd-83--filters-and-sorting)).
- Starting the trial needs a saved card, and each customer gets one trial ever. Cancelling
  during the trial keeps the benefits until the trial ends, with no charge. A refused renewal
  charge is retried for 3 days, then the membership ends; the benefits last meanwhile
  ([FND-100](../decisions/project-foundation.md#fnd-100--rules-the-extended-features-need)).
- The membership renews by calendar month, on the same day each month, or the month's last day
  when the month is shorter, keeping the original day: joining on 31 January renews on 28 or 29
  February, then 31 March and 30 April, never drifting (U222). As built, the first paid month
  starts at the trial's end, or on joining with no trial, and `Membership.monthStartsAt` counts
  each later month from it with `plusTiraneCalendarMonths`, on Tirana's calendar and clock; each
  month is charged at its start. The fake charges every month due, and retries a refused one,
  when the membership is next read. With a trial, the renewal day is the day the trial ends,
  the builder's reading, now **Approved (U227)**.
- A customer whose membership has ended can rejoin without a new trial, with the first month
  charged at once; cancelling while a refused renewal is retried ends the benefits at once; a
  removed card at renewal counts as a refused charge. These were the builder's readings, now
  **Approved (FND-100)**
  ([FND-100](../decisions/project-foundation.md#fnd-100--rules-the-extended-features-need), U190).
  As built, a refused first month makes no membership, and a member, cancelled or not, cannot
  join until the benefits end; the benefits end at the refused month's start.
- A member's free delivery earned when ordering stays free when a part later drops and the food
  total falls to 700 ALL or below (U185). Deleting the account cancels the membership at once,
  after the app has warned that it will be lost (U191)
  ([FND-100](../decisions/project-foundation.md#fnd-100--rules-the-extended-features-need)).
- Each failure has a dotted code: `membership.alreadyMember`, `membership.notMember` and
  `membership.alreadyCancelled`; a card not saved is `payment.cardNotFound`, a first month
  refused on joining again is `payment.cardRefused`, and joining with a card whose expiry has
  passed is `payment.cardExpired`, whether the first month is charged at once (U209) or the
  trial charges nothing, to match saving a card (U223): **Approved (U227)** as the builder's
  call
  ([FND-49](../decisions/project-foundation.md#fnd-49--failure-codes-keep-the-names-the-code-uses)).

## Dependencies

From the [dependency graph](README.md#dependency-graph):

- **Uses:** [Account](account.md) (the member), [Payments](payments.md) (the monthly charge),
  and [System](system.md).
- **Used by:** [Orders](orders.md) (free delivery), [Promotions](promotions.md) (member-only
  deals), [Notifications](notifications.md) (trial ending and renewals) and [Demo](demo.md)
  (starts and ends a membership), the last two **Approved (FND-99)** (U199, U200).

## Ports

| Port | What it stands for | Fake now | Real adapter |
|---|---|---|---|
| `MembershipApi` (Approved (FND-102)): `membership`, `join`, `cancel`, `isMemberAt` | The backend's memberships: join, cancel, and the current period | `FakeMembershipApi` (Implemented): keeps each customer's latest membership in the `memberships` store and works out the trial and paid months from the clock, charging each month through Payments and retrying a refused one for 3 days; other fakes ask its session-free `isCustomerMemberAt` ([fake backend](../integrations/fake-backend.md#extended-features-i02-e08)) | HTTP adapter in I04 ([FND-22](../decisions/project-foundation.md#fnd-22--backend-contract-timing-and-the-mock-in-foundations)) |

## Code map

| Path | Purpose | Status |
|---|---|---|
| `src/domain/membership/` | The membership, its trial and paid months, its state, and the free-delivery rule | Implemented |
| `src/application-core/membership/` | The `MembershipApi` port and its snapshot | Implemented |
| `src/infrastructure/membership/` | `FakeMembershipApi` and its store | Implemented |
| `src/application/membership/`, `src/ui/membership/` | Use cases and the membership page | Planned for I03-E21 |
