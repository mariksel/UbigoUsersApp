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

### FND-8 — Payment

- **Approved:** 2026-12-03, by the user, answering U5.
- **Decision:** Customers pay cash on delivery only. There is no card payment and no payment
  provider in the first release.
- **Consequence:** Checkout confirms the order and shows what to pay in cash. This matches the
  backend today (cash, ALL).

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
| U36 | Do restaurants show a public star rating (as in the mockups), or are ratings private (as proposed in the requirements)? | Decides whether ratings feed a public score on cards and restaurant pages | Answered 2026-12-03 — public rating; FND-37 |
| U37 | After sign-in at checkout, is the order placed in the same tap, or does the customer return to checkout first? | The mockup does both in one tap; the requirements propose returning to checkout | Answered 2026-12-03 — return to checkout; FND-38 |
| U38 | Does the cart show only the subtotal, or also the delivery fee and total (as in the mockup)? | The requirements propose subtotal only in the cart | Answered 2026-12-03 — items, fee and total; FND-39 |
| U39 | Is there a notifications list behind the bell on the home screen? | The mockup has a bell; the proposed design shows banners only and stores nothing | Answered 2026-12-03 — notifications list; FND-40 |
| U40 | Does the app call the person delivering a "driver" or a "courier"? | The mockups say courier; the code style and backend say driver | Answered 2026-12-03 — driver; FND-41 |
