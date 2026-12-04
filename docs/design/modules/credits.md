# Credits

Owns the customer's credits: each grant with its expiry, spending and returning them, and the
wallet page.

## Version and status

- **Design version:** `D0.2.7`.
- **Status:** **Approved (FND-99)**: the module, its boundary and its edges, proposed on
  2026-12-04 as the builder's call, were approved by the user
  ([FND-99](../decisions/project-foundation.md#fnd-99--module-map-for-the-extended-features)).
  The rules below are Approved by the records they cite; the port's name and calls were the
  builder's call and are **Approved (FND-102)**: the user approved them at the second I02 stage
  gate ([FND-102](../decisions/project-foundation.md#fnd-102--second-i02-stage-gate-passed)).
  Its fake is built in I02-E08 and its screens Planned for I03-E20
  ([FND-96](../decisions/project-foundation.md#fnd-96--i02-reopens-for-the-devbox-migration-and-the-new-fakes),
  [FND-98](../decisions/project-foundation.md#fnd-98--backlog-shape-for-the-extended-features)).
  The port, its fake and the Domain rules below are Implemented in I02-E08-007.

## Current and approved responsibilities

Serves the credits and wallet section of the [requirements](../requirements.md) (REQ-CRED).

- The customer's credit grants, each with its source, amount, earned date and expiry.
- Spending credits on an order, and returning them when it does not go ahead.
- The wallet page in the profile, which also shows Promotions' saved codes and stamps and
  Gift Cards' redeem form through a slot its route binds
  ([UI](../ui/README.md#parts-from-other-modules)).
- It leaves when credits are earned to [Promotions](promotions.md), [Gift Cards](gift-cards.md)
  and [Problem Reports](problem-reports.md), and the order's breakdown to [Orders](orders.md).

## Key business rules

- Credits are earned as cashback on delivered orders, as refunds or goodwill from support, and
  as rewards from promotions such as campaigns and loyalty stamps; not from referrals. Cashback
  exists only when a promotion offers it, at its own rate
  ([FND-66](../decisions/project-foundation.md#fnd-66--how-credits-are-earned)).
- A redeemed gift card adds credits
  ([FND-93](../decisions/project-foundation.md#fnd-93--gift-cards)).
- Credits are used only when the customer turns on "Use credits" at checkout, and the customer
  may choose how much. They can pay for everything: food, delivery fee and surcharges. If they
  cover the whole total, the driver collects nothing; otherwise card or cash pays the rest
  ([FND-67](../decisions/project-foundation.md#fnd-67--spending-credits-at-checkout),
  [FND-79](../decisions/project-foundation.md#fnd-79--orders-can-be-paid-by-card-or-cash)).
- Each grant expires 12 months after it was earned, whatever its source. The app shows the
  credits that expire soon, and the credits closest to expiry are spent first
  ([FND-68](../decisions/project-foundation.md#fnd-68--credits-expire-after-12-months)).
- Credits spent on a declined or cancelled order return with their original expiry dates; a
  grant whose expiry has passed meanwhile is expired. When only part of a combined delivery
  drops, the cash due goes down first, and credits come back only for the amount by which they
  exceed the new total
  ([FND-69](../decisions/project-foundation.md#fnd-69--credits-come-back-when-an-order-does-not-go-ahead)).
- Credits can pay the whole total, including the service fee and the driver tip. When the total
  of an order paid by card and credits drops, the card is refunded first, and credits come back
  only for any amount beyond what the card paid. Credits expiring within 30 days show in the
  wallet as expiring soon, with a reminder 30 days and 7 days before they expire. Cashback is a
  percentage of the food total after promotions, added as credits when the order is delivered
  ([FND-100](../decisions/project-foundation.md#fnd-100--rules-the-extended-features-need)).
- 12 months are calendar months, so a grant of 29 February expires on 28 February, as the builder
  proposed (U190). Deleting an account deletes its credits, after the app has warned that they
  will be lost (U191)
  ([FND-100](../decisions/project-foundation.md#fnd-100--rules-the-extended-features-need)).
- Credits are a way of paying, not a promotion, so they work with any promotion
  ([FND-70](../decisions/project-foundation.md#fnd-70--combining-promotions)).
- The wallet shows the balance, credits that expire soon, saved promo codes and loyalty stamps
  per restaurant ([FND-72](../decisions/project-foundation.md#fnd-72--where-promotions-are-shown)).
- When only part of an order's spent credits comes back, the latest-expiring credits are
  returned first, each with its own expiry date
  ([FND-100](../decisions/project-foundation.md#fnd-100--rules-the-extended-features-need), U202).

## Dependencies

From the [dependency graph](README.md#dependency-graph):

- **Uses:** [Account](account.md) (the customer whose credits they are), and
  [System](system.md).
- **Used by:** [Orders](orders.md), [Promotions](promotions.md), [Gift Cards](gift-cards.md),
  [Problem Reports](problem-reports.md), [Notifications](notifications.md) (credits received and
  expiring) and [Demo](demo.md) (grants and expires credits), the last two **Approved (FND-99)**
  (U199, U200).

## Ports

| Port | What it stands for | Fake now | Real adapter |
|---|---|---|---|
| `CreditsApi` (Approved (FND-102)) | The backend's credit ledger: `wallet`, `spend` and `returnSpend` | `FakeCreditsApi` (Implemented): keeps each customer's grants and spends in IndexedDB and works out the balance and expiry from the clock ([fake backend](../integrations/fake-backend.md#extended-features-i02-e08)) | HTTP adapter in I04 ([FND-22](../decisions/project-foundation.md#fnd-22--backend-contract-timing-and-the-mock-in-foundations)) |

### As built

- `wallet()` gives the signed-in customer's balance, how much of it expires within 30 days
  (`expiringSoon`), and the grants with credits left, each with its source and expiry, closest
  to expiry first. `CreditGrant.isExpiringSoonAt` and `reminderMoments` (30 and 7 days before
  expiry) are in Domain for the wallet and for Notifications, which sends the reminders.
- `spend()` takes an idempotency key, the order, the amount the customer chose and the order's
  whole total. It takes the grants closest to expiry first; ties go to the earliest earned, then
  by ID. The same key gives the same spend again.
- `returnSpend()` returns a whole spend to its grants with their original expiry; a grant expired
  meanwhile stays expired. Part of a spend comes back through the fakes' session-free
  `returnPartFor`, as when an order's total drops: the credits go back to the grants they were
  taken from, the last taken, so the latest-expiring, first (U202), each with its expiry; more
  than is still spent is refused (`credits.moreThanSpent`). `creditsBackOnDrop` in Domain works
  out how much comes back when a total drops, beyond what a card paid (FND-69, FND-100, U148),
  and `mostCreditsFor` the most a customer can choose (FND-67).
- A grant expires 12 calendar months after it was earned, at the same time of day in UTC; one
  earned on 29 February expires on 28 February. This reading of "12 months" was the builder's
  call, now **Approved (FND-100)** (U190); the time of day in UTC is still the builder's.
- Other fakes grant credits through `ICreditGrants`, a seam of the fakes in
  `src/infrastructure/credits/`; granting leaves Demo's "fail the next call" for the app's call.
  `FakeCreditsApi.expireGrant` is the hook for Demo's "expire a credit grant now".
- The `credits` store holds one record per customer with every grant and spend. It is seeded
  with the demo customer's sample credits, 1,620 ALL from four sources, 420 ALL of it expiring
  within 30 days ([fake backend](../integrations/fake-backend.md#sample-data)).

Failure codes: `credits.noAmount`, `credits.overOrderTotal`, `credits.notEnough`,
`credits.spendNotFound`, `credits.alreadyReturned`, `credits.moreThanSpent` and
`credits.grantNotFound`, besides
`session.ended` and `network.unavailable`.

## Code map

| Path | Purpose | Status |
|---|---|---|
| `src/domain/credits/` | Grants, their expiry, the ledger with its soonest-first spending rule, and returns | Implemented |
| `src/application-core/credits/` | The `CreditsApi` port | Implemented |
| `src/infrastructure/credits/` | `FakeCreditsApi`, the `ICreditGrants` seam, and the `credits` store | Implemented |
| `src/application/credits/`, `src/ui/credits/` | Use cases and the wallet page with its slot | Planned for I03-E20 |
