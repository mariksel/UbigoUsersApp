# System Overview

Owns what the Ubigo Users App is for, where it ends, and who and what it deals with. Details
belong in the linked requirements, architecture, module, and decision pages.

## Version and status

- **Design version:** `D0.1.1`.
- **Status:** Drafted on 2026-12-03 from the
  [project foundation decisions](../decisions/project-foundation.md) in I01-E02 (design docs).
  Approved at the I01 stage gate on 2026-12-03
  ([FND-44](../decisions/project-foundation.md#fnd-44--builders-proposals-approved-at-the-i01-gate)).
  The foundations initiative (I02) Implemented the fakes and the shell; the customer's screens
  are Planned for I03.

## Purpose and boundary

The Ubigo Users App is the customer app of the Ubigo food-delivery platform in Albania
([FND-5](../decisions/project-foundation.md#fnd-5--who-the-app-is-for),
[FND-11](../decisions/project-foundation.md#fnd-11--launch-market)). A customer chooses a
delivery address, finds a restaurant, orders food, pays the driver in cash, and follows the
order until it arrives, in a flow like Wolt, Uber Eats and DoorDash
([FND-6](../decisions/project-foundation.md#fnd-6--reference-apps-for-the-customer-flow),
[FND-7](../decisions/project-foundation.md#fnd-7--first-release-scope)). What it must do is
listed in the [requirements](../requirements.md).

It is an Angular app. The released app runs on Android and iOS, packaged with Capacitor, and on
the web, phone first
([FND-1](../decisions/project-foundation.md#fnd-1--product-and-platforms)). Until the
production-readiness initiative it is a pure web app that targets Chrome only
([FND-32](../decisions/project-foundation.md#fnd-32--supported-browsers-and-devices-for-now),
[FND-33](../decisions/project-foundation.md#fnd-33--native-work-moves-to-the-release-initiative)).

**Inside the boundary:**

- The customer journey of the first release: sign-in, delivery address, discovery, restaurant
  and menu, cart, checkout, tracking, after delivery, and profile
  ([FND-7](../decisions/project-foundation.md#fnd-7--first-release-scope)).
- In-app support chat, the only way to get help
  ([FND-17](../decisions/project-foundation.md#fnd-17--contact-and-support)).
- Fakes for every outside service, with their sample data, simulated progress and stored state,
  and the demo controls that drive them
  ([FND-21](../decisions/project-foundation.md#fnd-21--how-the-backend-is-mocked),
  [FND-27](../decisions/project-foundation.md#fnd-27--outside-services-are-fakes-for-now),
  [FND-30](../decisions/project-foundation.md#fnd-30--fake-backend-state-is-kept-on-the-device)).

**Outside the boundary:**

- The Ubigo backend, Ubigo.BackendV0, and everything it runs: orders, dispatch, drivers,
  restaurants and support work
  ([FND-3](../decisions/project-foundation.md#fnd-3--backend-and-independence-from-it)).
- The restaurant portal, the driver app, and the tools support agents use (O-2).
- Real providers for maps, SMS, push notifications, device location and chat delivery; they are
  chosen in the production-readiness initiative (I05)
  ([FND-25](../decisions/project-foundation.md#fnd-25--maps),
  [FND-27](../decisions/project-foundation.md#fnd-27--outside-services-are-fakes-for-now),
  [FND-35](../decisions/project-foundation.md#fnd-35--real-providers-are-chosen-in-i05)).
- Payment providers: customers pay cash on delivery only
  ([FND-8](../decisions/project-foundation.md#fnd-8--payment)).

## Actors and external surfaces

| Actor or system | Surface | Purpose |
|---|---|---|
| Customer | The app on a phone, tablet or the web (Chrome only for now) | Order food from restaurants, pay the driver in cash, follow the order, get help (FND-5, FND-7, FND-32) |
| Ubigo support agent | The other end of the in-app support chat; works in Ubigo's own tools, outside this app | Answer the customer's questions and handle orders the customer can no longer cancel (FND-16, FND-17) |
| Restaurant | Seen only through order status; no contact from the app | Accepts an order with a preparation time or declines it with a reason, then prepares it (FND-15, FND-17) |
| Driver | Seen only through order status and the live position on the map; no contact from the app | Picks up the order and delivers it, collecting cash (FND-7, FND-8, FND-17) |
| Ubigo backend (Ubigo.BackendV0) | External system behind ports; faked inside the app for now | Accounts, addresses, restaurants and menus, orders, tracking, ratings, support chat and notifications (FND-3, FND-21) |
| Outside services | Ports with fakes: SMS codes, push notifications, device location, maps | Sign-in codes, order and chat alerts, picking a location, the address pin and the live driver (FND-25, FND-27) |

## High-level flow

This outline follows the customer journey of P-1, approved as
[FND-7](../decisions/project-foundation.md#fnd-7--first-release-scope). The rules of each step
are in the [requirements](../requirements.md).

```text
Customer
  │
  ├─ 1. Delivery address ── device location or pin on the map (fake, synthetic map)
  ├─ 2. Discover ── restaurants that deliver to the address; search, categories
  ├─ 3. Restaurant and menu ── items, options, add-ons
  ├─ 4. Cart ── one restaurant; quantities; note
  │        (no sign-in needed up to here, FND-14)
  ├─ 5. Checkout ── address, price breakdown in ALL, cash on delivery
  ├─ 6. Sign in, if not yet ── +355 phone number and SMS code (fake: code on screen)
  ├─ 7. Place order
  │
  ▼
Order ── Waiting for the restaurant ──┬── Declined (with a reason)
         (customer may cancel)        │
                                      └── Preparing (with a preparation time)
                                              │
                                              ▼
                                         On the way ── live driver on the map
                                              │
                                              ▼
                                          Delivered ── pay cash; receipt, rate, reorder

Throughout: support chat; notifications as in-app banners and a list behind the bell; profile.
Behind every step: ports, answered by in-app fakes that keep their state on the device.
```

The status names after placing are set in the requirements and approved in
[FND-44](../decisions/project-foundation.md#fnd-44--builders-proposals-approved-at-the-i01-gate).

## Relationship to Ubigo.BackendV0

The backend is the sibling Ubigo.BackendV0 repository, unfinished, and the app is built so it can
be finished first
([FND-3](../decisions/project-foundation.md#fnd-3--backend-and-independence-from-it)).

- **The backend has no customer API in V0.** A customer-facing ordering client is outside its
  approved V0 scope. Customers have no accounts there; a customer is a record owned by one
  restaurant, and restaurant staff create customers and orders. No customer API, customer push
  or customer tracking is implemented, designed or planned
  ([O-2](../decisions/project-foundation.md#o-2--the-backend-excludes-a-customer-facing-app-in-v0)).
- **Steps the backend does not have:** phone and SMS sign-in for customers (its sign-in is email
  and password for staff and drivers), restaurant accept or decline, customer cancellation, a
  public restaurant list with opening hours, menus with options, customer push, shared driver
  location, and support chat. The fakes define these first
  ([FND-9](../decisions/project-foundation.md#fnd-9--sign-up-and-sign-in-method),
  [FND-15](../decisions/project-foundation.md#fnd-15--restaurant-accepts-or-declines),
  [FND-17](../decisions/project-foundation.md#fnd-17--contact-and-support)).
- **What already matches:** cash on delivery in ALL, +355 phone numbers, the 16 Albanian cities,
  and the Europe/Tirane time zone
  ([FND-8](../decisions/project-foundation.md#fnd-8--payment),
  [FND-11](../decisions/project-foundation.md#fnd-11--launch-market)).
- **The app runs on in-app fakes.** Each backend capability is a port with an in-memory fake that
  stores its state on the device; nothing else needs to run, and the app works offline
  ([FND-21](../decisions/project-foundation.md#fnd-21--how-the-backend-is-mocked),
  [FND-30](../decisions/project-foundation.md#fnd-30--fake-backend-state-is-kept-on-the-device)).
  The design is in the [fake backend](../integrations/fake-backend.md) page.
- **Integration is designed in I04.** No API contract is written for the backend team now. The
  backend integration initiative designs the integration when it starts and writes the HTTP
  adapters that replace the fakes
  ([FND-22](../decisions/project-foundation.md#fnd-22--backend-contract-timing-and-the-mock-in-foundations)).
  Its conventions are known: routes under `/v0/`, camelCase JSON, numeric enums, ISO-8601 UTC
  times, two error formats, an idempotency key on each command, its own JWT auth, push through
  FCM, one SignalR hub for driver locations, and no CORS yet
  ([O-3](../decisions/project-foundation.md#o-3--backend-api-conventions)).

## Capability map

The [module map](../modules/README.md) says what each module owns:

- [System](../modules/system.md)
- [Account](../modules/account.md)
- [Addresses](../modules/addresses.md)
- [Restaurants](../modules/restaurants.md)
- [Cart](../modules/cart.md)
- [Orders](../modules/orders.md)
- [Tracking](../modules/tracking.md)
- [Ratings](../modules/ratings.md)
- [Support](../modules/support.md)
- [Notifications](../modules/notifications.md)
- [Maps](../modules/maps.md)
- [Demo](../modules/demo.md)

## Related source and records

- [Requirements](../requirements.md)
- [Architecture overview](../architecture/overview.md)
- [UI](../ui/README.md)
- [Integrations](../integrations/README.md)
- [Implementation roadmap](../roadmap/implementation-roadmap.md)
- [Open decisions](../governance/open-decisions.md)
- [Project foundation decisions](../decisions/project-foundation.md)
