# Data

Owns what data the app keeps on the device, where it lives, and how it changes between releases.

## Version and status

- **Design version:** `D0.2.0`.
- **Status:** Approved for the fakes' state on the device, in IndexedDB, with a reset, in
  [FND-30](../decisions/project-foundation.md#fnd-30--fake-backend-state-is-kept-on-the-device),
  and for the persisted-record style of DeliveriesSimulator in
  [FND-2](../decisions/project-foundation.md#fnd-2--stack-and-architecture-style)
  ([O-1](../decisions/project-foundation.md#o-1--deliveriessimulator-stack-and-style)). The
  database names, stores and versions below are **Approved (FND-44)**.
  Implemented in the foundations initiative (I02)
  ([P-4](../decisions/project-foundation.md#p-4--epics-of-the-first-two-initiatives),
  [I02-E04-001](../../backlogs/I02-foundations/I02-E04-fake-backend/I02-E04-001-fake-storage-engine.md)).
  Details first settled in the I02 code are marked **Proposed (builder's call)**, pending the I02
  stage gate
  ([open decisions](../governance/open-decisions.md#builders-calls-pending-the-i02-stage-gate)).

## Current design

Data lives on the device, in IndexedDB, as in DeliveriesSimulator
([FND-30](../decisions/project-foundation.md#fnd-30--fake-backend-state-is-kept-on-the-device)).
The code reaches it through ports defined in Application.Core and implemented in Infrastructure
([layers](../architecture/layers.md)). There are two kinds of data, kept apart because they have
different futures.

**Approved (FND-44):**

| Kind | IndexedDB database | Holds | With the real backend (I04) |
|---|---|---|---|
| Fake-backend data | `ubigo-fake-backend` | What the server would hold: accounts, addresses, orders, ratings and each restaurant's rating tally, chats, and the simulated clock's anchor | Goes away: the backend holds it |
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

**Proposed (builder's call):** both databases are served by one engine in System's fake backend,
`IndexedDbFakeBackendData`, through which the device stores (session, cart, current address,
notifications and their settings) are also reached. When the backend fakes go in I04, the part of
the engine that serves `ubigo-device` stays, and the `ubigo-fake-backend` part goes.

## Data ownership

**Approved (FND-44)** stores, one owner each:

| Data | Owner | Database and store | Lifetime | Notes |
|---|---|---|---|---|
| Accounts and profiles | [Account](../modules/account.md) | `ubigo-fake-backend`, `accounts` | Until the account is deleted or demo data is reset | Seeded with a demo customer |
| Session | [Account](../modules/account.md) | `ubigo-device`, `session` | Until sign-out, account deletion or reset | One at a time |
| Saved addresses | [Addresses](../modules/addresses.md) | `ubigo-fake-backend`, `addresses` | Until removed, the account is deleted, or reset | Per account |
| Current address and the addresses added before sign-in | [Addresses](../modules/addresses.md) | `ubigo-device`, `current-address` | Until changed or reset; kept at sign-out ([REQ-SIGN-11](../requirements.md#sign-in-and-account)); the addresses added before sign-in move to the account at sign-in ([REQ-ADDR-9](../requirements.md#delivery-address)) | Set before sign-in is allowed ([FND-14](../decisions/project-foundation.md#fnd-14--when-sign-in-is-required)) |
| Restaurants and menus | [Restaurants](../modules/restaurants.md) | Not stored: sample data in the code | The release | Whether they are open is worked out from the clock |
| Cart | [Cart](../modules/cart.md) | `ubigo-device`, `cart` | Until the order is placed, the cart is emptied, or reset; kept at sign-out ([REQ-SIGN-11](../requirements.md#sign-in-and-account)) | One restaurant ([P-1](../decisions/project-foundation.md#p-1--customer-journey-for-the-first-release)) |
| Orders and their status changes | [Orders](../modules/orders.md) | `ubigo-fake-backend`, `orders` | Until reset | Status is worked out from the stored timeline and the clock |
| Driver and route of an order | [Tracking](../modules/tracking.md) | Not stored: worked out from the order and the map | — | |
| Ratings | [Ratings](../modules/ratings.md) | `ubigo-fake-backend`, `ratings` | Until the account is deleted, or reset | One per delivered order |
| Rating tallies | [Restaurants](../modules/restaurants.md), fed by [Ratings](../modules/ratings.md) through the Ratings ──> Restaurants edge; **Proposed (builder's call)**, in place of System | `ubigo-fake-backend`, `rating-tallies` | Until reset | Per restaurant: the number and sum of new food scores, added to the seeded ratings ([FND-37](../decisions/project-foundation.md#fnd-37--public-restaurant-ratings)) |
| Chats and messages | [Support](../modules/support.md) | `ubigo-fake-backend`, `chats` | Until the account is deleted, or reset | Including the fake agent's pending replies |
| Notifications list | [Notifications](../modules/notifications.md) | `ubigo-device`, `notifications` | Until sign-out, account deletion or reset | Order updates and support replies, newest first, each read or unread ([FND-40](../decisions/project-foundation.md#fnd-40--notifications-list)) |
| Notification settings | [Notifications](../modules/notifications.md) | `ubigo-device`, `notification-settings` | Until changed or reset | Order updates and support messages ([REQ-PROF-4](../requirements.md#profile)) |
| Simulated clock's anchor and speed | [System](../modules/system.md) | `ubigo-fake-backend`, `clock` | Until reset | So progress continues across restarts |
| Each store's schema version and seed version | [System](../modules/system.md) | `ubigo-fake-backend`, `meta`, and `ubigo-device`, `meta` | Until reset | One record per store, keyed by the store's name. Two `meta` stores, one in each database, are **Proposed (builder's call)** |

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
