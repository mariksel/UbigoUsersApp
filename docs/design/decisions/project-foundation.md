# Project foundation decisions

Owns the decisions that found the Ubigo Users App: what it is, who it serves, its scope, and how it
is built. It is a working record during requirements gathering. Its content will be split into the
owning design pages once the design-doc tree exists.

Evidence vocabulary, as in DeliveriesSimulator: Observed, Approved, Implemented, Planned,
Undecided, Superseded.

## Approved decisions

### FND-1 — Product and platforms

- **Approved:** 2026-12-03, by the user.
- **Decision:** The Ubigo Users App is an Angular app packaged with Capacitor for Android and iOS.
  It also runs on the web and on tablets.
- **Layout:** Mobile first. On tablet and web it looks roughly like the tablet version.

### FND-2 — Stack and architecture style

- **Approved:** 2026-12-03, by the user.
- **Decision:** Use the same stack and architecture style as the sibling DeliveriesSimulator
  repository.
- **Note:** What that covers in detail is recorded under Observed findings, O-1. Where the app
  needs something DeliveriesSimulator does not have (network, auth, native plugins), a new
  decision is required.

### FND-3 — Backend and independence from it

- **Approved:** 2026-12-03, by the user.
- **Decision:** The backend is the sibling Ubigo.BackendV0 repository. It is unfinished. The app
  is developed against a mocked backend, so that the app can be finished before the backend.

### FND-4 — First step and way of working

- **Approved:** 2026-12-03, by the user.
- **Decision:** The first step is to analyse both projects and plan the docs, the design and the
  backlog. Questions go to the user one at a time; nothing is assumed. Each answer is recorded here
  as it is given.

### FND-5 — Who the app is for

- **Approved:** 2026-12-03, by the user, answering U1.
- **Decision:** The users are customers who order food from restaurants through the Ubigo
  delivery platform.
- **Consequence:** This goes beyond the backend's approved V0 scope (O-2). The app needs customer
  functionality and an API that the backend has not designed yet; the mock defines it first.

### FND-6 — Reference apps for the customer flow

- **Approved:** 2026-12-03, by the user, answering U2.
- **Decision:** The customer flow is similar to food-delivery apps such as Wolt, DoorDash and
  Uber Eats.
- **Amended:** 2026-12-03 — the user clarified that "ubigo eats" meant Uber Eats (U3).
- **Note:** The concrete steps are proposed in P-1 and are not approved until the user confirms
  them.

### FND-7 — First-release scope

- **Approved:** 2026-12-03, by the user, answering U4.
- **Decision:** All nine steps of P-1 are in the first release: sign up and sign in, delivery
  address, discover, restaurant and menu, cart, checkout, tracking (including push notifications
  and the live driver map), after delivery (history, receipt, reorder, rating), and profile.
- **Open details:** each step's specifics (for example the sign-in method and the payment
  methods) are decided one at a time in later records.
- **Extended:** 2026-12-04 by FND-54 to FND-97, which add features to the finished app; among
  them, FND-55 lets one cart and delivery combine several restaurants.

### FND-8 — Payment

- **Approved:** 2026-12-03, by the user, answering U5.
- **Decision:** Customers pay cash on delivery only. There is no card payment and no payment
  provider in the first release.
- **Consequence:** Checkout confirms the order and shows what to pay in cash. This matches the
  backend today (cash, ALL).
- **Reopened:** 2026-12-04 by FND-78, which introduces card payment for the membership, and
  replaced by FND-79: orders are paid by card or cash.

### FND-9 — Sign-up and sign-in method

- **Approved:** 2026-12-03, by the user, answering U6.
- **Decision:** Customers sign up and sign in with their phone number and a one-time SMS code.
  No email and password, no Google, no Apple in the first release.
- **Consequence:** The phone number is the customer's identity. The mock auth API sends and
  verifies codes. The backend's sign-in today is email and password, for staff and drivers only.

### FND-10 — Languages

- **Approved:** 2026-12-03, by the user, answering U7.
- **Decision:** The app is in English only in the first release.
- **Builder's call (not user-approved):** UI text is kept in one place rather than written into
  templates, so another language can be added later without rewriting screens. The user can
  overrule this.

### FND-11 — Launch market

- **Approved:** 2026-12-03, by the user, answering U8.
- **Decision:** The app launches in Albania only.
- **Consequence, matching the backend:** prices in Albanian Lek (ALL), phone numbers with the +355
  prefix, addresses in the 16 Albanian cities the backend accepts, time zone Europe/Tirane.

### FND-12 — Visual design

- **Approved:** 2026-12-03, by the user, answering U9.
- **Decision:** A brand exists (such as logo, colours or fonts) but no screen designs. The screens
  are designed as part of this work, using the brand, with mockups for the user to approve.

### FND-13 — Font

- **Approved:** 2026-12-03, by the user, answering U11.
- **Decision:** The app uses Poppins.

### FND-14 — When sign-in is required

- **Approved:** 2026-12-03, by the user, answering U12.
- **Decision:** A customer can set an address, browse restaurants and menus, and fill the cart
  without signing in. Sign-in by phone and SMS code (FND-9) is required when placing the order.

### FND-15 — Restaurant accepts or declines

- **Approved:** 2026-12-03, by the user, answering U13.
- **Decision:** A placed order waits for the restaurant. The customer sees that it is waiting,
  then that it was accepted (with the preparation time) or declined (with a reason).
- **Consequence:** This step does not exist in the backend; the mock defines it first.

### FND-16 — Customer cancellation

- **Approved:** 2026-12-03, by the user, answering U14.
- **Decision:** A customer can cancel an order in the app only while it waits for the restaurant
  to accept it (FND-15). After acceptance, the customer has to contact support.

### FND-17 — Contact and support

- **Approved:** 2026-12-03, by the user, answering U15.
- **Decision:** The only way to get help is chat with support. There are no call buttons, no
  driver contact and no restaurant contact in the app.
- **Amended:** 2026-12-04 by FND-90: the customer can chat by text with the driver while an
  order is on its way. Help is still only through the support chat, with no calls.
- **Amended:** 2026-12-03 — U16 answered: the chat is built into the app, with its messages going
  through Ubigo's own backend API. The mock provides that API until the backend builds it.

### FND-18 — Five initiatives

- **Approved:** 2026-12-03, by the user, answering U17 in part.
- **Decision:** The work is split into five initiatives, in this order:
  1. **Design and requirements gathering.**
  2. **Foundations:** the essential structures and the architecture for the rest of the
     implementation.
  3. **Full implementation of all features without the backend** (against the mock).
  4. **Integration with the backend.**
  5. **Finishing:** making sure everything is ready for production.
- **Not yet decided:** IDs, epics, and how each initiative closes; asked one at a time.

### FND-19 — Dates and urgency

- **Approved:** 2026-12-03, by the user, answering the rest of U17.
- **Decision:** There are no fixed dates. The first two initiatives (design and requirements,
  and foundations) must be finished today, 2026-12-03, so implementation can start as soon as
  possible.

### FND-20 — Docs and backlog system

- **Approved:** 2026-12-03, by the user, answering U18.
- **Decision:** Use DeliveriesSimulator's documentation system: the design-doc tree, `FND-n`
  decision records, and the governance pages (code style, document governance, versioning, open
  decisions). The backlog is lighter: no priority folders and no archive index files. The
  initiative and epic files list their items. The exact shape is proposed in P-3.

### FND-21 — How the backend is mocked

- **Approved:** 2026-12-03, by the user, answering U19.
- **Decision:** Fakes inside the app. Each backend capability is a port (an abstract class, as in
  DeliveriesSimulator), with an in-memory fake adapter used until the backend exists. Nothing
  needs to run besides the app, and it works offline on a device.
- **Considered and not chosen:** a separate mock server following an OpenAPI contract; request
  interception with Mock Service Worker.
- **Consequence:** The HTTP adapters for the real backend are written in the backend integration
  initiative.

### FND-22 — Backend contract timing and the mock in foundations

- **Approved:** 2026-12-03, by the user, answering U20.
- **Decision:** No API contract is written for the backend team now. The backend integration is
  designed when the integration initiative starts.
- **Decision:** The focus now is the foundations and the mocked features. All the mocked backend
  API infrastructure belongs to the foundations initiative, so the feature initiative is only
  about implementing features.
- **Reading, open to correction:** the foundations deliver every port the features need and its
  in-memory fake, with fake data and simulated progress (restaurant accepts, driver moves, chat
  replies). The feature initiative builds the screens and use cases on top of them.

### FND-23 — Visual design in the design initiative

- **Approved:** 2026-12-03, by the user, answering U21.
- **Decision:** The design initiative produces the design system (colours, type, spacing, core
  components) and mockups of key screens: home, restaurant and menu, cart and checkout, and
  tracking, on phone and tablet. The remaining screens are designed inside each feature epic.

### FND-24 — App identity

- **Approved:** 2026-12-03, by the user, answering U22.
- **Decision:** Store name "Ubigo". App ID (Android package and iOS bundle ID) `io.ubigo.app`.

### FND-25 — Maps

- **Approved:** 2026-12-03, by the user, answering U23.
- **Decision:** For now the app uses a synthetic, mocked map for the address pin and the live
  driver. The real map service is decided at the end.
- **Consequence:** The map is a port with a synthetic adapter, so a real provider can replace it
  without changing the features.

### FND-26 — Source repository

- **Approved:** 2026-12-03, by the user, answering U24.
- **Decision:** A local git repository for now. The remote is decided later.

### FND-27 — Outside services are fakes for now

- **Approved:** 2026-12-03, by the user, answering U25.
- **Decision:** Every outside service is a port with a fake until the end: the backend API, SMS
  codes, push notifications, device location, chat delivery, and maps (FND-25). No native plugin
  or third-party SDK is added in the foundations or feature initiatives. Real providers are
  decided at the end.
- **Examples of fakes:** the SMS code is shown on screen; a push notification appears as an
  in-app banner; location is picked on the synthetic map.

### FND-28 — Stage gates

- **Approved:** 2026-12-03, by the user, answering U26.
- **Decision:** Each initiative ends with a stage-gate epic, as in DeliveriesSimulator. The gate
  passes when the user approves, the docs match the code, and the full `npm run check` passes.

### FND-29 — Theme

- **Approved:** 2026-12-03, by the user, answering U27.
- **Decision:** Light theme only. Colours are tokens, so a dark theme can be added later.

### FND-30 — Fake backend state is kept on the device

- **Approved:** 2026-12-03, by the user, answering U28.
- **Decision:** The fakes store their state on the device (IndexedDB, as in DeliveriesSimulator):
  account, addresses, orders, chat. It survives closing and reopening the app. A "reset demo
  data" option restores the sample data.

### FND-31 — Package versions

- **Approved:** 2026-12-03, by the user, answering U31.
- **Decision:** Match DeliveriesSimulator's pinned versions (Angular 22.2.4, Analog Vite plugin
  2.9.5, and the same tooling versions), plus Capacitor 9.0.0. Pinned exactly. Upgrades come
  later.
- **Amended:** 2026-12-04 by FND-101: until I03 is complete the stack is the devbox set, on
  Angular 21.2.26 and Node 22.21; the return to Angular 22 comes after I03.

### FND-32 — Supported browsers and devices for now

- **Approved:** 2026-12-03, by the user, answering U32.
- **Decision:** For now the app targets Chrome only. Other browsers and the minimum Android and
  iOS versions are settled in the production-readiness initiative (I05), when preparing for
  release.
- **Consequence:** Playwright runs Chromium only, at phone, tablet and desktop sizes.

### FND-33 — Native work moves to the release initiative

- **Approved:** 2026-12-03, by the user, answering U33.
- **Decision:** No Capacitor in the foundations. Capacitor, the Android and iOS projects for
  `io.ubigo.app`, and all native work are added in the production-readiness initiative (I05).
  Until then the app is a pure web app, tested in Chrome (FND-32).
- **Amends P-4:** I02-E02 (Capacitor shell) is removed from the foundations; its work moves to
  I05. FND-1 (Android and iOS via Capacitor) and FND-24 (app identity) still stand.

### FND-34 — How the design initiative closes

- **Approved:** 2026-12-03, by the user, answering U34.
- **Decision:** I01 closes when the user approves the docs, the mockups and the backlog, and the
  manual doc validation passes (links, tables, line lengths, no private paths). The "docs match
  the code" and `npm run check` parts of FND-28 apply from the I02 gate onward.

### FND-35 — Real providers are chosen in I05

- **Approved:** 2026-12-03, by the user, answering U35.
- **Decision:** "At the end" in FND-25 and FND-27 means the production-readiness initiative
  (I05). The real map, SMS, push and location providers are chosen and integrated there, together
  with Capacitor and native work (FND-33).

### FND-36 — Key screen mockups approved

- **Approved:** 2026-12-03, by the user ("mockups look good"), at the I01 stage gate.
- **Decision:** The look and layout of the key screen mockups in `docs/design/ui/mockups/` are
  approved. Where a mockup disagrees with the requirements, the user decides each case
  separately (U36 onward).

### FND-37 — Public restaurant ratings

- **Approved:** 2026-12-03, by the user, answering U36.
- **Decision:** Restaurants show a public star rating: the average score and the number of
  ratings, on restaurant cards and the restaurant page, built from customers' food ratings. Fake
  data for now.

### FND-38 — Sign-in at checkout returns to checkout

- **Approved:** 2026-12-03, by the user, answering U37.
- **Decision:** After a guest signs in with the SMS code at checkout, the app returns to checkout
  and the customer taps "Place order" again. Signing in does not place the order. The sign-in
  code mockup changes accordingly.

### FND-39 — Cart totals

- **Approved:** 2026-12-03, by the user, answering U38.
- **Decision:** The cart shows the item subtotal, the delivery fee and the total, as in the
  mockup. This replaces the proposal of a subtotal only.

### FND-40 — Notifications list

- **Approved:** 2026-12-03, by the user, answering U39.
- **Decision:** The bell on the home screen opens a list of past notifications (order updates
  and support replies) with an unread marker. The list is kept on the device. Banners still
  appear as notifications arrive.

### FND-41 — "Driver", not "courier"

- **Approved:** 2026-12-03, by the user, answering U40.
- **Decision:** The person who delivers is called the "driver" everywhere: screens, code and docs,
  matching the backend. The mockups' "courier" changes to "driver".

### FND-42 — Brand colours

- **Approved:** 2026-12-03, by the user, answering U30 for P-2.
- **Decision:** Green `#1E6F4D` for all buttons and actions; orange `#FF7A00` only for highlights
  (stars, the driver, the current step, badges), with dark text on it, because white on orange
  fails contrast. The brighter `#3DB54A` and `#F36A06` are not used.

### FND-43 — Backlog shape

- **Approved:** 2026-12-03, by the user, answering U30 for P-3.
- **Decision:** The lighter backlog as built: initiative folder, epic folder, one file per item;
  status and priority are fields; no priority or archive folders; finished items stay in place;
  same IDs and statuses as DeliveriesSimulator.

### FND-44 — Builder's proposals approved at the I01 gate

- **Approved:** 2026-12-03, by the user ("go"), at the I01 stage gate.
- **Decision:** Every statement marked "Proposed (builder's call)" in the design docs, the design
  system and the backlog is approved as written on 2026-12-03, as amended by FND-36 to FND-43.
  The summary shown to the user covered sign-in, addresses, discovery and menu, cart and
  checkout, tracking, after delivery, profile, chat, notifications, the fake backend and the
  architecture.
- **Also approved, the small mockup mismatches:** the fake sample data uses the mockups'
  restaurants, fees and pizza sizes; the SMS resend wait is 30 seconds; the tablet test size is
  1366×1024, as in the mockups.

### FND-45 — Local checkpoint commits

- **Approved:** 2026-12-03, by the user, answering U41.
- **Decision:** Local git commits (no remote) are made as checkpoints: one for the closed I01,
  then one each time an I02 epic passes `npm run check`.

### FND-46 — The demo decline control arms the next order

- **Approved:** 2026-12-03, by the user, answering U42.
- **Decision:** The demo page's decline control declines the next order placed, when the
  restaurant answers, as the fake-backend design says. It does not decline an order already
  waiting. I02-E04-013's criterion is corrected to match.

### FND-47 — The demo advance control moves to the next status

- **Approved:** 2026-12-03, by the user, answering U43.
- **Decision:** One press of the demo page's advance control moves the order to its next visible
  status (REQ-DEMO-6), moving every later step by the same amount. Steps with no status of their
  own, such as assigning the driver, are brought forward with it. The fake-backend design's
  "next step" wording is corrected to match.

### FND-48 — Real Tirana street names on the synthetic map

- **Approved:** 2026-12-03, by the user, answering U44.
- **Decision:** The synthetic map uses real Tirana street and river names, as the approved
  mockups and the demo address do (Rruga Myslym Shyri, Rruga e Kavajës, the Lana). Restaurants,
  people and the demo data stay fictional. Streets the code had given made-up names in the
  Tirana grid take real Tirana names. Street names for the other 15 cities' grids are left to the
  I02 stage gate.

### FND-49 — Failure codes keep the names the code uses

- **Approved:** 2026-12-03, by the user, answering U45.
- **Decision:** The app uses the failure code names the I02 code returns, such as
  `session.ended` and `signIn.wrongCode`, one prefix per module. They replace the
  `auth.signedOut` and `auth.codeInvalid` examples in the I01 failure contract. The backend's own
  codes are mapped onto them in I04.

### FND-50 — Read-only key screens in the foundations

- **Approved:** 2026-12-03, by the user, answering U46.
- **Decision:** Before I02 closes, every key mockup screen is built on its real route with the
  real components, showing live data from the fake backend: home, search, restaurant and menu,
  item options, address picker, cart, checkout, orders, tracking with the moving map, receipt,
  sign-in, profile, support chat and the notifications list. Browsing works; actions such as
  adding to the cart, placing an order or sending a message are shown but come alive in I03,
  which adds the behaviour to these screens rather than replacing them. The work is epic
  I02-E06.

### FND-51 — The demo sample order keeps the opening-hours rule

- **Approved:** 2026-12-03, by the user, answering U47.
- **Decision:** The demo page's "Place a sample order" places the mockups' Pizzeria Vesa order
  through the normal rules, so it is refused with `restaurant.closed` while Pizzeria Vesa is
  closed (outside 11:00 to 23:00 Tirana time). It does not bypass opening hours or fall back to
  another restaurant; the clock-speed control is the way to reach opening time.

### FND-52 — With no address chosen, browse at the device's location

- **Approved:** 2026-12-03, by the user, answering U48.
- **Decision:** Until the customer chooses a delivery address, Home, search, the restaurant page
  and the cart use the device's location, named by the map (in the fake, central Tirana by
  Skanderbeg Square), and the header shows that place. Checkout still asks for a full address.
  The shell resolves the place for these screens, since Restaurants and Cart may not use
  Addresses.

### FND-53 — I02 stage gate passed

- **Approved:** 2026-12-04, by the user, answering U49.
- **Decision:** The user ran the app in Chrome and approved the foundations stage. Every
  builder's call and mockup difference listed as pending the I02 stage gate in the open-decisions
  page is approved as built, including the street names of the other 15 cities (made up) and the
  component gallery without a map; the pages that marked them "Proposed (builder's call)" now
  mark them "Approved (FND-53)". I02 is closed and I03 may start.

### FND-54 — The finished app has more features, all production ready

- **Approved:** 2026-12-04, by the user, answering U50.
- **Decision:** The I03 backlog is not complete. The finished app contains more features than
  the nine journey steps of FND-7, and every feature is built production ready, not as a demo.
  Features named so far: several orders in progress at the same time; orders from different
  restaurants that arrive together, as if from one restaurant; promotions; credits. The rest of
  the feature list is gathered from the user one question at a time and recorded here; nothing is
  added by assumption. Earlier decisions that a new feature contradicts (such as cash only,
  FND-8) are reopened with the user, not changed silently.

### FND-55 — Building a delivery from several restaurants

- **Approved:** 2026-12-04, by the user, answering U51.
- **Decision:** A customer can build one delivery from several restaurants in two ways: a cart
  that holds items from several restaurants, checked out once; and, after placing an order,
  adding items from another restaurant to it while it is being prepared. This replaces the
  one-restaurant cart rule. How the parts arrive together is settled separately.

### FND-56 — One driver collects every part of a delivery

- **Approved:** 2026-12-04, by the user, answering U52.
- **Decision:** When one delivery holds food from several restaurants, a single driver picks up
  from each restaurant in turn and delivers everything in one drop. Each restaurant's preparation
  is timed so that its food is ready when the driver arrives, and food does not wait at the
  first stop.

### FND-57 — At most three restaurants, close together

- **Approved:** 2026-12-04, by the user, answering U53.
- **Decision:** One delivery combines at most three restaurants, and they must lie within a set
  distance of each other so the driver's route stays short and the food stays hot. The distance
  is 2 km (answering U54), measured in a straight line from the first restaurant in the cart, or
  from the placed order's restaurant when adding on after ordering, to each added restaurant
  (answering U55). When all of the first restaurant's items are removed, the next restaurant
  becomes the first, and any restaurant then out of range is flagged for the customer to remove
  (answering U56).

### FND-58 — Delivery fee for a delivery from several restaurants

- **Approved:** 2026-12-04, by the user, answering U57.
- **Decision:** The customer pays the first restaurant's normal delivery fee to their address,
  plus a fixed surcharge of 100 ALL for each extra restaurant, so three restaurants add 200 ALL
  (answering U58).

### FND-59 — One restaurant declining does not stop the others

- **Approved:** 2026-12-04, by the user, answering U59.
- **Decision:** In a delivery from several restaurants, if one restaurant declines while others
  accept, the accepted parts go ahead. The declined part is dropped, its items and its surcharge
  are taken off the total, and the customer is told why. If the first restaurant declines, the
  next restaurant becomes the base: the fee is recalculated as its normal fee to the customer plus
  100 ALL for each remaining extra restaurant, and may go up or down (answering U60).

### FND-60 — Adding a restaurant to a placed order

- **Approved:** 2026-12-04, by the user, answering U61.
- **Decision:** After placing an order, the customer can add items from another restaurant to the
  same delivery until the driver picks up the first restaurant's food. The limits of FND-57 and
  the fee of FND-58 apply. If the added restaurant cannot be ready by the planned pick-up, the app
  shows the new, later arrival time; only if the customer confirms is the whole delivery re-timed,
  otherwise nothing is added (answering U62).

### FND-61 — Cancelling a part of a combined delivery

- **Approved:** 2026-12-04, by the user, answering U63.
- **Decision:** In a delivery from several restaurants, each restaurant's part can be cancelled
  separately until that restaurant accepts it (FND-16 applied per part). The rest continues, with
  the total and fee recalculated as in FND-59.

### FND-62 — Tracking a combined delivery

- **Approved:** 2026-12-04, by the user, answering U64.
- **Decision:** A delivery from several restaurants is tracked on one screen with one arrival time
  and the driver's route through each restaurant to the customer. Each restaurant's part shows its
  own status (waiting, preparing, picked up, declined or cancelled).

### FND-63 — Rating a combined delivery

- **Approved:** 2026-12-04, by the user, answering U65.
- **Decision:** After a delivery from several restaurants, the customer gives food stars to each
  restaurant, each feeding that restaurant's public rating (FND-37), and one delivery rating for
  the driver.

### FND-64 — Up to five orders in progress at once

- **Approved:** 2026-12-04, by the user, answering U66.
- **Decision:** A customer can have up to five separate orders (deliveries) in progress at the
  same time, each tracked on its own. A sixth is refused until one is delivered, declined or
  cancelled. A combined delivery (FND-55) counts as one (answering U67).

### FND-65 — Kinds of promotions, and earned credits

- **Approved:** 2026-12-04, by the user, answering U68.
- **Decision:** The app supports promo codes typed at checkout, restaurant deals shown on the
  restaurant's card and menu, free or cheaper delivery, and an automatic first-order offer. It
  also has a credits system: customers earn credits, which they can spend like money. Also
  approved (answering U69): spend-X-save-Y discounts, time-limited campaigns (platform-wide or by
  category or time of day), combo and bundle deals set by a restaurant, and loyalty stamps per
  restaurant (every Nth order earns a reward). How each works is settled separately.

### FND-66 — How credits are earned

- **Approved:** 2026-12-04, by the user, answering U70.
- **Decision:** Customers earn credits as cashback on delivered orders, as refunds or goodwill
  from support when something goes wrong, and as rewards from promotions such as campaigns and
  loyalty stamps. Referral credits were offered and not chosen. There is no standing cashback:
  cashback exists only when a promotion offers it, at that promotion's own rate (answering U71).

### FND-67 — Spending credits at checkout

- **Approved:** 2026-12-04, by the user, answering U72.
- **Decision:** Credits are not used unless the customer chooses: at checkout the customer turns
  on "Use credits" and may choose how much to use. Credits can pay for everything, food, delivery
  fee and surcharges; if they cover the whole total, the driver collects nothing. Otherwise cash on
  delivery pays the rest (answering U73).

### FND-68 — Credits expire after 12 months

- **Approved:** 2026-12-04, by the user, answering U74.
- **Decision:** Each credit grant expires 12 months after it was earned, whatever its source. The
  app shows the credits that expire soon. Credits closest to expiry are spent first (answering
  U75).

### FND-69 — Credits come back when an order does not go ahead

- **Approved:** 2026-12-04, by the user, answering U76.
- **Decision:** Credits spent on an order that is declined or cancelled return to the balance
  with their original expiry dates, as if never spent; a grant whose expiry has passed in the
  meantime is expired. When only part of a combined delivery drops, the cash due goes down first;
  credits stay applied and come back only for the amount by which they exceed the new total
  (answering U77).

### FND-70 — Combining promotions

- **Approved:** 2026-12-04, by the user, answering U79 (U78 was a misclick and was asked again).
- **Decision:** Restaurant deals, combos, free or cheaper delivery and the other automatic
  promotions apply together on their own; on top of them, at most one promo code per order.
  Credits are a way of paying, not a promotion, so they can be used with any promotion.

### FND-71 — Promo code conditions

- **Approved:** 2026-12-04, by the user, answering U80.
- **Decision:** A promo code can carry any of these conditions, and the app checks each one and
  tells the customer which one stops a code from applying: start and end dates; a total number
  of uses and a number of uses per customer; a minimum food total; where it applies (certain
  restaurants, categories or cities, or the delivery fee only); and who can use it (new customers
  only, or specific customers it was sent to).

### FND-72 — Where promotions are shown

- **Approved:** 2026-12-04, by the user, answering U81.
- **Decision:** Promotions are shown as badges on restaurant cards and menu items, as banners at
  the top of Home, on an Offers page listing every current deal and campaign with the customer's
  own codes and stamps, and in a wallet in the profile with the credit balance, credits that
  expire soon, saved promo codes and loyalty stamps per restaurant.

### FND-73 — Scheduled orders, same day

- **Approved:** 2026-12-04, by the user, answering U82.
- **Decision:** Besides "as soon as possible", a customer can schedule an order for a delivery
  time slot later the same day, within the restaurant's opening hours. Slots are 15 minutes wide
  (for example 19:30 to 19:45). The restaurant accepts a scheduled order close to its preparation
  time, and the customer can cancel until then, as FND-16 (answering U83).

### FND-74 — Pickup

- **Approved:** 2026-12-04, by the user, answering U84.
- **Decision:** At checkout the customer chooses delivery or pickup. A pickup order has no
  delivery fee; the app shows the restaurant's address, a ready time and a "ready for pickup"
  status. Pickup is only for a single-restaurant order, and the customer pays in cash at the
  counter, with any credits chosen at checkout taken off (answering U85).
- **Amended:** 2026-12-04 by FND-100: pickup can also be paid by card in the app.

### FND-75 — Group orders

- **Approved:** 2026-12-04, by the user, answering U86.
- **Decision:** A host can start a group order and share a link; friends add their own items to
  one shared cart, each labelled with their name; the host places the order and pays. Only
  signed-in app users can join through the link (answering U87). A group order may include up to
  three restaurants under the same rules as any combined delivery (FND-55 to FND-63) (answering
  U88).

### FND-76 — Favourite restaurants and dishes

- **Approved:** 2026-12-04, by the user, answering U89.
- **Decision:** Customers can mark restaurants and dishes as favourites with a heart. The
  favourites appear in a list in the profile and in a row on Home.

### FND-77 — Sold-out items after ordering

- **Approved:** 2026-12-04, by the user, answering U90.
- **Decision:** When a restaurant finds an ordered item sold out, the customer gets an in-app
  prompt to approve a substitute the restaurant suggests, remove the item, or cancel the order.
  If the customer does not answer within 5 minutes, the item is removed and the total reduced
  (answering U91).

### FND-78 — Paid membership

- **Approved:** 2026-12-04, by the user, answering U92.
- **Decision:** The app offers a paid monthly membership giving free delivery above a minimum
  order and member-only deals. The membership is paid by card, which reopens FND-8's cash-only
  rule: card payment is introduced (answering U93). It costs 1,500 ALL a month and gives free
  delivery on orders above 700 ALL (answering U95). The 700 ALL is the food total before
  discounts, and only the base delivery fee is free; multi-restaurant surcharges still apply
  (answering U96). The first 14 days are a free trial, then it renews monthly; the member can
  cancel in the app at any time, and the benefits last until the end of the paid period
  (answering U97). Whether cards pay for orders is FND-79.

### FND-79 — Orders can be paid by card or cash

- **Approved:** 2026-12-04, by the user, answering U94.
- **Decision:** At checkout the customer pays by card (saved cards, paid in the app) or cash on
  delivery; credits work with both. This replaces FND-8's cash-only rule. The card payment
  provider is chosen with the other real providers (FND-35).

### FND-80 — Tipping the driver

- **Approved:** 2026-12-04, by the user, answering U98.
- **Decision:** Customers can tip the driver at checkout, after delivery together with the
  rating, or both; the whole tip goes to the driver. The quick choices are 5, 10 and 15% of the
  food total, or a custom amount. A tip added after delivery is paid by card or credits
  (answering U99).

### FND-81 — A service fee, and no other extra fees

- **Approved:** 2026-12-04, by the user, answering U100.
- **Decision:** Besides the delivery fee and multi-restaurant surcharges, an order has a service
  fee. A small-order fee, a busy-time fee and an extra long-distance fee were offered and not
  chosen. The service fee is 5% of the food total, at least 50 ALL and at most 200 ALL
  (answering U101).

### FND-82 — Reporting a problem with an order, and refunds

- **Approved:** 2026-12-04, by the user, answering U102.
- **Decision:** After delivery, the customer can report a problem from the order: a missing,
  wrong or damaged item, or a very late delivery, choosing the items and optionally adding a
  photo. Support reviews the report. A refund is given as credits, or back to the card if the
  order was paid by card. For a card-paid order the customer chooses credits (at once) or the
  card (in a few days); a cash order is always refunded as credits. A problem can be reported up
  to 24 hours after delivery (answering U103).

### FND-83 — Filters and sorting

- **Approved:** 2026-12-04, by the user, answering U104.
- **Decision:** Restaurant lists can be sorted (recommended, delivery time, rating, delivery fee,
  distance) and filtered with quick filters (open now, free delivery, has offers, rating 4.5 and
  above, under 30 minutes, member deals), by price level (restaurants tagged one to three
  levels), and by dietary options (vegetarian, vegan, gluten-free, halal).

### FND-84 — Dietary tags on dishes

- **Approved:** 2026-12-04, by the user, answering U105.
- **Decision:** Dishes carry dietary tags: vegetarian, vegan, gluten-free, halal and spicy.
  Allergen lists and a personal allergen filter were offered and not chosen.

### FND-85 — Public written reviews

- **Approved:** 2026-12-04, by the user, answering U106.
- **Decision:** A rating's comment can be published as a review on the restaurant page, showing
  the customer's first name and last initial, the date and the stars. Restaurants can reply, and
  Ubigo can hide abusive reviews. The customer chooses with a "Post as public review" switch,
  on by default; turned off, the comment stays private (answering U107).

### FND-86 — A marketplace of any kind of shop

- **Approved:** 2026-12-04, by the user, answering U108.
- **Decision:** Besides restaurants, the app sells from any kind of shop, such as groceries,
  pharmacies, flowers and electronics, making it a general delivery marketplace. One delivery can
  mix restaurants and shops, up to three stops under the combined-delivery rules (FND-55 to
  FND-63), where "restaurant" there means any restaurant or shop (answering U109). Other ways
  shops differ from restaurants are settled separately.

### FND-87 — Age-restricted products

- **Approved:** 2026-12-04, by the user, answering U110.
- **Decision:** Alcohol and tobacco are marked 18+. The customer confirms being 18 or over when
  ordering, and the driver checks ID at handover; without it, those items are not handed over.
  Pharmacies sell over-the-counter products only; prescription medicine is not listed (answering
  U111).

### FND-88 — Weighed goods only as fixed packs

- **Approved:** 2026-12-04, by the user, answering U112.
- **Decision:** Shops list goods normally sold by weight only as fixed packs at a fixed price
  (for example "Apples, 1 kg bag"). There is no ordering by estimated weight and no price change
  after weighing.

### FND-89 — Delivery instructions and leave at the door

- **Approved:** 2026-12-04, by the user, answering U113.
- **Decision:** Each saved address can hold free-text instructions for the driver, and the
  customer can choose "leave at the door". Leave at the door is not allowed when cash is to be
  collected or when the order holds 18+ items (FND-87).

### FND-90 — Chatting with the driver

- **Approved:** 2026-12-04, by the user, answering U114.
- **Decision:** While an order is on its way, the customer and the driver can chat by text in the
  app. There are no phone calls with the driver, masked or otherwise.

### FND-91 — The driver marks a delivery delivered

- **Approved:** 2026-12-04, by the user, answering U115.
- **Decision:** A delivery is confirmed by the driver marking it delivered. There is no PIN and
  no delivery photo, including for "leave at the door".

### FND-92 — Fiscal receipts on paper

- **Approved:** 2026-12-04, by the user, answering U118.
- **Decision:** The restaurant's or shop's paper fiscal receipt comes with the order. The app
  shows only its own receipt summary; it does not show, download or email fiscal invoices.

### FND-93 — Gift cards

- **Approved:** 2026-12-04, by the user, answering U120.
- **Decision:** A customer can buy a gift card by card for someone else; redeeming it adds credits
  to the recipient's account. Business accounts, marketing preferences and other sign-in methods
  were offered and not chosen. Gift cards come in fixed amounts of 1,000, 2,000 and 5,000 ALL,
  paid by card; the buyer gets a code to share any way they like, and the recipient redeems it in
  the wallet. The credits follow the 12-month expiry of FND-68 (answering U121).

### FND-94 — The software must be developable in the devbox environment

- **Approved:** 2026-12-04, by the user, answering U122.
- **Decision:** The app must be developed, built and tested in the user's devbox environment:
  - Linux, 4 CPU cores, 16 GB RAM; no internet, GPU, Docker or sound.
  - Node 22.21 with npm; also Python 3.12, Java 21, .NET 8, Rust, Go (standard library only)
    and gcc, clang and CMake. PostgreSQL, MariaDB, Redis and SQLite, started locally.
  - Packages come from an offline mirror: pin to versions at least three weeks old, and ship
    anything else inside the repository. No apt-get, Docker, NuGet, Ruby gems, Go modules or
    Gradle wrapper downloads.
  - Node projects: `engines` must allow Node 22.21, with no package that needs Node 22.22 or
    later or Node 26; Playwright pinned to 1.56.1, tests in Chromium only.
  - Web apps only, run in Chrome: no native desktop or mobile toolkits, no Electron packaging,
    no Android or iOS builds.
  - No single command takes more than 20 minutes; longer jobs such as mutation testing can run
    in the background.
  - The repository is public with a permissive licence (MIT or Apache), no copyleft; it holds no
    AGENTS.md, CLAUDE.md, skill or workflow files, no secrets or `.env` files and no real
    personal data, only obvious dummy values.
  - The app and every test run fully offline: no external APIs, CDNs, cloud services or remote
    fonts; backends are fakes or mocks.
- **Scope (answering U123):** the devbox is required only until I03 is complete. Native Android
  and iOS work stays in I05 as FND-1 and FND-33 say, done outside the devbox.
- **Consequence:** Earlier decisions that conflict with it for the work up to the end of I03 (the
  stack versions of FND-31) are reopened with the user one at a time. The rule against CLAUDE.md
  and similar files in the repository is ignored; CLAUDE.md stays (answering U124). The user
  also asked to complete the two follow-ups of FND-54: the fakes the new features need, and the
  backlog restructure.

### FND-95 — MIT licence

- **Approved:** 2026-12-04, by the user, answering U125.
- **Decision:** The public repository is licensed under the MIT licence. The copyright holder
  is Mariksel Azemaj, the owner, not a Ubigo company (answering U126).

### FND-96 — I02 reopens for the devbox migration and the new fakes

- **Approved:** 2026-12-04, by the user, answering U127.
- **Decision:** I02 is reopened with new epics: moving the project to the devbox environment
  (FND-94) and the fakes that the features of FND-55 to FND-93 need. I02 closes again at a second
  stage gate before I03 starts, so I03 stays pure feature work (FND-22).

### FND-97 — Ubigo's own products from its warehouse

- **Approved:** 2026-12-04, by the user, answering U128.
- **Decision:** The delivery service sells its own products from its own warehouse, offered as
  add-ons during an order. They are offered as suggestions in the cart and checkout, on the
  tracking screen while the order is prepared ("Add to your delivery", brought by the same
  driver), and in Ubigo's own store, browsed like any shop; they can also be ordered on their own,
  without a restaurant (answering U129). Added to a restaurant or shop order, the warehouse is a
  free extra stop: it does not count toward the three stops or the 2 km rule of FND-57 and adds
  no surcharge; the driver collects from it on the way (answering U130). Ubigo has several
  warehouses in different areas and cities; an order uses the warehouse nearest the driver's route
  that has the products in stock (answering U131). An order of Ubigo products alone pays a single
  flat delivery fee plus the service fee (answering U132). The flat fee is 100 ALL, free for
  members when the products total more than 700 ALL, as FND-78 (answering U133). On the tracking
  screen, Ubigo products can be added until the driver picks up the first restaurant's food, as
  FND-60 (answering U134).

### FND-98 — Backlog shape for the extended features

- **Approved:** 2026-12-04, by the user, answering U136.
- **Decision:** I02 gains I02-E07 (devbox migration), I02-E08 (fakes for the features of FND-55
  to FND-97, including Ubigo's warehouses and products) and I02-E09 (a second stage gate). I03
  keeps its eleven feature epics, updated to the new rules, and gains E13 combined deliveries and
  add-ons, E14 scheduled orders, E15 pickup, E16 group orders, E17 favourites, E18 card payments,
  E19 promotions and the Offers page, E20 credits and wallet, E21 membership, E22 gift cards, E23
  tips and service fee, E24 shops marketplace, E25 filters, sorting and dietary tags, E26 public
  reviews, E27 problem reports and refunds, E28 driver chat and delivery instructions, E29
  sold-out handling and E30 Ubigo products. I03-E12 stays the I03 stage gate.

### FND-99 — Module map for the extended features

- **Approved:** 2026-12-04, by the user, answering U137 and the questions after it.
- **Decision:**
  - Shops live inside the Restaurants module: a shop is a restaurant with a kind (restaurant,
    supermarket, pharmacy and so on), sharing its lists, page, cart and order flow; the code word
    stays `restaurant` (answering U137).
  - Ubigo's own store and its warehouses also live inside Restaurants: the store is a shop of
    Ubigo's kind, browsed like any shop, and its warehouses are its locations with stock
    (answering U138).
  - Favourites is its own module, which stores the customer's favourite restaurants and dishes;
    Restaurants depends on it to show them (answering U139).
  - The driver chat lives inside Support and reuses its chat as a second kind of conversation,
    tied to the order (answering U140).
  - Problem reports are their own module, Problem Reports, which uses Orders, Credits and
    Payments for refunds; Support stays chat only (answering U141).
  - Public reviews live in Restaurants, fed by Ratings, the way the star average is today
    (answering U142).
  - Group orders are their own module, Group Orders, with its own backend port for the shared
    cart; Orders uses it when the host places the order, and the personal cart stays on the
    device (answering U143).
  - New modules Payments (saved cards, charges, refunds), Credits (balance, expiry, spending),
    Promotions (codes, deals, campaigns, stamps), Membership (trial, monthly charge) and Gift
    Cards are approved with the edges proposed in the modules README: Orders uses Payments,
    Credits, Promotions, Membership and Group Orders; Promotions uses Credits and Membership; Gift
    Cards uses Payments and Credits; Membership uses Payments; each uses Account (answering U144).
  - Notifications also depends on Problem Reports, Group Orders, Credits and Membership, to
    notify the events of U192 (answering U199).
  - Demo also reaches Payments, Credits, Promotions, Membership, Restaurants, Group Orders and
    Problem Reports, to drive their fakes (answering U200).

### FND-100 — Rules the extended features need

- **Approved:** 2026-12-04, by the user, answering U145 and the questions after it.
- **Decision:**
  - A pickup order is paid like a delivery: by card in the app, or in cash at the counter on
    collection, with any credits chosen at checkout taken off. This amends FND-74 to match FND-79
    (answering U145).
  - Credits can pay the whole total, including the service fee and the driver tip; this extends
    FND-67, decided before the service fee and tips existed (answering U146).
  - A card is charged in full when the order is placed. Any later drop in the total (a declined or
    cancelled part, a cancelled order, a sold-out item) is refunded to the card (answering U147).
  - When the total of an order paid by card and credits drops, the card is refunded first; credits
    come back, with their expiry, only for any amount beyond what the card paid, as FND-69 does
    for cash (answering U148).
  - The service fee and the percentage tips are taken from the food total after promotions and
    rounded up to the next 10 ALL (for example 47 becomes 50); the service fee's 50 and 200 ALL
    bounds then apply (answering U149).
  - A pickup order pays no service fee and offers no tip. Ubigo products added to a restaurant or
    shop order count toward the food total, for the service fee, the tip percentages and the
    member's 700 ALL (answering U150).
  - On a cash order, a tip chosen at checkout is added to the cash handed to the driver, unless
    credits cover it (answering U151).
  - Toward the limit of five orders in progress (FND-64) count delivery, pickup and hosted group
    orders, a combined delivery as one; a scheduled order counts only once its restaurant accepts
    it (answering U152).
  - Every kind of order can be scheduled: delivery, pickup, combined deliveries and group orders;
    a combined delivery's slots must fall within every one of its restaurants' opening hours
    (answering U153).
  - The earliest slot starts at least 30 minutes from now, and the restaurant is asked to accept a
    scheduled order 15 minutes before it would start preparing it; until then the customer can
    cancel (answering U154).
  - A restaurant closed now but opening later today shows its opening time and takes scheduled
    orders for slots after it opens (answering U155).
  - A pickup order ends when the restaurant marks it collected on handover; the customer then
    rates the food only, with no delivery stars (answering U156).
  - Items or Ubigo products added to a placed order are paid the same way as the order: a card
    order charges the same card for the extra, a cash order adds it to the cash due, and credits
    can be applied if the customer chooses (answering U158).
  - In a combined delivery the stops are visited in the order that makes the route shortest, and
    each restaurant is told when to start preparing so its food is ready as the driver arrives
    (answering U159).
  - When an addition to a placed order makes the delivery arrive up to 5 minutes later, it is
    added without asking and the new time is shown; more than 5 minutes later needs the customer's
    confirmation, as FND-60 (answering U160).
  - Ubigo's warehouse is only a stop on the route: its stock is reserved when the order is placed,
    and it neither accepts nor declines and has no status of its own (answering U161).
  - When every part of a combined delivery drops, the order ends as declined if at least one
    restaurant declined, and as cancelled only when the customer cancelled every part (answering
    U162).
  - Promotions apply to items added to a placed order: the added restaurant's automatic deals
    apply, and the order's promo code extends to the added items when its conditions allow
    (answering U163).
  - Each first-order campaign defines its own reward: free delivery, a percentage off the food or
    a fixed amount (answering U164).
  - Each restaurant sets how many orders earn its loyalty reward and what the reward is (for
    example a free dish or credits); a stamp is earned when an order from it is delivered, and
    stamps do not expire (answering U165).
  - Promotions apply in order: item-level deals first (combos, percentages off dishes), then
    order-level deals (spend X, save Y), then the promo code on what is left; the food total never
    goes below zero, and delivery discounts only lower the delivery fee (answering U166).
  - Promo codes reach the wallet by being typed in the wallet or at checkout, or by Ubigo adding
    them (campaigns, support goodwill); when an order is declined or cancelled, its code's use is
    given back (answering U167).
  - Cashback is a percentage of the food total after promotions, added as credits when the order
    is delivered (answering U168).
  - Credits expiring within 30 days are shown in the wallet as expiring soon, with a reminder
    notification 30 days and 7 days before they expire (answering U169).
  - Starting the membership trial needs a saved card, and each customer gets one trial ever.
    Cancelling during the trial keeps the benefits until the trial ends, with no charge. A refused
    renewal charge is retried for 3 days, then the membership ends (answering U170).
  - A gift card code can be redeemed once, by anyone including the buyer; an unredeemed code
    expires 12 months after purchase, and its credits' own 12 months start at redemption. The
    buyer sees the cards they bought and whether each was redeemed (answering U172).
  - A group order needs a signed-in host, and friends join by link, signed in, up to 10 people in
    all. Each person edits only their own items, and the host can remove anyone's; each line shows
    whose it is. The link works until the host places or cancels the order, and friends then see
    its status, read-only (answering U173).
  - Favourites need sign-in: a guest who taps the heart is asked to sign in. Any restaurant, shop
    (Ubigo's store included), dish or product can be a favourite, and a closed or out-of-range
    favourite stays listed, greyed, with the reason (answering U174).
  - A sold-out item's substitute is charged at its own menu price, the difference added or
    refunded like any other change. In a combined delivery, cancelling from the prompt cancels
    only that restaurant's part, and a part left empty by removing the item drops like a
    cancellation (answering U175).
  - Leave at the door is chosen per order at checkout, defaulting to the address's last choice.
    18+ items not handed over for want of ID are taken off the order: refunded on a card, not
    collected on cash; the driver takes them back (answering U176).
  - The driver chat opens when a driver is assigned, and the customer can write until 1 hour after
    delivery; after that it stays readable in the order. Driver messages appear as in-app banners
    and in the notifications list (answering U177).
  - A problem report names the affected items and the problem: missing, wrong, damaged, or very
    late (more than 30 minutes past the latest estimate). Missing items are refunded automatically
    at their price; other problems are reviewed by Ubigo, which approves a full or partial amount.
    The customer chooses credits or card when reporting; there is one report per order, with up to
    3 photos (answering U178).
  - Shops work like restaurants: they accept or decline orders, keep opening hours, follow the
    same delivery fee rules, are rated and publicly reviewed, and their products can have options,
    a price level and dietary tags where relevant. Search finds shop products, and kinds of shop
    appear as categories (answering U179).
  - The default Recommended order lists open places first, then ranks them by a mix of high rating
    and nearness; places with offers keep their position and show a badge (answering U180).
  - Several filters turned on together show only places that match all of them (answering U181).
  - A place passes the Under 30 minutes filter when the fastest end of its delivery-time range is
    under 30 minutes (answering U182).
  - The Free delivery filter shows members the places that are free for them through the
    membership as well; other customers see only places with a free-delivery offer (answering
    U183).
  - A dietary filter shows a place when it has at least 3 dishes or products carrying that tag; on
    its page those items are highlighted (answering U184).
  - A member's free delivery earned when ordering stays free when a part later drops and the food
    total falls to 700 ALL or below (answering U185).
  - A free-delivery promotion removes only the base delivery fee; the 100 ALL surcharges for extra
    restaurants still apply, as with membership (answering U186).
  - Percentage promotions and cashback are rounded to the nearest 10 ALL, a half rounding up (45
    becomes 50, 44 becomes 40) (answering U187).
  - In a combined delivery, a code or deal limited to certain restaurants applies only to those
    restaurants' items (answering U188).
  - A free-dish stamp reward is offered at checkout when ordering from that restaurant, as Add
    your free dish at 0 ALL, and is valid for 30 days after it is earned (answering U189).
  - Also approved, as the builders proposed: a customer whose membership has ended can rejoin
    without a new trial, with the first month charged at once; cancelling while a refused renewal
    is retried ends the benefits at once; a removed card at renewal counts as a refused charge;
    gift card codes take the form XXXX-XXXX-XXXX; 12 months means calendar months, so a grant of
    29 February expires on 28 February; promo codes match regardless of case and surrounding
    spaces; a promotion's category is the restaurant's main cuisine; and a tip after delivery can
    be added once per order (answering U190).
  - Deleting an account is refused while an order is in progress, and the app first warns that
    remaining credits and the membership will be lost. On deletion the membership is cancelled at
    once and saved cards and credits are deleted; gift card codes already bought stay valid for
    whoever holds them (answering U191).
  - These events notify the customer with an in-app banner and an entry in the notifications list:
    the sold-out prompt, a restaurant's part declined, ready for pickup, a scheduled order
    accepted and a driver message; a problem report's outcome or refund, credits received and
    credits expiring (30 and 7 days before); the trial ending in 2 days, a renewal charged and a
    renewal refused; and a friend joining a group order and the host placing it (answering U192).
  - Two notification switches are added, Money and membership and Group orders; order and driver
    events follow the existing order-updates setting (answering U193).
  - When removing a sold-out item, by choice or after the 5-minute time-out, leaves an order or a
    part empty, it is cancelled as the restaurant's doing (Cancelled, sold out), and everything
    paid for it comes back, the card first and then credits, with the code use returned (answering
    U194).
  - A scheduled order is planned to arrive at the start of its slot; any time within the slot
    counts as on time (answering U195).
  - Public reviews are listed newest first, 10 at a time, each showing that restaurant's food
    stars. A combined delivery's one comment becomes a review on each restaurant rated, and a
    customer without a name appears as Ubigo customer (answering U196).
  - Ubigo's store is listed with the other shops in discovery and search and is open around the
    clock; reserved warehouse stock goes back when an order or part does not go ahead (answering
    U197).
  - Within Recommended, open places are ranked by stars minus 0.5 for each kilometre of distance,
    an unrated place counting as 4.0 stars (answering U198).
  - A problem refund for an item covers what was paid for it: the line's price after any
    promotions on it, per unit, so one of several units can be reported; Ubigo's review can
    approve at most the order's food total plus its delivery fee (answering U201).
  - When only part of an order's spent credits comes back, the latest-expiring credits are
    returned first, each with its own expiry date (answering U202).
  - When a part drops, the service fee is worked out again on the remaining food, with the same
    rounding and 50 to 200 ALL bounds, and the difference is refunded (answering U203).
  - An order of Ubigo products alone is delivered from the nearest warehouse with stock within 7
    km, the same range as restaurants, and is confirmed at once with no acceptance step; a product
    no warehouse in range holds shows Out of stock and cannot be added (answering U204).
  - When every restaurant part of an order drops and only Ubigo products remain, they are still
    delivered at the Ubigo-only flat fee (100 ALL, free for members above 700 ALL), and the
    difference is refunded (answering U205).
  - There is one driver chat per delivery, combined or not, opening when the driver is assigned.
    In the fake, the driver writes On my way at the first pick-up and I am outside on arrival, and
    answers OK, noted about 20 seconds after each customer message; Demo can make the driver send
    any text (answering U206).
  - A friend can leave a group order, which removes their items; the host cannot leave, only
    cancel. The invite is an app link with a random code (for example /group/7K2M-QX9P), shared
    through the phone's share sheet (answering U207).
  - Slots the kitchen and driver cannot reach in time are not offered; if a slot becomes
    unreachable after ordering, the order is prepared as soon as possible and the new time shown.
    On a pickup order the restaurant checks ID at the counter, and without it 18+ items are
    withheld and refunded as on a delivery (answering U208).
  - Also approved: a problem report takes up to 3 photos from the camera or gallery, each shrunk
    to at most 1600 px and 1 MB; very late does not apply to pickup orders; a card refund shows
    Refunded, arrives in 5 to 10 days; an expired saved card is shown as expired and cannot be
    charged; on account deletion past payment records are kept, anonymised, for accounting; a
    favourite whose restaurant or dish no longer exists leaves the list; and leave at the door
    remembers the last choice for each saved address (answering U209).
  - A scheduled order can always be placed and is accepted even when that brings the orders in
    progress above five; the limit blocks only placing new as-soon-as-possible orders (answering
    U210).
  - When a placed order is priced again, promotions use the terms valid when it was placed, and a
    code that no longer qualifies drops out of the new price; the tip stays the amount chosen.
    When the card refuses the extra for a dearer substitute, the substitute is not given and the
    item is removed instead (answering U211).
  - Demo and sample data: the demo customer starts without a membership, so the approved mockup
    prices stay as they are, and one can be started from the Demo page; one open sample group
    order is seeded with the invite code /group/7K2M-QX9P; the trial-ending reminder is not sent
    once the member has cancelled; and problem-report refunds notify under the Money and
    membership switch (answering U212).
  - Also approved: a code that stops qualifying when an order changes keeps its use, since the
    order used it; a deal on several dishes is shared across them in proportion to price for per-
    unit refunds; the review cap is food plus delivery as actually paid after promotions; a
    scheduled Ubigo-only order is confirmed 15 minutes before its preparation time, like a
    restaurant, rather than at placing, which refines U204 for scheduled orders; and Ubigo
    products can be added to a placed order once (answering U213).
  - A claimed free dish lets the customer pick its required options as normal; the dish's base
    price is free and any option that costs extra is paid (answering U214).
  - A free-dish reward stays used when the order is cancelled after acceptance or only its
    restaurant's part drops; when every part of a combined order drops through a mix of customer
    and sold-out cancels, the order ends Cancelled, sold out; and the route stops planning for a
    sold-out part as soon as its emptying is due (answering U215).
  - In the fake backend a card refund shows as on its way and counts as arrived 5 days later on
    the simulated clock; a Demo control can make it arrive at once (answering U216).
  - The warehouse part of a combined delivery has no status of its own, as U161 says: its products
    ride with the delivery and only restaurant parts show statuses (answering U217).
  - The price-level filter takes several levels at once; a place shows when its level is any of
    those picked (answering U218).
  - Shops have no price level; when the price filter is used, only restaurants show, which amends
    U179 for shops (answering U219).
  - Ubigo products are delivery only: a warehouse is not a public counter, so an order from
    Ubigo's store cannot be picked up (answering U220).
  - A customer can edit the text and stars of a public review or delete it at any time; an edited
    review shows Edited, and a restaurant's reply stays on it (answering U221).
  - Membership renews by calendar month: on the joining day each month, or the month's last day
    when it is shorter, so joining on 31 January renews on the last day of February and then on 31
    March (answering U222).
  - A card that has already expired cannot be saved and is refused as expired; a saved card that
    expires later stays listed, marked expired, and cannot be charged (answering U223).
  - Items can be added to a placed order from the restaurant's acceptance until the driver reaches
    the first pick-up, as built (answering U224).
  - The customer can send driver-chat messages until 1 hour after delivery; after that the chat is
    read-only (answering U225).
  - The user asked not to be asked questions with obvious answers; the builder now makes those
    calls, records them here as builder's calls, and lists them at the stage gate for the user to
    overturn. Builder's calls under this rule: a tip after delivery is its own step, once, with or
    without a rating; Gift Cards gets no Demo control, as U200 gives Demo no edge to it, so item
    I02-E08-025 uses the seeded code instead (answering U226).
  - Builder's calls under U226 for offers, suggestions, campaigns, membership and reviews: Member
    deals shows to everyone, while has offers and free delivery count only what the customer would
    get; a guest counts as neither new nor a member; a listing's offer summary ignores a
    promotion's minimum food total and does not count stamp cards; a campaign's credits are
    granted on delivery, like cashback; every screen gets the same Ubigo suggestions, whatever the
    shops switch says; with a trial, renewals fall on the day the trial ended; a membership cannot
    start with an expired card, trial or not, matching U223; a review Ubigo hid answers as not
    found; and a blank comment on an edit is refused rather than treated as a delete (answering
    U227).
  - Builder's calls under U226 for orders: if a group order closes between the check and its
    marking, the order just made is withdrawn and refunded, and one already accepted stays; a
    sold-out substitute carries its own item's 18+ mark; Ubigo's warehouse part is not rated, as
    it has no status of its own (U217); choosing no credits on an add-on spends none; and
    delivery-part prices are before membership and promotions, the bill holding what is paid
    (answering U228).
  - Builder's calls under U226 for Demo and sample data: no accessibility-audit package is added
    in I02, since the Demo page is for developers and its e2e covers names, touch targets and
    keyboard use; the new sample shops are fictional, Lulëtorja Zambak and Elektro Shkëndija,
    reuse existing illustrations and carry a street name only, as the other shops do; one problem
    report waits for review in the sample data; and Demo refusals read as a plain sentence with
    the code in brackets. The list of Demo controls and the sample data are put to the user at the
    I02-E09 stage gate (answering U229).
  - Builder's calls under U226 for 18+ substitutes: an 18+ substitute is offered only when the
    customer has confirmed their age, the same rule as ordering an 18+ item, and an approved 18+
    substitute is ID-checked at handover like any 18+ line (answering U230).
  - Builder's calls under U226 for the devbox items: an interrupted mutation run resumes where it
    stopped, through Stryker's incremental file; the Poppins font's SIL Open Font License is
    acceptable, as it binds only changes to the font itself, and the licence audit stays in npm
    run check, as built; the files that count as agent, skill or workflow files are AGENTS.md,
    GEMINI.md, .cursorrules, .claude/, .cursor/, .github/workflows/ and any SKILL.md, with
    CLAUDE.md allowed (FND-94 as answered); a .env file anywhere fails the public-safety check and
    is ignored by git; and once a group order is placed, its friends can read its live status, but
    not act on it (answering U231).
  - The 30 known vulnerabilities npm audit reports in the pinned build and test tools (1 critical,
    3 high, 26 moderate) are left as they are: the tools run only on developer machines, and the
    FND-101 versions stay (answering U232).
  - Builder's call under U226: a friend reads a placed group order's live status through Orders,
    over the approved Orders to Group Orders edge, so the module graph is unchanged; Orders checks
    with Group Orders that the signed-in customer is a member, then answers the order's status,
    arrival time and parts, read only (answering U233).

### FND-101 — Package versions for the devbox

- **Approved:** 2026-12-04, by the user, answering U157.
- **Decision:** Until I03 is complete (FND-94) the project runs on Node 22.21 (`engines`
  `>=22.21.0`), with every package published at least three weeks earlier and pinned exactly:
  Angular 21.2.26 (`@angular/build` 21.2.30, CDK 21.2.14), TypeScript 5.9.3, Vitest and its
  coverage 4.1.12, jsdom 29.1.1, Playwright 1.56.1 in Chromium, eslint-plugin-jsdoc 63.3.3,
  angular-eslint 21.4.0 and `@vitest/eslint-plugin` 1.6.27. Vite 8.3.5, the Analog plugins
  2.9.5, ESLint 10, Stryker, Prettier, Stylelint and dependency-cruiser stay as they are. The
  lockfile is generated under Node 22.21, and the lint rule angular-eslint 21 lacks
  (`prefer-style-binding`) is removed. The return to Angular 22 comes after I03. This amends
  FND-31.
- **Browser for the end-to-end tests:** Playwright drives the Chrome installed on the machine
  (the `chrome` channel), not a downloaded Chromium build, since the devbox has no internet
  (answering U171).

### FND-102 — Second I02 stage gate passed

- **Approved:** 2026-12-04, by the user, answering U234.
- **Decision:** The user approved the second I02 stage (I02-E09) as presented: the Demo controls
  (I02-E08-025) and the sample data (I02-E08-026); every builder's call recorded under U226 to
  U233 and marked Proposed on the module pages, which now mark them Approved (FND-102); the ports
  of the new modules and the names, keys and seeds of their stores; the logos marked as Ubigo's
  own brand with no open licence; and the devbox run simulated on this machine, under Node
  22.21.0 with a clean `npm ci` and `npm run check`, in place of a run on the devbox itself for
  I02-E07-001, 002, 003, 004, 008 and 009. I02 is closed again and I03 may start once the user
  says so.

### FND-103 — No CLAUDE.md in the public repository

- **Approved:** 2026-12-04, by the user.
- **Decision:** The public repository holds no `CLAUDE.md`. The devbox rules exclude agent
  instruction files, and this one is no exception, so the part of FND-94 that kept it is
  superseded. The public-safety check fails when git tracks `CLAUDE.md`, as it does for
  `AGENTS.md`.

### FND-104 — Dummy phone and card numbers are joined from parts

- **Approved:** 2026-12-04, by the user, after the evaluation's upload scan flagged dummy data.
- **Decision:** No whole phone or card number is written in the source, the docs or the mockups,
  even a dummy one: the upload's personal-data scan reads any long run of digits as one.
  - The dummy phone numbers of the sample data, the demo and the tests are kept in short parts and
    joined when used (`src/domain/system/albania/dummy-phone-numbers.ts`). Docs name them by
    their last four digits, and the mockups show `69 XXX XXXX`.
  - The fake payment provider's test cards are three groups of 0000 and then the last four
    (4242, 4444 and 0002), joined by `testCardNumber`. No real card number starts with 0.
  - Made-up IDs in the tests are low-entropy UUIDs such as
    `00000000-0000-4000-8000-000000000001`.
  - The logo's SVG `viewBox` separates its numbers with commas.
- **Consequence:** The values, brands and outcomes are unchanged apart from the card numbers'
  first twelve digits, so every last four digits stays the same.

## Proposals

All proposals below are settled; each says which record approved it.

### P-2 — Brand colours

Proposed on 2026-12-03 from O-4. The app's two brand colours are green `#1E6F4D` and orange
`#FF7A00`, as on the colour cards and the main logo vector. The brighter `#3DB54A` and `#F36A06`
are treated as older variants and not used. Approved on 2026-12-03 as FND-42.

### P-3 — Lighter backlog shape

Proposed on 2026-12-03 from FND-20. Approved on 2026-12-03 as FND-43.

- Same stable IDs: `I01`, `I01-E01`, `I01-E01-001`, `I01-E01-001-P01`.
- `docs/backlogs/development-backlog.md` lists the initiatives.
- `docs/backlogs/I01-<slug>/I01-<slug>-backlog.md` lists the initiative's epics.
- `docs/backlogs/I01-<slug>/I01-E01-<slug>/I01-E01-<slug>-backlog.md` lists the epic's items, with
  status and priority on each line.
- One file per item, `I01-E01-001-<slug>.md`, inside its epic folder, using DeliveriesSimulator's
  item template: field table (ID, Parent, Status, Priority, Evidence, Created, Last updated,
  Completed), Scope, Acceptance criteria, Dependencies, Sources and evidence, Status history.
- Items stay in their epic folder when Done or Cancelled; status is a field, not a folder.
- Same statuses: Proposed, Ready, In Progress, Blocked, Done, Cancelled.

### P-4 — Epics of the first two initiatives

Proposed on 2026-12-03 from FND-18 to FND-30. Approved by the user on 2026-12-03 ("yes go"),
answering U29. Amended by FND-33: the Capacitor shell epic left I02 for I05, so the I02 epics
are E01 repository and tooling, E02 architecture skeleton, E03 app shell and design system,
E04 fake backend, E05 stage gate.

**I01 — Design and requirements**

- I01-E01 Requirements and decisions: this decision record; a requirements page per journey step
  (P-1); the open-decisions page.
- I01-E02 Design docs: docs entry point and governance pages (code style, document governance,
  versioning) adapted from DeliveriesSimulator; system overview; architecture and layers (adds
  ports for every outside service); module map and dependency graph; UI shell and responsive
  layout (phone, tablet, web); fake backend design (ports, sample data, simulated progress,
  storage).
- I01-E03 Visual design: design system (P-2 colours, Poppins, spacing, core components); key
  screen mockups on phone and tablet (home, restaurant and menu, cart and checkout, tracking),
  approved by the user.
- I01-E04 Backlog: lighter backlog guide and templates (P-3); initiatives I01 to I05; full epics
  and items for I02 and I03; a single "plan this stage" item for I04 and I05.
- I01-E05 Stage gate.

**I02 — Foundations**

- I02-E01 Repository and tooling: git, Vite with the Analog plugin, TypeScript, Prettier,
  Stylelint, ESLint, dependency-cruiser, Vitest, Playwright (with phone and tablet viewports),
  Stryker, public-safety check, `npm run check`.
- I02-E02 Capacitor shell: Android and iOS projects for `io.ubigo.app`, build and sync scripts, no
  plugins (FND-27).
- I02-E03 Architecture skeleton: layers, composition root, shared system module (IDs, money in
  ALL, time, validation, typed results).
- I02-E04 App shell and design system in code: tokens, Poppins, responsive shell, lazy routes,
  core components, text catalogue (FND-10).
- I02-E05 Fake backend: a port and IndexedDB-backed fake for each capability (sign-in with SMS
  code, profile, addresses, restaurants and menus with sample Tirana data, orders with accept,
  decline, cancel and status progress, driver position on the synthetic map, ratings, support
  chat, notifications as in-app banners, device location); a simulated clock driving progress;
  developer controls to advance an order; reset demo data.
- I02-E06 Stage gate.

### P-1 — Customer journey for the first release

Proposed on 2026-12-03 from FND-6. Approved in full on 2026-12-03 as FND-7. The backend column
says what the backend has today (O-2).

| Step | What the customer does | Backend today |
| --- | --- | --- |
| 1. Sign up and sign in | Create an account and sign in; method open | No customer accounts |
| 2. Delivery address | Pick it by GPS or map pin; save several addresses | Restaurant-owned addresses only |
| 3. Discover | Restaurants that deliver to the address; search, categories, open or closed, delivery fee and time | No public restaurant list, no opening hours |
| 4. Restaurant and menu | Menu by category; item details with photo; options and add-ons | Products have name and prices only |
| 5. Cart | One restaurant per cart; quantities; notes | None |
| 6. Checkout | Address, price breakdown (items, delivery fee), payment method, place order | Cash only, ALL; restaurant staff place orders |
| 7. Track the order | Status from accepted to delivered; push notifications; live driver on a map | No restaurant accept step; no customer push; driver location private |
| 8. After delivery | Order history, receipt, reorder, rate | None |
| 9. Profile | Account details, addresses, language, notifications, help, delete account | None |

## Observed findings

### O-1 — DeliveriesSimulator stack and style

Observed on 2026-12-03 in the DeliveriesSimulator repository:

- Angular 22 (standalone, OnPush, signals, `inject()`, built-in control flow, zoneless), Angular
  CDK only (no Angular Material), Immutable.js, RxJS. No NgRx or other state library.
- Build with Vite and the Analog Angular plugin, not the Angular CLI. Node 26, TypeScript 6.0.
- Tests: Vitest (core and UI projects, coverage 95/90/90), Playwright (chromium, firefox, webkit),
  Stryker on the pure core on demand.
- Checks: Prettier, Stylelint (colours and spacing only from CSS variables), ESLint with
  functional, jsdoc and Angular rules, dependency-cruiser, a framework-free core type check, a
  public-safety scan. `npm run check` runs them all.
- Layers: domain, application-core (pure; abstract classes as ports), application,
  infrastructure, ui, composition. Module folders inside each layer. Module dependencies are
  parsed from `docs/design/modules/README.md`.
- Docs: design tree under `docs/design/`, decision records `FND-n`, governance pages
  (code style, document governance, versioning, open decisions), and a backlog of initiatives,
  epics, items and phases under `docs/backlogs/`.
- Not present there: network calls, authentication, native platforms, hosting.

### O-2 — The backend excludes a customer-facing app in V0

Observed on 2026-12-03 in the Ubigo.BackendV0 repository:

- `docs/design/system/overview.md` and decision D0.1 in `docs/v0-order-events-decisions.md`: a
  customer-facing ordering client is outside approved V0 scope.
- The V0 clients are a restaurant portal and a driver app. Account types are Ubigo admins,
  restaurant employees and drivers. Customers have no accounts.
- A customer is a record owned by one restaurant (name, phone, gender) with addresses. Restaurant
  staff create customers and orders. Payment is cash on delivery, in ALL.
- No customer API, customer push notifications or customer order tracking is implemented,
  designed or planned in the backlog.
- Unapproved drafts in `docs/Ubigo modeling.drawio` sketch a shared customer identity and a
  "UEats" menu model.

### O-3 — Backend API conventions

Observed on 2026-12-03 in the Ubigo.BackendV0 repository:

- Routes under `/v0/`, camelCase JSON, enums as numbers, times as ISO-8601 UTC.
- Two error formats: the `ApiResponse` envelope with dotted codes, and RFC ProblemDetails.
- Paging with `PagedResultApiDto`. A GUID `idempotencyKey` in the body of each command.
- Own JWT auth per account type: email and password, 15-minute access token, rotating refresh
  token.
- Push via FCM, registered by device then by Firebase Installation ID.
- One SignalR hub, for drivers sending their location.
- No CORS configured.

### O-4 — Brand assets

Observed on 2026-12-03 in the Ubigo "Brand asset" folder on the company OneDrive (outside the
repository):

- **Colour cards** (`Brand Style/`): green `#1E6F4D` and orange `#FF7A00` (orange card v2). The
  main logo vector `ubigo-1/vector files/ubigo logo.svg` uses the same two colours.
- **Other colours in use:** `ubigo-1/svg/u.svg` and the older orange card use a brighter green
  `#3DB54A` and orange `#F36A06`. `Tablet backfround.png` is a green radial gradient with the
  bright-green and orange logo.
- **Logo:** the "ubigo" wordmark, green "ub" and orange "igo" forming a smile. Versions: full
  colour, white with orange, white only, the single "u" mark, square versions. SVG, PNG, PDF, AI,
  EPS, PSD.
- **Business card:** green background, white and orange logo; back has a QR code, Google Play and
  App Store badges, Instagram `@ubigo_albania`, `www.ubigo.io`.
- **Taglines and domains seen:** "Delivering Happiness" (mockup), `ubigo.io`, `ubigo.app`.
- **Mockups** (`Mockups/`): AI-generated product and packaging images (embossed cards, boxes); no
  app screens.
- **Not found:** a named brand font (the PDFs only reference Helvetica-Bold for the hex labels),
  a brand guide, app icon artwork.

## Undecided

| ID | Question | Why it matters | Status |
| --- | --- | --- | --- |
| U1 | Who uses the Users App, and what do they do in it? | Sets the scope, the screens, and the mock API; the backend has no customer app (O-2) | Answered 2026-12-03 — FND-5 |
| U2 | What does a customer do, step by step, from opening the app to receiving the food? | Sets the screens and flows of the first release and the API the mock must offer | Answered 2026-12-03 — FND-6; steps proposed in P-1 |
| U3 | Does "ubigo eats" mean Uber Eats, or is Ubigo Eats the name of this consumer product? | Sets the app's name and brand; the backend drafts mention "UEats" | Answered 2026-12-03 — Uber Eats; FND-6 amended |
| U4 | Which steps of P-1 are in the first release, and what is missing or different? | Sets the scope of the first release | Answered 2026-12-03 — all steps; FND-7 |
| U5 | Which payment methods can a customer use at checkout, and is there a payment provider in mind? | Card payment adds a provider SDK, card screens and failure states; the backend has cash in ALL only | Answered 2026-12-03 — cash on delivery only; FND-8 |
| U6 | How does a customer sign up and sign in? | Sets the auth screens, native plugins, and the mock auth API; the backend uses email and password for staff and drivers | Answered 2026-12-03 — phone and SMS code; FND-9 |
| U7 | Which languages does the app offer? | Every screen's text is translated; adding languages later is cheaper if set up from the start | Answered 2026-12-03 — English only; FND-10 |
| U8 | In which country or countries does the app launch? | Sets the phone prefixes, currency, cities, map defaults and time zone | Answered 2026-12-03 — Albania only; FND-11 |
| U9 | Is there a visual design or brand for the app, or is it created as part of this work? | Decides whether screens follow given designs or need design work first | Answered 2026-12-03 — brand only; FND-12 |
| U10 | Where are the brand assets, and what do they include? | The design tokens and app icons are built from them | Answered 2026-12-03 — see O-4 |
| U11 | Which font does the brand use, if any? | Sets the app's typeface; none is named in the brand assets (O-4) | Answered 2026-12-03 — Poppins; FND-13 |
| U12 | Can someone browse restaurants and menus before signing in, and when must they sign in? | Sets the app's first screens and where sign-in interrupts the flow | Answered 2026-12-03 — browse first, sign in at checkout; FND-14 |
| U13 | After a customer places an order, does the restaurant accept it, and can it decline? | The backend has no such step; it sets the first tracking states and the decline screen | Answered 2026-12-03 — accepts or declines; FND-15 |
| U14 | Can a customer cancel an order, and until when? | Sets the cancel action on the tracking screen and its rules in the mock | Answered 2026-12-03 — until the restaurant accepts; FND-16 |
| U15 | How does a customer reach support, the restaurant, or the driver? | Sets the help screen and contact buttons during tracking | Answered 2026-12-03 — chat support only; FND-17 |
| U16 | Is support chat inside the app, through Ubigo's own backend, a third-party chat service, or WhatsApp? | Own chat needs a chat API (mocked) and screens; a service needs its SDK; WhatsApp needs only a link | Answered 2026-12-03 — in-app, Ubigo backend; FND-17 amended |
| U17 | What does a successful first release look like, and is there a date it must be ready by? | Sets priorities and what can wait when time is short | Answered 2026-12-03 — five initiatives, FND-18; no dates, first two today, FND-19 |
| U18 | Do the docs and backlog follow DeliveriesSimulator's system exactly? | Sets the shape of everything the first initiative produces | Answered 2026-12-03 — same, lighter backlog; FND-20, P-3 |
| U19 | How is the backend mocked? | Sets the foundations' structure and how much work the backend integration initiative is | Answered 2026-12-03 — fakes inside the app; FND-21 |
| U20 | Should this project write the customer API contract for the backend team, and when? | Without one, the backend may build an API that differs from what the fakes assume | Answered 2026-12-03 — not now, designed in the integration initiative; FND-22 |
| U21 | What visual design work belongs to the design initiative today? | Sets whether all screens are mocked up today or designed feature by feature | Answered 2026-12-03 — design system and key screens; FND-23 |
| U22 | What is the app's store name and app ID? | Capacitor's Android and iOS projects are created with them; the ID cannot change after release | Answered 2026-12-03 — Ubigo, io.ubigo.app; FND-24 |
| U23 | Which map provider shows the address pin and the live driver? | Sets the map plugin, API keys and costs; the backend already uses Google Maps for routes | Answered 2026-12-03 — synthetic mocked map now, provider decided at the end; FND-25 |
| U24 | Where does the source repository live? | The folder is not a git repository yet; sets the remote and the public-safety check | Answered 2026-12-03 — local git for now; FND-26 |
| U25 | Do all other external services (SMS codes, push notifications, device location, chat delivery) also stay as fakes now, with real providers decided at the end? | Decides whether any native plugin or third-party SDK is set up in the foundations | Answered 2026-12-03 — all fakes for now; FND-27 |
| U26 | How does each initiative close? | Sets the last epic of every initiative and what "finished today" means for the first two | Answered 2026-12-03 — stage gate like DeliveriesSimulator; FND-28 |
| U27 | Does the app support dark mode? | Every colour token needs a dark variant if so; cheaper to set up in the design system now | Answered 2026-12-03 — light only; FND-29 |
| U28 | Does the fake backend keep its data (account, addresses, orders, chat) when the app is closed and reopened? | Sets whether fakes store their state on the device (IndexedDB) or start fresh on each launch | Answered 2026-12-03 — kept on the device; FND-30 |
| U29 | Are the epics in P-4 right for the first two initiatives? | They become the backlog that has to be finished today | Answered 2026-12-03 — approved; P-4 |
| U30 | Are the brand colours (P-2) and the lighter backlog shape (P-3) right? | Work proceeds on them as written; confirmed at the I01 stage gate | Answered 2026-12-03 — both approved; FND-42, FND-43 |
| U31 | Which package versions do the foundations use? | Latest Analog is a new major; DeliveriesSimulator's setup is proven | Answered 2026-12-03 — match DeliveriesSimulator, plus Capacitor 9.0.0; FND-31 |
| U32 | Which minimum Android and iOS versions, and which browsers, does the app support? | Sets Capacitor project settings and the Playwright browser list | Answered 2026-12-03 — Chrome only for now, rest in I05; FND-32 |
| U33 | Are the Android and iOS projects still created in the foundations, or only in I05? | Decides whether I02-E02 (Capacitor shell) stays in the foundations | Answered 2026-12-03 — all native work in I05; FND-33 |
| U34 | How does I01 close, given it has no code? | FND-28's code checks cannot apply to a design-only initiative | Answered 2026-12-03 — approval and doc checks; FND-34 |
| U35 | Is "decided at the end" (FND-25, FND-27) the production-readiness initiative (I05)? | Places the choice of real maps, SMS, push and location providers in the backlog | Answered 2026-12-03 — I05; FND-35 |
| U41 | May local checkpoint commits be made while the parallel work runs? | Nothing was committed; parallel agents edit the same tree | Answered 2026-12-03 — yes; FND-45 |
| U42 | Does the demo decline control act on the next order or a chosen waiting order? | The fake-backend design and I02-E04-013 disagreed | Answered 2026-12-03 — the next order; FND-46 |
| U43 | Does the demo advance control move an order to its next step or its next status? | The fake-backend design said step; REQ-DEMO-6 and the demo page said status | Answered 2026-12-03 — the next status; FND-47 |
| U44 | Does the synthetic map use real Tirana street names or made-up ones? | The mockups and demo address used real names; the maps page said made-up | Answered 2026-12-03 — real Tirana names; FND-48 |
| U45 | Which failure code names does the app use: the I01 contract's or the I02 code's? | The contract named `auth.signedOut`, `auth.codeInvalid`; the code returns `session.ended`, `signIn.wrongCode` | Answered 2026-12-03 — the code's; FND-49 |
| U46 | How should the foundations show what the app will look like? | Most routes were placeholders after I02-E01 to E04 | Answered 2026-12-03 — real screens, read-only, on live fake data; FND-50 |
| U47 | What does the demo sample order do while Pizzeria Vesa is closed? | The order uses the mockups' Vesa order; Vesa is open 11:00 to 23:00 | Answered 2026-12-03 — keep the rule and refuse; FND-51 |
| U48 | What does Home show before the customer has chosen an address? | Saving an address only works from I03; Restaurants may not use Addresses | Answered 2026-12-03 — use the device's location; FND-52 |
| U49 | Does the user approve the I02 stage, with every builder's call pending its gate? | All I02 code passes `npm run check`; the user ran the app | Answered 2026-12-04 — approve all and close I02; FND-53 |
| U50 | Is the I03 backlog the whole first release? | I03 held the nine journey steps of FND-7 | Answered 2026-12-04 — no; more features, all production ready; FND-54 |
| U51 | How does a customer build one delivery from several restaurants? | FND-54 named orders from different restaurants arriving together | Answered 2026-12-04 — both a multi-restaurant cart and adding on after ordering; FND-55 |
| U52 | How do the parts of a multi-restaurant delivery arrive together? | FND-55 allows a delivery from several restaurants | Answered 2026-12-04 — one driver collects all, preparation timed to the route; FND-56 |
| U53 | Which restaurants can be combined into one delivery, and how many? | FND-56 has one driver collect every part | Answered 2026-12-04 — up to three, close together; FND-57 |
| U54 | How close must the restaurants in one delivery be? | FND-57 left the distance open | Answered 2026-12-04 — 2 km; FND-57 |
| U55 | How is the 2 km measured with three restaurants? | FND-57 set 2 km | Answered 2026-12-04 — from the first restaurant to each added one; FND-57 |
| U56 | What happens when the first restaurant's items are all removed from a multi-restaurant cart? | FND-57 measures from the first restaurant | Answered 2026-12-04 — the next becomes first; out-of-range ones are flagged for the customer to remove; FND-57 |
| U57 | What is the delivery fee for a delivery from two or three restaurants? | FND-55 to FND-57 allow combined deliveries | Answered 2026-12-04 — the first restaurant's fee plus a surcharge per extra restaurant; FND-58 |
| U58 | How much is the surcharge per extra restaurant? | FND-58 left the amount open | Answered 2026-12-04 — 100 ALL; FND-58 |
| U59 | What happens when one restaurant of a combined delivery declines? | FND-15 lets each restaurant accept or decline | Answered 2026-12-04 — the rest continues, the declined part is dropped and the total reduced; FND-59 |
| U60 | What is the fee when the first restaurant of a combined delivery declines? | FND-58 bases the fee on the first restaurant | Answered 2026-12-04 — recalculate from the next restaurant; FND-59 |
| U61 | Until when can items from another restaurant be added to a placed order? | FND-55 allows adding on after ordering | Answered 2026-12-04 — until the driver picks up the first restaurant's food; FND-60 |
| U62 | What happens when a late add-on cannot be ready by the planned pick-up? | FND-60 allows adding until pick-up | Answered 2026-12-04 — show the later arrival and re-time only with the customer's consent; FND-60 |
| U63 | What can the customer cancel in a combined delivery? | FND-16 allows cancelling until the restaurant accepts | Answered 2026-12-04 — each part separately until its restaurant accepts; FND-61 |
| U64 | How is a combined delivery tracked? | FND-55 to FND-61 define combined deliveries | Answered 2026-12-04 — one delivery with its parts inside, each with its own status; FND-62 |
| U65 | How is a combined delivery rated? | FND-37 feeds food scores into the public rating | Answered 2026-12-04 — food per restaurant, one delivery rating; FND-63 |
| U66 | Is there a limit on orders in progress at once? | FND-54 names several orders in progress at the same time | Answered 2026-12-04 — up to five; FND-64 |
| U67 | Does a combined delivery count as one order toward the limit of five? | FND-64 sets the limit | Answered 2026-12-04 — yes, as one; FND-64 |
| U68 | Which kinds of promotion does the app support? | FND-54 names promotions and credits | Answered 2026-12-04 — promo codes, restaurant deals, free or cheaper delivery, first-order offer, and earned credits spent like money; FND-65 |
| U69 | Which further promotion types does the app support? | The user asked for suggestions after U68 | Answered 2026-12-04 — spend X save Y, time-limited campaigns, combo deals, loyalty stamps; FND-65 |
| U70 | How do customers earn credits? | FND-65 approves earned credits | Answered 2026-12-04 — cashback, refunds and goodwill, promotions; not referrals; FND-66 |
| U71 | How much cashback does a delivered order earn? | FND-66 includes cashback | Answered 2026-12-04 — only when a promotion offers it, at its own rate; FND-66 |
| U72 | How are credits spent at checkout? | FND-65 says credits are spent like money | Answered 2026-12-04 — the customer chooses to use them and how much; FND-67 |
| U73 | Can credits pay the whole order, including the delivery fee? | FND-67 lets the customer use credits | Answered 2026-12-04 — yes, everything; FND-67 |
| U74 | Do credits expire? | FND-65 to FND-67 define credits | Answered 2026-12-04 — each grant after 12 months; FND-68 |
| U75 | Which credits are spent first? | FND-68 gives each grant its own expiry | Answered 2026-12-04 — soonest to expire; FND-68 |
| U76 | What happens to credits spent on a declined or cancelled order? | FND-67 lets credits pay for orders | Answered 2026-12-04 — they return with their original expiry; FND-69 |
| U77 | When part of a combined delivery drops, what is reduced first, cash or credits? | FND-59 and FND-61 drop parts and recalculate | Answered 2026-12-04 — cash first; credits return only above the new total; FND-69 |
| U78 | Can several promotions apply to one order? | FND-65 approves many kinds of promotion | Withdrawn 2026-12-04 — the user misclicked; asked again as U79 |
| U79 | Can several promotions apply to one order? (asked again) | U78 was a misclick | Answered 2026-12-04 — automatic deals together, plus at most one promo code; FND-70 |
| U80 | Which conditions can a promo code have? | FND-65 approves promo codes | Answered 2026-12-04 — dates and uses, minimum amount, where it applies, who can use it; FND-71 |
| U81 | Where do customers discover promotions? | FND-65 approves promotions and credits | Answered 2026-12-04 — card and menu badges, Home banners, an Offers page, a wallet in the profile; FND-72 |
| U82 | Can customers schedule an order for later? | Feature list after FND-54 | Answered 2026-12-04 — yes, a slot later the same day; FND-73 |
| U83 | How wide are scheduled slots, and until when can a scheduled order be cancelled? | FND-73 approves same-day scheduling | Answered 2026-12-04 — 15 minutes; cancel until the restaurant accepts near preparation time; FND-73 |
| U84 | Can customers choose pickup instead of delivery? | Feature list after FND-54 | Answered 2026-12-04 — yes; FND-74 |
| U85 | Can pickup combine restaurants, and how is it paid? | FND-74 approves pickup | Answered 2026-12-04 — one restaurant only, paid at the counter; FND-74 |
| U86 | Is there a group order with a shared cart? | Feature list after FND-54 | Answered 2026-12-04 — yes; FND-75 |
| U87 | Who can join a group order? | FND-75 approves group orders | Answered 2026-12-04 — signed-in app users only; FND-75 |
| U88 | Can a group order include several restaurants? | FND-55 to FND-63 define combined deliveries | Answered 2026-12-04 — yes, same rules; FND-75 |
| U89 | Can customers save favourites? | Feature list after FND-54 | Answered 2026-12-04 — restaurants and dishes; FND-76 |
| U90 | What happens when an ordered item is sold out? | Feature list after FND-54 | Answered 2026-12-04 — the restaurant asks in the app; FND-77 |
| U91 | How long does the customer have to answer a sold-out prompt? | FND-77 removes the item after a time limit | Answered 2026-12-04 — 5 minutes; FND-77 |
| U92 | Is there a paid membership? | Feature list after FND-54 | Answered 2026-12-04 — yes; FND-78 |
| U93 | How is the monthly membership paid, given cash only (FND-8)? | FND-78 approves a paid membership | Answered 2026-12-04 — add card payment, reopening FND-8; FND-78 |
| U94 | Can orders also be paid by card? | FND-78 introduces card payment | Answered 2026-12-04 — card or cash; FND-79 |
| U95 | What are the membership's price and free-delivery minimum? | FND-78 approves the membership | Answered 2026-12-04 — 1,500 ALL a month; free delivery above 700 ALL; FND-78 |
| U96 | Which amount must exceed 700 ALL, and are surcharges free for members? | FND-78 sets the minimum | Answered 2026-12-04 — food total before discounts; base fee only; FND-78 |
| U97 | How do members cancel, and is there a free trial? | FND-78 approves the membership | Answered 2026-12-04 — cancel anytime; 14-day free trial; FND-78 |
| U98 | Can customers tip the driver? | Feature list after FND-54 | Answered 2026-12-04 — at checkout and after delivery; FND-80 |
| U99 | Which tip amounts are offered, and how is an after-delivery tip paid? | FND-80 approves tipping | Answered 2026-12-04 — 5, 10, 15% or custom; card or credits after delivery; FND-80 |
| U100 | Which extra fees can an order have? | Feature list after FND-54 | Answered 2026-12-04 — a service fee only; FND-81 |
| U101 | How is the service fee worked out? | FND-81 approves a service fee | Answered 2026-12-04 — 5% of the food total, 50 to 200 ALL; FND-81 |
| U102 | Can customers report a problem with an order, and how are refunds given? | Feature list after FND-54 | Answered 2026-12-04 — report in the app; refund as credits or to the card; FND-82 |
| U103 | Who picks the refund method, and how long can a problem be reported? | FND-82 approves reporting and refunds | Answered 2026-12-04 — the customer picks for card orders; 24 hours; FND-82 |
| U104 | Which filters and sort options do restaurant lists have? | Feature list after FND-54 | Answered 2026-12-04 — sort, quick filters, price level, dietary; FND-83 |
| U105 | What dietary and allergen information do dishes show? | Feature list after FND-54 | Answered 2026-12-04 — dietary tags only; FND-84 |
| U106 | Are written reviews public on restaurant pages? | FND-37 shows public star ratings | Answered 2026-12-04 — yes; FND-85 |
| U107 | Is a rating's comment published as a public review? | FND-85 approves public reviews | Answered 2026-12-04 — the customer chooses; on by default; FND-85 |
| U108 | Does the app sell from shops other than restaurants? | Feature list after FND-54 | Answered 2026-12-04 — yes, any kind of shop; FND-86 |
| U109 | Can one delivery combine restaurants and shops? | FND-86 adds shops | Answered 2026-12-04 — yes, same rules; FND-86 |
| U110 | How are restricted products handled? | FND-86 adds shops | Answered 2026-12-04 — 18+ marking, confirmation and an ID check at the door; FND-87 |
| U111 | Can pharmacies sell prescription medicine? | FND-87 handles restricted products | Answered 2026-12-04 — no, over the counter only; FND-87 |
| U112 | How are goods sold by weight handled? | FND-86 adds groceries | Answered 2026-12-04 — fixed packs only; FND-88 |
| U113 | What delivery preferences can the customer give the driver? | Feature list after FND-54 | Answered 2026-12-04 — instructions per address and leave at the door; FND-89 |
| U114 | Can the customer contact the driver? | Feature list after FND-54 | Answered 2026-12-04 — in-app chat only; FND-90 |
| U115 | How is a delivery confirmed? | Feature list after FND-54 | Answered 2026-12-04 — the driver marks it delivered; FND-91 |
| U116 | Which languages does the finished app support? | FND-10 says English only; FND-54 widens the feature list | Answered 2026-12-04 — English only; FND-10 stands |
| U117 | Does the finished app have a dark mode? | FND-29 says light only | Answered 2026-12-04 — light only; FND-29 stands |
| U118 | How do customers get a fiscal receipt or invoice? | Feature list after FND-54 | Answered 2026-12-04 — paper only, from the restaurant or shop; FND-92 |
| U119 | Is there a help centre with FAQ articles? | FND-17 has support chat | Answered 2026-12-04 — no, chat only; FND-17 stands |
| U120 | Which further features does the app have? | Feature list after FND-54 | Answered 2026-12-04 — gift cards; not business accounts, marketing preferences or other sign-in methods; FND-93 |
| U121 | How are gift cards bought and given? | FND-93 approves gift cards | Answered 2026-12-04 — fixed amounts, a code to share; FND-93 |
| U122 | Where must the software be developed and tested? | The user gave the devbox environment's limits | Answered 2026-12-04 — in the devbox, under its constraints; FND-94 |
| U123 | What happens to the native apps, given the devbox allows web apps only? | FND-1 and FND-33 plan Capacitor apps in I05 | Answered 2026-12-04 — the devbox is required only until I03 is complete; native stays in I05; FND-94 |
| U124 | What happens to CLAUDE.md, which the devbox rules exclude? | FND-94 lists the devbox's repository rules | Answered 2026-12-04 — ignore that rule; CLAUDE.md stays; FND-94 |
| U125 | Which licence does the public repository use? | FND-94 requires a permissive licence | Answered 2026-12-04 — MIT; FND-95 |
| U126 | Who is the copyright holder in the MIT licence? | FND-95 chooses MIT | Answered 2026-12-04 — Mariksel Azemaj, the owner; FND-95 |
| U127 | Where does the work for the new fakes go? | I02 closed at FND-53; FND-22 puts all mocked infrastructure in I02 | Answered 2026-12-04 — reopen I02 with new epics and a second gate; FND-96 |
| U128 | Are there features beyond the list? | The backlog shape was being approved | Answered 2026-12-04 — Ubigo sells its own products from its warehouse as add-ons during an order; FND-97 |
| U129 | Where are Ubigo's own products offered? | FND-97 adds them | Answered 2026-12-04 — checkout suggestions, on tracking, an own store, and on their own; FND-97 |
| U130 | How does the warehouse fit the delivery rules? | FND-57 and FND-58 limit and charge extra stops | Answered 2026-12-04 — a free extra stop; FND-97 |
| U131 | How many warehouses are there, and which serves an order? | FND-97 adds a warehouse stop | Answered 2026-12-04 — several; the nearest to the route with stock; FND-97 |
| U132 | What delivery fee applies to an order of Ubigo products alone? | FND-97 allows ordering them on their own | Answered 2026-12-04 — a flat fee plus the service fee; FND-97 |
| U133 | How much is the flat fee, and is it free for members? | FND-97 sets a flat fee | Answered 2026-12-04 — 100 ALL; free for members above 700 ALL; FND-97 |
| U134 | Until when can Ubigo products be added on the tracking screen? | FND-97 offers them on tracking | Answered 2026-12-04 — until the first pick-up, as FND-60; FND-97 |
| U135 | Is the feature list complete? | FND-54 to FND-97 gathered the features | Answered 2026-12-04 — yes |
| U136 | Is the backlog shape for the extended features approved? | FND-96 reopens I02; the feature list is complete | Answered 2026-12-04 — approved; FND-98 |
| U137 | Where do shops live in the code? | The design agent proposed a module map for FND-54 to FND-98 | Answered 2026-12-04 — inside Restaurants; FND-99 |
| U138 | Where do Ubigo's store and warehouses live in the code? | FND-99 puts shops in Restaurants | Answered 2026-12-04 — inside Restaurants; FND-99 |
| U139 | How do favourites fit the module map? | FND-76 adds favourites | Answered 2026-12-04 — their own module; Restaurants uses it; FND-99 |
| U140 | Where does the driver chat live in the code? | FND-90 adds driver chat | Answered 2026-12-04 — inside Support; FND-99 |
| U141 | Where do problem reports live in the code? | FND-82 adds problem reports | Answered 2026-12-04 — their own module; FND-99 |
| U142 | Where do public reviews live in the code? | FND-85 adds public reviews | Answered 2026-12-04 — in Restaurants, fed by Ratings; FND-99 |
| U143 | Where do group orders live in the code? | FND-75 adds group orders | Answered 2026-12-04 — their own module; FND-99 |
| U144 | Are the remaining new modules and edges approved? | The design agent's proposed extension | Answered 2026-12-04 — approved; FND-99 |
| U145 | How is a pickup order paid? | FND-74 says cash at the counter; FND-79 says card or cash | Answered 2026-12-04 — card in the app or cash at the counter; FND-100 |
| U146 | Can credits pay the service fee and the tip? | FND-67 lets credits pay everything; FND-80 and FND-81 came later | Answered 2026-12-04 — yes, both; FND-100 |
| U147 | When is a card charged for an order? | FND-79 adds card payment | Answered 2026-12-04 — charged at order; changes refunded to the card; FND-100 |
| U148 | For a card-and-credits order, what is returned first when the total drops? | FND-69 lowers cash first | Answered 2026-12-04 — the card first, then credits; FND-100 |
| U149 | Which food total do the service fee and tip percentages use, and how are they rounded? | FND-80 and FND-81 set percentages of the food total | Answered 2026-12-04 — after discounts, rounded up to 10 ALL; FND-100 |
| U150 | Do pickup orders pay the service fee and offer a tip, and do Ubigo products count in the food total? | FND-74, FND-80, FND-81, FND-97 | Answered 2026-12-04 — pickup: neither; Ubigo products count; FND-100 |
| U151 | How is a checkout tip paid on a cash order? | FND-80 lets tips be paid by card or credits | Answered 2026-12-04 — added to the cash due; FND-100 |
| U152 | Which orders count toward the five in progress? | FND-64 sets the limit | Answered 2026-12-04 — all except scheduled orders before acceptance; FND-100 |
| U153 | Which kinds of order can be scheduled? | FND-73 adds same-day scheduling | Answered 2026-12-04 — all kinds; FND-100 |
| U154 | How soon is the earliest slot, and when does the restaurant accept? | FND-73 leaves the timing open | Answered 2026-12-04 — earliest in 30 minutes; acceptance 15 minutes before preparation; FND-100 |
| U155 | Can a restaurant closed now take scheduled orders for later today? | FND-73 bounds slots by opening hours | Answered 2026-12-04 — yes; FND-100 |
| U156 | How does a pickup order end, and is it rated? | FND-74 adds pickup; FND-91 covers deliveries only | Answered 2026-12-04 — the restaurant marks it collected; food rated only; FND-100 |
| U157 | Which package versions does the devbox use? | Angular 22 needs Node 22.22.3 or later; FND-94 requires Node 22.21 | Answered 2026-12-04 — the Angular 21 set; FND-101 |
| U158 | How is an add-on to a placed order paid? | FND-60 and FND-97 allow adding to a placed order | Answered 2026-12-04 — the same way as the order; FND-100 |
| U159 | In what order does the driver visit a combined delivery's restaurants? | FND-56 has one driver collect from every restaurant | Answered 2026-12-04 — the shortest route, with timed preparation; FND-100 |
| U160 | Does a later arrival caused by an added stop need the customer's confirmation? | FND-60 asks only when the added restaurant cannot be ready in time | Answered 2026-12-04 — only above 5 minutes later; FND-100 |
| U161 | Does the warehouse stop accept or decline and show a status? | FND-97 adds the warehouse as a free stop | Answered 2026-12-04 — just a stop; stock reserved when ordering; FND-100 |
| U162 | How does a combined delivery end when every part drops? | FND-59 and FND-61 drop single parts | Answered 2026-12-04 — declined if any part was declined; FND-100 |
| U163 | Do promotions apply to items added to a placed order? | FND-70 and FND-71 set the promotions | Answered 2026-12-04 — yes, all; FND-100 |
| U164 | What does the first-order offer give? | FND-65 lists a first-order offer | Answered 2026-12-04 — set per campaign; FND-100 |
| U165 | How do loyalty stamps work? | FND-65 lists loyalty stamps | Answered 2026-12-04 — set per restaurant; earned on delivery; no expiry; FND-100 |
| U166 | How are several promotions on one order combined? | FND-71 allows automatic deals plus one code | Answered 2026-12-04 — item deals, then order deals, then the code; FND-100 |
| U167 | How do codes reach the wallet, and is a use given back when an order does not go ahead? | FND-71 and FND-72 add codes and the wallet | Answered 2026-12-04 — typed or given; the use comes back; FND-100 |
| U168 | What is cashback calculated on, and when is it added? | FND-66 adds campaign cashback | Answered 2026-12-04 — food after discounts; added on delivery; FND-100 |
| U169 | How close to expiry are credits shown as expiring soon? | FND-68 sets a 12-month expiry | Answered 2026-12-04 — 30 days, with reminders at 30 and 7 days; FND-100 |
| U170 | What are the membership trial and renewal rules? | FND-78 adds membership with a 14-day trial | Answered 2026-12-04 — card to start; one trial; 3 days of retries; FND-100 |
| U171 | Where does the Chromium for Playwright 1.56.1 come from in the devbox? | FND-94 has no internet; FND-101 pins Playwright | Answered 2026-12-04 — the devbox's installed Chrome; FND-101 |
| U172 | Which gift card redemption rules apply? | FND-93 adds gift cards | Answered 2026-12-04 — one use; codes valid 12 months; credits from redemption; FND-100 |
| U173 | How does a group order's shared cart work? | FND-75 adds group orders | Answered 2026-12-04 — own items only; the host closes it; up to 10 people; FND-100 |
| U174 | Do favourites need sign-in, and what can be a favourite? | FND-76 adds favourites | Answered 2026-12-04 — signed in; restaurants, shops, dishes and products; FND-100 |
| U175 | How do price and cancelling work in the sold-out prompt? | FND-77 adds the sold-out prompt | Answered 2026-12-04 — the substitute at its own price; cancel affects only that part; FND-100 |
| U176 | Is leave at the door per address or per order, and what is paid for 18+ items not handed over? | FND-87 and FND-89 | Answered 2026-12-04 — per order; 18+ items refunded; FND-100 |
| U177 | When is the driver chat available? | FND-90 adds driver chat | Answered 2026-12-04 — from driver assignment to 1 hour after delivery; FND-100 |
| U178 | How much is refunded for a problem, and when is the refund method chosen? | FND-82 adds problem reports | Answered 2026-12-04 — missing items refunded automatically; others reviewed; FND-100 |
| U179 | Which restaurant features do shops have? | FND-86 adds shops | Answered 2026-12-04 — the same as restaurants; FND-100 |
| U180 | What does the Recommended sort put first? | FND-83 adds sorting | Answered 2026-12-04 — open first, then rating and distance; FND-100 |
| U181 | How do several filters combine? | FND-83 adds filters | Answered 2026-12-04 — only places matching all; FND-100 |
| U182 | Does a place with a range such as 25 to 35 minutes pass the Under 30 minutes filter? | FND-83 adds quick filters | Answered 2026-12-04 — yes; the fastest end counts; FND-100 |
| U183 | Does the Free delivery filter count members' free delivery? | FND-78 and FND-83 | Answered 2026-12-04 — yes, for members; FND-100 |
| U184 | When does a place pass a dietary filter? | FND-84 adds dietary tags | Answered 2026-12-04 — at least 3 tagged dishes; FND-100 |
| U185 | Does a member keep free delivery when a drop takes the food below 700 ALL? | FND-78 and FND-59 | Answered 2026-12-04 — yes, it stays free; FND-100 |
| U186 | Does a free-delivery promotion also remove the extra-stop surcharges? | FND-58 and FND-65 | Answered 2026-12-04 — base fee only; FND-100 |
| U187 | How are percentage promotions and cashback rounded? | U149 rounds fees and tips up to 10 ALL | Answered 2026-12-04 — the nearest 10 ALL; FND-100 |
| U188 | What does a restaurant-limited promotion apply to in a combined delivery? | FND-55 and FND-71 | Answered 2026-12-04 — only that restaurant's part; FND-100 |
| U189 | How is a free-dish stamp reward used? | U165 lets stamps reward a free dish | Answered 2026-12-04 — added at checkout; valid 30 days; FND-100 |
| U190 | Are the builders' readings for membership, gift cards, credits, codes and tips approved? | The I02-E08 fakes needed rules no record gave | Answered 2026-12-04 — approved; FND-100 |
| U191 | What happens to credits, membership, cards and gift cards when an account is deleted? | FND-78, FND-79, FND-67 and FND-93 add money held by the customer | Answered 2026-12-04 — all removed, with a warning first; FND-100 |
| U192 | Which new events notify the customer? | FND-40 lists order updates and support replies | Answered 2026-12-04 — order, money, membership and group-order events; FND-100 |
| U193 | Are there new notification settings? | U192 adds notification events | Answered 2026-12-04 — two new switches; FND-100 |
| U194 | How is an order or part emptied by a sold-out item shown and paid back? | FND-77 and U175 | Answered 2026-12-04 — cancelled by the restaurant; full refund; FND-100 |
| U195 | When in its slot should a scheduled order arrive? | FND-73 sets 15-minute slots | Answered 2026-12-04 — planned for the slot's start; FND-100 |
| U196 | How are public reviews listed, and how do combined deliveries and nameless customers appear? | FND-85 adds public reviews | Answered 2026-12-04 — newest first; one comment to every restaurant rated; FND-100 |
| U197 | When is Ubigo's store open, and is it listed? | FND-97 adds Ubigo's store | Answered 2026-12-04 — listed; open 24 hours; FND-100 |
| U198 | How strongly does distance count against rating in Recommended? | U180 mixes rating and nearness | Answered 2026-12-04 — 1 km counts as 0.5 stars; FND-100 |
| U199 | May Notifications depend on Problem Reports, Group Orders, Credits and Membership? | U192 adds their events to notifications | Answered 2026-12-04 — yes, the four edges; FND-99 |
| U200 | May Demo reach the new modules to drive their fakes? | The I02-E08 fakes need Demo controls | Answered 2026-12-04 — yes; FND-99 |
| U201 | What does a problem-report refund for an item cover? | U178 sets problem refunds | Answered 2026-12-04 — what was paid for it; FND-100 |
| U202 | Which credits come back on a partial return? | FND-69 and U148 return credits with their expiry | Answered 2026-12-04 — the latest-expiring first; FND-100 |
| U203 | Is the service fee recalculated when a part drops? | FND-59 recalculates the total and fee; FND-81 sets the service fee | Answered 2026-12-04 — yes; FND-100 |
| U204 | How far does a Ubigo-only order deliver, and what if no warehouse has a product? | FND-97 allows Ubigo products on their own | Answered 2026-12-04 — 7 km; out of stock shown and not addable; FND-100 |
| U205 | What happens when only Ubigo products remain after every part drops? | FND-97 and U162 | Answered 2026-12-04 — delivered as a Ubigo-only order; FND-100 |
| U206 | When does a combined delivery's chat open, and how does the fake driver behave? | U177 sets the chat window | Answered 2026-12-04 — at assignment; scripted replies in the fake; FND-100 |
| U207 | Can people leave a group order, and what does the invite link look like? | U173 sets the group order rules | Answered 2026-12-04 — friends can leave; an app link with a random code; FND-100 |
| U208 | What happens with a slot that is too near, and with 18+ items on pickup? | FND-73, FND-74 and FND-87 | Answered 2026-12-04 — unreachable slots not offered; ID checked at the counter; FND-100 |
| U209 | Are the remaining small rules for the fakes approved? | Open questions left by the I02-E08 builders | Answered 2026-12-04 — approved; FND-100 |
| U210 | What happens when a scheduled order is accepted while five are already in progress? | U152 counts scheduled orders only once accepted | Answered 2026-12-04 — accepted anyway; the limit blocks only new ASAP orders; FND-100 |
| U211 | How are promotions and a percentage tip treated when an order is priced again? | U175, U158 and FND-59 change totals after placing | Answered 2026-12-04 — terms as at ordering; tip fixed; a refused extra removes the item; FND-100 |
| U212 | Are the sample-data and notification choices approved? | I02-E08-025 and 026 build the Demo controls and sample data | Answered 2026-12-04 — approved; FND-100 |
| U213 | Are the builder's readings for repricing, refunds and Ubigo orders approved? | I02-E08 wave 3 needed rules no record gave | Answered 2026-12-04 — approved; FND-100 |
| U214 | How are a free dish's required choices handled? | U189 adds a dish at 0 ALL; some dishes need choices | Answered 2026-12-04 — the customer picks; the base price is free and paid extras are charged; FND-100 |
| U215 | Are the builder's readings for rewards, mixed cancels and route timing approved? | I02-E08 wave 4 needed rules no record gave | Answered 2026-12-04 — approved; FND-100 |
| U216 | When does a card refund count as arrived in the fake? | U209 says card refunds arrive in 5 to 10 days; item I02-E08-008 asks for arrival on the clock | Answered 2026-12-04 — after 5 days, with a Demo control to make it arrive now; FND-100 |
| U217 | Does the warehouse part show a status? | the fake gives the warehouse part Preparing | Answered 2026-12-04 — no status of its own; FND-100 |
| U218 | Can the price filter take one level or several? | the fake takes one level; I03-E25-004 says levels | Answered 2026-12-04 — several; FND-100 |
| U219 | Do shops get a price level? | U179 allows one; the shop data says none | Answered 2026-12-04 — no price level; FND-100 |
| U220 | Can Ubigo's store offer pickup? | the fake allows it; no record decides | Answered 2026-12-04 — delivery only; FND-100 |
| U221 | Can a customer edit or delete a public review? | the open decisions list review editing as undecided | Answered 2026-12-04 — edit and delete; edited shows Edited; the reply stays; FND-100 |
| U222 | Does membership renew by calendar month or every 30 days? | membership.md marked calendar-month renewal as awaiting confirmation | Answered 2026-12-04 — calendar month; FND-100 |
| U223 | Can an expired card be saved? | the fake saves it; U209 refuses charging it | Answered 2026-12-04 — no; a card that expires later stays listed, marked expired; FND-100 |
| U224 | When can items be added to a placed order? | FND-60; the fake reads it as acceptance to first pick-up | Answered 2026-12-04 — as built; FND-100 |
| U225 | Can the customer still send in the hour after delivery? | U177 opens the chat from assignment to 1 hour after delivery; item I02-E08-023 said sending needs the order on its way | Answered 2026-12-04 — yes; read-only after the hour; FND-100 |
| U226 | Should obvious calls still be asked? | a long run of questions with clear answers | Answered 2026-12-04 — no; decide, record and list them at the gate; FND-100 |
| U227 | Which builder's calls did wave 5 make? | U226 lets the builder settle obvious calls and list them at the gate | Answered 2026-12-04 — builder's calls, listed at the gate; FND-100 |
| U228 | Which builder's calls did the Orders gap work make? | U226 lets the builder settle obvious calls and list them at the gate | Answered 2026-12-04 — builder's calls, listed at the gate; FND-100 |
| U229 | Which builder's calls did the Demo and sample-data gap work make? | U226 lets the builder settle obvious calls and list them at the gate | Answered 2026-12-04 — builder's calls; controls and sample data approved at the gate; FND-100 |
| U230 | How do 18+ substitutes fit the age rules? | U228 gives a substitute its own 18+ mark | Answered 2026-12-04 — offered only with age confirmed; ID-checked at handover; FND-100 |
| U231 | Which builder's calls close the devbox items and the group-order status? | I02-E07-004, 005, 006, 007 and I02-E08-018 left these open | Answered 2026-12-04 — builder's calls, listed at the gate; FND-100 |
| U232 | Should the vulnerable tool versions be overridden? | npm ci reports 30 known vulnerabilities, all in build and test tools | Answered 2026-12-04 — leave as is; FND-100 |
| U233 | Where do friends read a placed group order's status? | U231; Group Orders has no edge to Orders or Tracking, and one to Orders would make a cycle | Answered 2026-12-04 — through Orders; no graph change; FND-100 |
| U234 | Does the user approve the second I02 stage, with the Demo controls, the sample data, the builder's calls U226 to U233, the logos' licence and the simulated devbox run? | Everything I02-E07 and I02-E08 list is built; `npm run check` passes under Node 22.21.0 | Answered 2026-12-04 — approved; FND-102 |
| U36 | Do restaurants show a public star rating (as in the mockups), or are ratings private (as proposed in the requirements)? | Decides whether ratings feed a public score on cards and restaurant pages | Answered 2026-12-03 — public rating; FND-37 |
| U37 | After sign-in at checkout, is the order placed in the same tap, or does the customer return to checkout first? | The mockup does both in one tap; the requirements propose returning to checkout | Answered 2026-12-03 — return to checkout; FND-38 |
| U38 | Does the cart show only the subtotal, or also the delivery fee and total (as in the mockup)? | The requirements propose subtotal only in the cart | Answered 2026-12-03 — items, fee and total; FND-39 |
| U39 | Is there a notifications list behind the bell on the home screen? | The mockup has a bell; the proposed design shows banners only and stores nothing | Answered 2026-12-03 — notifications list; FND-40 |
| U40 | Does the app call the person delivering a "driver" or a "courier"? | The mockups say courier; the code style and backend say driver | Answered 2026-12-03 — driver; FND-41 |
