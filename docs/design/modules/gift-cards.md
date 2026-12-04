# Gift Cards

Owns buying a gift card for someone else and redeeming its code as credits.

## Version and status

- **Design version:** `D0.2.7`.
- **Status:** **Approved (FND-99)**: the module, its boundary and its edges, proposed on
  2026-12-04 as the builder's call, were approved by the user
  ([FND-99](../decisions/project-foundation.md#fnd-99--module-map-for-the-extended-features)).
  The rules below are Approved by the records they cite; the port's name and calls were the
  builder's call and are **Approved (FND-102)**: the user approved them at the second I02 stage
  gate ([FND-102](../decisions/project-foundation.md#fnd-102--second-i02-stage-gate-passed)).
  Its fake is Implemented in I02-E08 (I02-E08-010) and its
  screens are Planned for I03-E22
  ([FND-96](../decisions/project-foundation.md#fnd-96--i02-reopens-for-the-devbox-migration-and-the-new-fakes),
  [FND-98](../decisions/project-foundation.md#fnd-98--backlog-shape-for-the-extended-features)).

## Current and approved responsibilities

Serves the gift cards section of the [requirements](../requirements.md) (REQ-GIFT).

- Buying a gift card in a fixed amount, paid by card, and showing the buyer its code.
- Redeeming a code, from the wallet, which [Credits](credits.md) shows through its slot.
- It leaves the card charge to [Payments](payments.md) and the credits to
  [Credits](credits.md).

## Key business rules

- A customer can buy a gift card for someone else, by card, in a fixed amount of 1,000, 2,000 or
  5,000 ALL. The buyer gets a code to share any way they like
  ([FND-93](../decisions/project-foundation.md#fnd-93--gift-cards)).
- The recipient redeems the code in the wallet, which adds credits to their account; the credits
  expire 12 months later
  ([FND-93](../decisions/project-foundation.md#fnd-93--gift-cards),
  [FND-68](../decisions/project-foundation.md#fnd-68--credits-expire-after-12-months)).
- A code can be redeemed once, by anyone, the buyer included. An unredeemed code expires 12
  months after purchase, and the credits' own 12 months start at redemption. The buyer sees the
  cards they bought and whether each was redeemed
  ([FND-100](../decisions/project-foundation.md#fnd-100--rules-the-extended-features-need)).
- As built, a code expires 12 calendar months after purchase, at the same time of day in UTC,
  on the month's last day when it is shorter. The buyer's list shows each card's code, expiry
  and redemption time, newest first, but not who redeemed it. The calendar-month expiry is
  **Approved (FND-100)** as the builders proposed (U190); the list's contents are the builder's
  reading. The sample data holds three gift cards
  ([fake backend](../integrations/fake-backend.md#sample-data)).
- An unknown code is refused with `giftCard.notFound`, one redeemed already with
  `giftCard.alreadyRedeemed`, and one expired with `giftCard.expired` (I02-E08-010). A refused
  card payment makes no gift card.
- A code takes the form XXXX-XXXX-XXXX, the builder's proposal, **Approved (FND-100)**
  ([FND-100](../decisions/project-foundation.md#fnd-100--rules-the-extended-features-need), U190): three
  groups of four capitals and digits, such as `K7QM-2XPA-9RTD`, read in any case and with or
  without spaces and dashes. Codes already bought stay valid for whoever holds them when the
  buyer's account is deleted (U191).

## Dependencies

From the [dependency graph](README.md#dependency-graph):

- **Uses:** [Account](account.md) (the buyer and the customer who redeems),
  [Payments](payments.md) (paying for the gift card), [Credits](credits.md) (redeeming adds
  credits), and [System](system.md).
- **Used by:** none; Credits' wallet shows its redeem form through a slot.

## Ports

| Port | What it stands for | Fake now | Real adapter |
|---|---|---|---|
| `GiftCardsApi` (Approved (FND-102)): `buy`, `boughtGiftCards`, `redeem` | The backend's gift cards: buy, the buyer's cards and codes, redeem | `FakeGiftCardsApi` (Implemented): keeps gift cards, by code, in the `gift-cards` store; charges through Payments and grants through Credits' `ICreditGrants` seam ([fake backend](../integrations/fake-backend.md#extended-features-i02-e08)) | HTTP adapter in I04 ([FND-22](../decisions/project-foundation.md#fnd-22--backend-contract-timing-and-the-mock-in-foundations)) |

## Code map

| Path | Purpose | Status |
|---|---|---|
| `src/domain/gift-cards/` | Gift cards, their amounts, codes, expiry, status and redemptions | Implemented |
| `src/application-core/gift-cards/` | The `GiftCardsApi` port and its requests | Implemented |
| `src/infrastructure/gift-cards/` | `FakeGiftCardsApi`, its store and its codes | Implemented |
| `src/application/gift-cards/`, `src/ui/gift-cards/` | Use cases, buying, and the wallet's redeem form | Planned for I03-E22 |
