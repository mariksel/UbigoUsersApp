# Promotions

Owns the promotions offered to the customer: promo codes, deals and campaigns, the first-order
offer, loyalty stamps, and where they are shown.

## Version and status

- **Design version:** `D0.2.8`.
- **Status:** **Approved (FND-99)**: the module, its boundary and its edges, proposed on
  2026-12-04 as the builder's call, were approved by the user
  ([FND-99](../decisions/project-foundation.md#fnd-99--module-map-for-the-extended-features)).
  The rules below are Approved by the records they cite; the port's name and calls were the
  builder's call and are **Approved (FND-102)**: the user approved them at the second I02 stage
  gate ([FND-102](../decisions/project-foundation.md#fnd-102--second-i02-stage-gate-passed)).
  Its fake is built in I02-E08 and its screens Planned for I03-E19
  ([FND-96](../decisions/project-foundation.md#fnd-96--i02-reopens-for-the-devbox-migration-and-the-new-fakes),
  [FND-98](../decisions/project-foundation.md#fnd-98--backlog-shape-for-the-extended-features)).
  The port, its fake and the Domain rules below are Implemented in I02-E08-006 for what the
  records decide.

## Current and approved responsibilities

Serves the promotions section of the [requirements](../requirements.md) (REQ-PROMO).

- Promo codes, restaurant deals, combos, free or cheaper delivery, the first-order offer,
  spend-X-save-Y, campaigns, member-only deals and loyalty stamps.
- The Offers page, and the banners at the top of Home, which Restaurants' Home shows through a
  slot its route binds ([UI](../ui/README.md#parts-from-other-modules)).
- The saved codes and stamps shown in [Credits](credits.md)' wallet, through its slot.
- Feeding each restaurant's offer summary, which [Restaurants](restaurants.md) owns and shows
  as badges and uses in its filters, as Ratings feeds the rating tally.
- It leaves the price breakdown to [Orders](orders.md), and paying rewards to
  [Credits](credits.md).

## Key business rules

- The kinds of promotion are promo codes typed at checkout, restaurant deals on the
  restaurant's card and menu, free or cheaper delivery, an automatic first-order offer,
  spend-X-save-Y discounts, time-limited campaigns (platform-wide, or by category or time of
  day), combo and bundle deals set by a restaurant, and loyalty stamps per restaurant, every Nth
  order earning a reward
  ([FND-65](../decisions/project-foundation.md#fnd-65--kinds-of-promotions-and-earned-credits)).
- Cashback exists only when a promotion offers it, at its own rate; campaigns and stamps may
  reward with credits ([FND-66](../decisions/project-foundation.md#fnd-66--how-credits-are-earned)).
- The automatic promotions apply together; on top of them, at most one promo code per order
  ([FND-70](../decisions/project-foundation.md#fnd-70--combining-promotions)).
- A promo code can carry start and end dates, a total number of uses and a number per customer,
  a minimum food total, where it applies (certain restaurants, categories or cities, or the
  delivery fee only), and who can use it (new customers only, or the customers it was sent to).
  The app tells the customer which condition stops a code
  ([FND-71](../decisions/project-foundation.md#fnd-71--promo-code-conditions)).
- Promotions are shown as badges on restaurant cards and menu items, as banners at the top of
  Home, on an Offers page with the customer's own codes and stamps, and in the wallet
  ([FND-72](../decisions/project-foundation.md#fnd-72--where-promotions-are-shown)).
- Promotions apply to items added to a placed order: the added restaurant's automatic deals
  apply, and the order's promo code extends to the added items when its conditions allow. Each
  first-order campaign defines its own reward: free delivery, a percentage off the food or a
  fixed amount. Each restaurant sets how many orders earn its loyalty reward and what it is (a
  free dish or credits); a stamp is earned when an order from it is delivered, and stamps do not
  expire. Promotions apply in order: item-level deals (combos, percentages off dishes), then
  order-level deals (spend X, save Y), then the promo code on what is left; the food total never
  goes below zero, and delivery discounts only lower the delivery fee. Codes reach the wallet by
  being typed in the wallet or at checkout, or by Ubigo adding them; a declined or cancelled
  order's code use is given back. Cashback is a percentage of the food total after promotions,
  added as credits on delivery
  ([FND-100](../decisions/project-foundation.md#fnd-100--rules-the-extended-features-need)).
- Member-only deals exist for members
  ([FND-78](../decisions/project-foundation.md#fnd-78--paid-membership)), and restaurant lists
  can be filtered by "free delivery", "has offers" and "member deals"
  ([FND-83](../decisions/project-foundation.md#fnd-83--filters-and-sorting)).
- Percentage promotions and cashback are rounded to the nearest 10 ALL, a half rounding up (45
  becomes 50, 44 becomes 40) (U187). A free-delivery promotion removes only the base delivery
  fee; the 100 ALL surcharges for extra restaurants still apply (U186). In a combined delivery, a
  code or deal limited to certain restaurants applies only to those restaurants' items (U188). A
  free-dish stamp reward is offered at checkout when ordering from that restaurant, as "Add your
  free dish" at 0 ALL, and is valid for 30 days after it is earned (U189). Promo codes match
  regardless of case and surrounding spaces, and a promotion's category is the restaurant's main
  cuisine, as the builder proposed (U190)
  ([FND-100](../decisions/project-foundation.md#fnd-100--rules-the-extended-features-need)).
- The sample promotions were the builder's call, built in I02-E08-026, and are **Approved
  (FND-102)**
  ([fake backend](../integrations/fake-backend.md#promotions)).

## Dependencies

From the [dependency graph](README.md#dependency-graph):

- **Uses:** [Account](account.md) (the customer's codes, offers and stamps),
  [Restaurants](restaurants.md) (what a deal applies to, and the badges), [Credits](credits.md)
  (cashback and rewards), [Membership](membership.md) (member-only deals), and
  [System](system.md).
- **Used by:** [Orders](orders.md) (promotions in the quote; cashback and stamps on delivery)
  and [Demo](demo.md) (adds codes and stamps), **Approved (FND-99)** for Demo (U200).

## Ports

| Port | What it stands for | Fake now | Real adapter |
|---|---|---|---|
| `PromotionsApi` (Approved (FND-102)) | The backend's promotions: `currentPromotions`, `customerPromotions`, `automaticPromotions`, `saveCode`, `checkCode` and `redeemCode` | `FakePromotionsApi` (Implemented): promotions in the code; code uses, saved codes, stamp cards and free-dish rewards in IndexedDB ([fake backend](../integrations/fake-backend.md#extended-features-i02-e08)) | HTTP adapter in I04 ([FND-22](../decisions/project-foundation.md#fnd-22--backend-contract-timing-and-the-mock-in-foundations)) |

### As built

- A `Promotion` has a kind of FND-65, a title, optional start and end dates, optional hours of
  the day in Tirana (campaigns), a scope of restaurants, food categories and cities, a
  member-only flag, an optional minimum food total, and one benefit: an amount off the food or
  the delivery fee, a percentage off the food or off chosen dishes, free delivery, cashback at a
  rate, credits as a reward, or a free dish. A promo code adds its text, its limits on uses and
  its audience; a stamp card the stamps it needs, for exactly one restaurant, rewarding a free
  dish or credits. A first-order offer gives free delivery, a percentage or a fixed amount.
- A "category" is the restaurant's food category, its first cuisine, as Home filters by; a code
  is matched without regard to case or spaces around it. Both were the builder's reading, now
  **Approved (FND-100)** (U190).
- `automaticPromotions()` lists the automatic kinds that fit an order now. `stackPromotions` in
  Domain applies them for the quote: item deals (combos and percentages off dishes), then the
  other automatic promotions, then the code, each on what is left, never below zero, delivery
  discounts on the delivery fee only. It prices amounts off, free delivery and percentages,
  rounded to the nearest 10 ALL (U187). The order within one step is the order given, the
  builder's call, **Approved (FND-102)**.
- `checkCode()` checks each condition of FND-71 in its order (dates, total uses, uses by the
  customer, minimum food total, restaurant, category, city, audience), then member-only, and
  names the first that stops the code. `redeemCode()` records the use when an order is placed,
  once per idempotency key; the same code on the same order, as for added items, is checked
  again against the added restaurant and keeps its one use; another code is refused.
- `saveCode()` puts a typed code in the wallet; `checkCode()` and `redeemCode()` do too, as
  typing it at checkout does. `customerPromotions()` gives the wallet's codes, saved or sent to
  the customer, while not ended or used up, and their stamp cards with the stamps and the free
  dishes earned that can still be claimed (`freeDishes`, the soonest to expire first);
  `placeOffersOf` in Domain works out a restaurant's current offers: one for each automatic
  promotion running there, with whether it is member-only, for new customers only (the
  first-order offer) and free delivery. Restaurants sums them up for each customer
  ([Restaurants](restaurants.md), I02-E08-003).
- `FakeOfferFeed` feeds those offers into Restaurants' `offer-summaries` store through
  `FakeOfferSummaries.setOffers`, for every sample restaurant, shop and Ubigo's store. The app
  initializer starts it after the Checkout fake; it works them out again after a reset, and the
  Scheduler wakes it at the next moment any promotion starts, ends, or opens or closes its hours
  (`Promotion.nextChangeAfter`). `promotionPlaceOf` in Domain reads a restaurant's place: its
  main cuisine as its category, and none for a shop, so a deal limited to certain categories
  never applies to a shop (U190). Promo codes are not shown, nor stamp cards, which reward
  orders rather than price one, the builder's call, now **Approved (U227)**.
- `itemDealShares` in Domain shares each item-level deal's discount (combos, percentages off
  certain dishes, a stamp card's free dish) over the lines it covers, in proportion to their
  prices, each rounded down to the lek with what is left to the last; a free dish covers only
  its dish's lines. This was the builder's call, now **Approved (FND-100)** (U213). Orders'
  `OrderPromotions.itemDealsOnLines` uses it so a problem refund knows what each line was paid
  (U201).
- The fake also serves `IPromotionsSettlement`, a seam of the fakes for Orders and Demo:
  `releaseCode` gives an order's code use back; `recordDelivered` adds one stamp per order to
  each running stamp card of the order's restaurants, and the Nth stamp grants the credits
  through Credits' `ICreditGrants` or a free dish; `releaseReward` gives an order's free dish
  back; `addCodeToWallet` adds a code as Ubigo does.
- A free dish earned is a reward of its own, `IFreeDishReward` in Domain, kept in the
  `stamp-rewards` store with when it was earned and the order that had it (U189). It can be
  claimed for 30 days (`FREE_DISH_VALIDITY`), on an order from its restaurant, once.
  `checkFreeDishClaim` refuses one that is not the customer's as `promotion.rewardNotFound`, so
  another's is never told apart from none; one had on another order as `promotion.rewardUsed`;
  one 30 days old or more as `promotion.rewardExpired`; and one from none of the order's
  restaurants as `promotion.rewardWrongRestaurant`. The order that had it keeps it as it is
  priced again, whatever the time. `stackPromotions` applies it first, as an item-level deal
  taking off the price of one of its dish from the first part in scope that has it, never more
  than that dish comes to there, nothing once the dish is off the order. Orders reach it
  through `OrderPromotions.freeDishToClaim` and `releaseReward`; placing has it with the code's
  use, under the same lock, and a refused code leaves it unhad
  ([Orders](orders.md)). The customer picks the dish's options as for any dish, its required
  choices among them; only its price before options comes off, and options that cost extra are
  paid (U214). The reward stays had once the order is cancelled after acceptance, or only its
  restaurant's part drops (U215). The stamp card's persisted `freeDishesEarned` counts every
  free dish ever earned; the card's `freeDishesEarned` counts those that can still be claimed.
- Cashback is granted on delivery, rounded to the nearest 10 ALL (U168, U187). A campaign, or
  any other automatic promotion, whose reward is credits grants its amount on delivery to each
  order it applied to when placed, as a promotion's reward (FND-66), like cashback and a stamp
  card's Nth stamp: `grantEarnedCredits` grants both, once per delivered order. Granting the
  reward on delivery, as cashback and stamps are, was the builder's reading, now **Approved
  (U227)**. The offer
  of the free dish at checkout is I03-E19's. The fake stamps only running stamp cards, the
  builder's call, **Approved (FND-102)**.
- The sample promotions, codes and stamp cards, with the demo customer's saved codes and
  stamps, are as the [fake backend](../integrations/fake-backend.md#sample-data) lists them.

Failure codes: `promotion.codeUnknown`, `promotion.notStarted`, `promotion.ended`,
`promotion.usedUp`, `promotion.customerLimitReached`, `promotion.belowMinimum`,
`promotion.wrongRestaurant`, `promotion.wrongCategory`, `promotion.wrongCity`,
`promotion.newCustomersOnly`, `promotion.notForCustomer`, `promotion.membersOnly`,
`promotion.oneCodePerOrder`, and for a free dish `promotion.rewardNotFound`,
`promotion.rewardExpired`, `promotion.rewardUsed` and `promotion.rewardWrongRestaurant`, besides
`session.ended` and `network.unavailable`.

## Code map

| Path | Purpose | Status |
|---|---|---|
| `src/domain/promotions/` | The kinds of promotion, their benefits and scope, code conditions, stacking, stamp cards and offer summaries | Implemented |
| `src/application-core/promotions/` | The `PromotionsApi` port | Implemented |
| `src/infrastructure/promotions/` | `FakePromotionsApi`, the `IPromotionsSettlement` seam, `FakeOfferFeed`, its sample data and its `promo-code-uses`, `saved-codes`, `stamp-cards` and `stamp-rewards` stores | Implemented |
| `src/application/promotions/`, `src/ui/promotions/` | Use cases, the Offers page, Home's banners, and the wallet's codes and stamps | Planned for I03-E19 |
