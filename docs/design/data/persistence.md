# Data

Owns what data the app keeps on the device, where it lives, and how it changes between releases.

## Version and status

- **Design version:** `D0.3.3`.
- **Status:** Approved for the fakes' state on the device, in IndexedDB, with a reset, in
  [FND-30](../decisions/project-foundation.md#fnd-30--fake-backend-state-is-kept-on-the-device),
  and for the persisted-record style of DeliveriesSimulator in
  [FND-2](../decisions/project-foundation.md#fnd-2--stack-and-architecture-style)
  ([O-1](../decisions/project-foundation.md#o-1--deliveriessimulator-stack-and-style)). The
  database names, stores and versions below are **Approved (FND-44)**.
  Implemented in the foundations initiative (I02)
  ([P-4](../decisions/project-foundation.md#p-4--epics-of-the-first-two-initiatives),
  [I02-E04-001](../../backlogs/I02-foundations/I02-E04-fake-backend/I02-E04-001-fake-storage-engine.md)).
  Details first settled in the I02 code were the builder's call and are marked
  **Approved (FND-53)**: the user approved them at the I02 stage gate
  ([FND-53](../decisions/project-foundation.md#fnd-53--i02-stage-gate-passed)).
- **Extended features:** the stores of the fakes for the features of FND-55 to FND-97, built in
  I02-E08
  ([I02-E08](../../backlogs/I02-foundations/I02-E08-fakes-for-the-extended-features/I02-E08-fakes-for-the-extended-features-backlog.md)),
  are Implemented, each in the module the
  [module map](../modules/README.md#modules) gives it, **Approved (FND-99)**
  ([FND-99](../decisions/project-foundation.md#fnd-99--module-map-for-the-extended-features)).
  Their names, keys and seeds were the builder's call, as the I02 stores' were, and are
  **Approved (FND-102)**: the user approved them at the second I02 stage gate
  ([FND-102](../decisions/project-foundation.md#fnd-102--second-i02-stage-gate-passed)).

## Current design

Data lives on the device, in IndexedDB, as in DeliveriesSimulator
([FND-30](../decisions/project-foundation.md#fnd-30--fake-backend-state-is-kept-on-the-device)).
The code reaches it through ports defined in Application.Core and implemented in Infrastructure
([layers](../architecture/layers.md)). There are two kinds of data, kept apart because they have
different futures.

**Approved (FND-44):**

| Kind | IndexedDB database | Holds | With the real backend (I04) |
|---|---|---|---|
| Fake-backend data | `ubigo-fake-backend` | What the server would hold: accounts, addresses, orders, ratings and each restaurant's rating tally, chats, and the simulated clock's anchor; and, for the extended features, order bills and arrangements, cards and their payments, credits, promotions' uses, codes and stamps, memberships, gift cards, group orders, favourites, reviews, offer summaries, warehouse stock, whether the sample shops are listed, driver chats, problem reports, and where the push service last read the news of each customer | Goes away: the backend holds it |
| Device data | `ubigo-device` | What the app keeps itself: the session, the cart, the current address, the addresses added before sign-in, the notifications list, and the notification settings | Stays |

The fake-backend data survives closing and reopening the app
([FND-30](../decisions/project-foundation.md#fnd-30--fake-backend-state-is-kept-on-the-device)).
"Reset demo data" in [Demo](../modules/demo.md) restores the sample data
([FND-30](../decisions/project-foundation.md#fnd-30--fake-backend-state-is-kept-on-the-device)); as
approved there, it also clears the device data, so the app starts as on first launch. The
restaurants and menus are sample data in the code, not stored, so a reset cannot lose them ([fake
backend](../integrations/fake-backend.md#sample-data)).

The session is kept in IndexedDB for now. A secure native store may replace it when Capacitor is
added in I05
([FND-33](../decisions/project-foundation.md#fnd-33--native-work-moves-to-the-release-initiative)).
Pending SMS codes and banners are not stored. The notifications list behind the home bell is
device data, not fake-backend data: the list is kept on the device
([FND-40](../decisions/project-foundation.md#fnd-40--notifications-list)), and with a real push
provider the device keeps what it received, so the store stays when the backend fakes go.

**Approved (FND-53):** both databases are served by one engine in System's fake backend,
`IndexedDbFakeBackendData`, through which the device stores (session, cart, current address,
notifications and their settings) are also reached. When the backend fakes go in I04, the part of
the engine that serves `ubigo-device` stays, and the `ubigo-fake-backend` part goes.

## Data ownership

**Approved (FND-44)** stores, one owner each, with the extended features' stores, **Approved
(FND-102)** (see the status above). Each row gives the store's schema version and seed
version as this release writes them, from its definition in `src/infrastructure/<module>/`
(Implemented); `meta` has no sample data:

| Data | Owner | Database and store | Schema, seed version | Lifetime | Notes |
|---|---|---|---|---|---|
| Accounts and profiles | [Account](../modules/account.md) | `ubigo-fake-backend`, `accounts` | 1, 2 | Until the account is deleted or demo data is reset | Seeded with a demo customer and two sample friends, Ana and Besnik |
| Session | [Account](../modules/account.md) | `ubigo-device`, `session` | 1, 1 | Until sign-out, account deletion or reset | One at a time |
| Saved addresses | [Addresses](../modules/addresses.md) | `ubigo-fake-backend`, `addresses` | 1, 1 | Until removed, the account is deleted, or reset | Per account |
| Current address and the addresses added before sign-in | [Addresses](../modules/addresses.md) | `ubigo-device`, `current-address` | 1, 1 | Until changed or reset; kept at sign-out ([REQ-SIGN-11](../requirements.md#sign-in-and-account)); the addresses added before sign-in move to the account at sign-in ([REQ-ADDR-9](../requirements.md#delivery-address)) | Set before sign-in is allowed ([FND-14](../decisions/project-foundation.md#fnd-14--when-sign-in-is-required)) |
| Restaurants and menus | [Restaurants](../modules/restaurants.md) | Not stored: sample data in the code | — | The release | Whether they are open is worked out from the clock. Shops, Ubigo's store and its warehouses are sample data in the code too ([FND-99](../decisions/project-foundation.md#fnd-99--module-map-for-the-extended-features)) |
| Warehouse stock | [Restaurants](../modules/restaurants.md) | `ubigo-fake-backend`, `warehouse-stock` | 1, 1 | Until reset | Per warehouse: how many of each Ubigo product it has; seeded from the sample stock. Reserved when an order is placed, given back when an order or part does not go ahead ([FND-97](../decisions/project-foundation.md#fnd-97--ubigos-own-products-from-its-warehouse), [FND-100](../decisions/project-foundation.md#fnd-100--rules-the-extended-features-need), U161, U197) |
| Warehouse reservations | [Orders](../modules/orders.md) | `ubigo-fake-backend`, `warehouse-reservations` | 1, 1 | Until reset | Per order placed through checkout with Ubigo products: the warehouse they were reserved in, how many of each, and when they went back, if they did; keeps a retried placing from reserving twice ([FND-97](../decisions/project-foundation.md#fnd-97--ubigos-own-products-from-its-warehouse), [FND-100](../decisions/project-foundation.md#fnd-100--rules-the-extended-features-need), U161, U197, U204) |
| Offer summaries | [Restaurants](../modules/restaurants.md), fed by [Promotions](../modules/promotions.md) | `ubigo-fake-backend`, `offer-summaries` | 2, 1 | Until reset | Per restaurant with a current promotion: its offers, each with whether it is member-only, for new customers only and free delivery, which the Restaurants fake sums up for each customer's badges and offer filters (I02-E08-003); starts empty and is filled by the Promotions fake, as the rating tally is by Ratings. Version 1 held one summary for everyone; its migration turns the summary into offers open to the customers it named |
| Public reviews | [Restaurants](../modules/restaurants.md), fed by [Ratings](../modules/ratings.md) | `ubigo-fake-backend`, `reviews` | 3, 3 | Until reset | Keyed by review ID, with any reply, whether Ubigo hid it ([FND-85](../decisions/project-foundation.md#fnd-85--public-written-reviews)) and when its customer last edited it (U221); seeded with the sample reviews. Version 3 adds `editedAt`; an earlier review was never edited |
| Favourites | [Favourites](../modules/favourites.md) | `ubigo-fake-backend`, `favourites` | 1, 1 | Until the account is deleted, or reset | Per customer: the IDs of favourite restaurants, shops, dishes and products ([FND-76](../decisions/project-foundation.md#fnd-76--favourite-restaurants-and-dishes)); seeded with the demo customer's |
| Cart | [Cart](../modules/cart.md) | `ubigo-device`, `cart` | 1, 1 | Until the order is placed, the cart is emptied, or reset; kept at sign-out ([REQ-SIGN-11](../requirements.md#sign-in-and-account)) | One restaurant as built ([P-1](../decisions/project-foundation.md#p-1--customer-journey-for-the-first-release)); up to three restaurants or shops within 2 km from I03-E13 ([FND-55](../decisions/project-foundation.md#fnd-55--building-a-delivery-from-several-restaurants), [FND-57](../decisions/project-foundation.md#fnd-57--at-most-three-restaurants-close-together)). A group order's shared cart is not here but in `group-orders` |
| Orders and their status changes | [Orders](../modules/orders.md) | `ubigo-fake-backend`, `orders` | 2, 1 | Until reset | Status is worked out from the stored timeline and the clock. Schema version 2 gives each line its item's 18+ mark; a version 1 record's lines take it from the sample menus (U228) |
| Parts and route of a delivery from several restaurants | [Orders](../modules/orders.md) | `ubigo-fake-backend`, `delivery-parts` | 3, 1 | Until reset | Keyed by order ID; a single-restaurant order has none until another restaurant is added. Each part's status is worked out from its stored times and the clock. Schema version 2 keeps who cancelled each part, the customer or `soldOut` (U194); a version 1 record's cancelled parts become the customer's. Schema version 3 gives each line its item's 18+ mark, a version 2 record's lines taking it from the sample menus (U228) |
| An order's arrangements | [Orders](../modules/orders.md) | `ubigo-fake-backend`, `order-extras` | 3, 1 | Until reset | Keyed by order ID: delivery or pickup, the slot, leave at the door, the confirmation of age, the sold-out prompts and the handover. Starts empty; an order with no record was delivered as soon as possible. Schema version 2 adds the delay Demo can give a delivery, none before; schema version 3 keeps each sold-out prompt's substitute's 18+ mark, a version 2 prompt's taken from the sample menus (U228) |
| An order's bill | [Orders](../modules/orders.md) | `ubigo-fake-backend`, `order-bills` | 2, 1 | Until reset | Keyed by order ID: the price parts, how it was paid (card, cash, credits), the tip after delivery, and when it was settled. Starts empty; an order placed without checkout, such as the sample past order, has none. |
| Driver and route of an order | [Tracking](../modules/tracking.md) | Not stored: worked out from the order and the map | — | — | |
| Ratings | [Ratings](../modules/ratings.md) | `ubigo-fake-backend`, `ratings` | 2, 1 | Until the account is deleted, or reset | One per delivered order |
| Rating tallies | [Restaurants](../modules/restaurants.md), fed by [Ratings](../modules/ratings.md) through the Ratings ──> Restaurants edge; **Approved (FND-53)**, in place of System | `ubigo-fake-backend`, `rating-tallies` | 2, 1 | Until reset | Per restaurant: the number and sum of new food scores, added to the seeded ratings ([FND-37](../decisions/project-foundation.md#fnd-37--public-restaurant-ratings)), and of those taken back as customers change a review's stars or delete it, taken out (U221). Version 2 adds the scores taken back; an earlier tally had none |
| Chats and messages | [Support](../modules/support.md) | `ubigo-fake-backend`, `chats` | 1, 1 | Until the account is deleted, or reset | Including the fake agent's pending replies |
| Driver chats | [Support](../modules/support.md) | `ubigo-fake-backend`, `driver-chats` | 1, 1 | Until the account is deleted, or reset | One conversation per delivery with its driver, kept apart from `chats`, with the fake driver's replies still to come ([FND-90](../decisions/project-foundation.md#fnd-90--chatting-with-the-driver), [FND-99](../decisions/project-foundation.md#fnd-99--module-map-for-the-extended-features), U206); starts empty |
| Saved cards | [Payments](../modules/payments.md) | `ubigo-fake-backend`, `saved-cards` | 1, 1 | Until removed, the account is deleted ([FND-100](../decisions/project-foundation.md#fnd-100--rules-the-extended-features-need), U191), or reset | Brand, last four digits and expiry only; seeded with the demo customer's test card |
| Card payments | [Payments](../modules/payments.md) | `ubigo-fake-backend`, `card-payments` | 1, 2 | Until reset | Every charge to a saved card, keyed by payment ID; kept, anonymised, when the account is deleted (U209); seeded with the three payments for the sample gift cards |
| Card refunds | [Payments](../modules/payments.md) | `ubigo-fake-backend`, `card-refunds` | 2, 1 | Until reset | Every refund to a card, keyed by refund ID, with when it arrived, null while on its way (U216); version 1 records load as on their way; starts empty |
| Credits | [Credits](../modules/credits.md) | `ubigo-fake-backend`, `credits` | 2, 2 | Until the account is deleted ([FND-100](../decisions/project-foundation.md#fnd-100--rules-the-extended-features-need), U191), or reset | One ledger per customer, with every grant, its expiry, and every spend ([FND-66](../decisions/project-foundation.md#fnd-66--how-credits-are-earned) to [FND-69](../decisions/project-foundation.md#fnd-69--credits-come-back-when-an-order-does-not-go-ahead)); seeded with the sample credits |
| Promo code uses | [Promotions](../modules/promotions.md) | `ubigo-fake-backend`, `promo-code-uses` | 1, 1 | Until reset | Each use of a promo code, keyed by the order's idempotency key, counted toward the code's limits; a declined or cancelled order's use is given back ([FND-71](../decisions/project-foundation.md#fnd-71--promo-code-conditions), [FND-100](../decisions/project-foundation.md#fnd-100--rules-the-extended-features-need)); seeded with the sample report waiting for review (I02-E08-026) |
| Saved promo codes | [Promotions](../modules/promotions.md) | `ubigo-fake-backend`, `saved-codes` | 1, 2 | Until reset | The codes in each customer's wallet, keyed by customer and promotion; seeded with the sample saved codes |
| Stamp cards | [Promotions](../modules/promotions.md) | `ubigo-fake-backend`, `stamp-cards` | 1, 2 | Until reset | Each customer's stamps on each restaurant's stamp card, keyed by customer and promotion; stamps do not expire ([FND-100](../decisions/project-foundation.md#fnd-100--rules-the-extended-features-need)); seeded with the sample stamp cards |
| Free-dish rewards | [Promotions](../modules/promotions.md) | `ubigo-fake-backend`, `stamp-rewards` | 1, 1 | Until reset | Each free dish a stamp card rewarded, keyed by reward ID, with its customer, restaurant, dish, when it was earned and the order that had it; it can be claimed for 30 days ([FND-100](../decisions/project-foundation.md#fnd-100--rules-the-extended-features-need), U189); starts empty |
| Memberships | [Membership](../modules/membership.md) | `ubigo-fake-backend`, `memberships` | 1, 1 | Until the account is deleted ([FND-100](../decisions/project-foundation.md#fnd-100--rules-the-extended-features-need), U191), or reset | Each customer's latest membership, which a new one replaces once it is over |
| Gift cards | [Gift Cards](../modules/gift-cards.md) | `ubigo-fake-backend`, `gift-cards` | 1, 2 | Until reset; a code bought stays valid when the buyer's account is deleted ([FND-100](../decisions/project-foundation.md#fnd-100--rules-the-extended-features-need), U191) | Every gift card bought, keyed by its code, kept once its card payment is taken; seeded with the three sample gift cards |
| Group orders | [Group Orders](../modules/group-orders.md) | `ubigo-fake-backend`, `group-orders` | 2, 2 | Until the account is deleted, or reset | Each group order's shared cart, with its people, their lines and its invite code ([FND-75](../decisions/project-foundation.md#fnd-75--group-orders), U207); schema version 2, whose migration turns a version 1 token into a code; seeded with the demo customer's open sample group order (U212) |
| Problem reports | [Problem Reports](../modules/problem-reports.md) | `ubigo-fake-backend`, `problem-reports` | 2, 2 | Until the account is deleted, or reset | One report per delivered order, with its refund ([FND-82](../decisions/project-foundation.md#fnd-82--reporting-a-problem-with-an-order-and-refunds), [FND-100](../decisions/project-foundation.md#fnd-100--rules-the-extended-features-need)); starts empty |
| News cursors | [Notifications](../modules/notifications.md) | `ubigo-fake-backend`, `news-cursors` | 1, 1 | Until reset | Per customer: when the fake push service last read the Credits, Membership, Problem Reports and Group Orders fakes for news, so each piece of news is told once ([FND-100](../decisions/project-foundation.md#fnd-100--rules-the-extended-features-need), U192); starts empty |
| Sample shops switch | [Restaurants](../modules/restaurants.md) | `ubigo-fake-backend`, `sample-shops` | 1, 1 | Until reset | One record: whether discovery and search list the sample shops, which Demo turns on; seeded off, so the mockups' screens show the mockups' eight restaurants |
| Notifications list | [Notifications](../modules/notifications.md) | `ubigo-device`, `notifications` | 2, 1 | Until sign-out, account deletion or reset | Order updates and support replies, newest first, each read or unread ([FND-40](../decisions/project-foundation.md#fnd-40--notifications-list)) |
| Notification settings | [Notifications](../modules/notifications.md) | `ubigo-device`, `notification-settings` | 2, 1 | Until changed or reset | Order updates and support messages ([REQ-PROF-4](../requirements.md#profile)) |
| Simulated clock's anchor and speed | [System](../modules/system.md) | `ubigo-fake-backend`, `clock` | 1, 1 | Until reset | So progress continues across restarts |
| Each store's schema version and seed version | [System](../modules/system.md) | `ubigo-fake-backend`, `meta`, and `ubigo-device`, `meta` | 1, none | Until reset | One record per store, keyed by the store's name. Two `meta` stores, one in each database, are **Approved (FND-53)** |

## Persisted records

As in DeliveriesSimulator, nothing is stored directly
([O-1](../decisions/project-foundation.md#o-1--deliveriessimulator-stack-and-style)). Each stored
record has its own `Persisted*` type in Infrastructure, such as `PersistedOrder`,
`PersistedAddress`, `PersistedChat` and `PersistedCart`. A repository maps each persisted record to
its application record and back, so storage shapes never reach the core
([layers](../architecture/layers.md#data-and-mapping-flow)).

- Each persisted record holds its `schemaVersion`, starting at 1.
- Times are stored as ISO-8601 UTC strings and money as whole lek, so the records read the same as
  the backend's JSON would
  ([O-3](../decisions/project-foundation.md#o-3--backend-api-conventions)).
- A record is checked when read, as JSON from outside is; a record that fails the check is a typed
  failure, not a crash.

## Change rules

Stored data carries a schema version, and a new release migrates older data when it loads it, as in
DeliveriesSimulator
([O-1](../decisions/project-foundation.md#o-1--deliveriessimulator-stack-and-style)). Each store's
records hold their schema version, the database's own version follows them, and a chain of
migrations reads older records. A record with a later version than the release knows is refused.

**Approved (FND-44):** because fake-backend data is demo data, a record
no migration can read resets the fake backend to the sample data, with a banner saying so. Device
data is treated more carefully: an unreadable cart or current address is dropped, and an unreadable
session signs the customer out, so the app never fails to start.

As built in I02, the `ubigo-fake-backend` database goes back to its sample data as a whole, and
`FakeBackendData.wasResetForUnreadableData()` tells the shell's banner feed to show the banner,
"The demo data was reset", before any other banner ([UI](../ui/README.md#notification-banners));
in `ubigo-device`
each unreadable record is dropped, so a dropped session is a signed-out customer. A store whose
seed version in `meta` differs from the release's is seeded again.

## Code map

| Path | Purpose | Status |
|---|---|---|
| `src/infrastructure/system/fake-backend/` | Both databases, `ubigo-fake-backend` and `ubigo-device`, the store registry and handles, the shared IndexedDB helpers, the migration chain, and reset | Implemented |
| `src/infrastructure/system/time/persisted-clock-anchor.ts` | The `clock` store and its persisted anchor | Implemented |
| `src/infrastructure/<module>/` | Each module's persisted records and repositories, listed on its page | Implemented |
