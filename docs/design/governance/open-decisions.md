# Open Decisions and Explicit Unknowns

Owns the list of what is still open: the questions the user has not answered and the topics a
later initiative will settle. It prevents undocumented assumptions from becoming requirements or
architecture.

## Version and status

- **Design version:** `D0.2.7`.
- **Status:** Known gaps based on the
  [project foundation decisions](../decisions/project-foundation.md) as of 2026-12-04, up to
  FND-53, and, for the [extended features](#extended-features-fnd-54-to-fnd-101), up to FND-102.
  The browser for the end-to-end tests in the devbox is settled: Playwright drives the installed
  Chrome
  ([FND-101](../decisions/project-foundation.md#fnd-101--package-versions-for-the-devbox), U171).
  Each row links the record or page that will settle it.
- **After the second I02 stage gate:** the user approved the ports of the new modules, the
  names, keys and seeds of their stores, the sample data, the Demo controls and every builder's
  call recorded under U226 to U233
  ([FND-102](../decisions/project-foundation.md#fnd-102--second-i02-stage-gate-passed)). They
  are kept [below](#settled-at-the-second-i02-stage-gate-fnd-102) as a settled record, and no
  longer open.
- **After the I02 stage gate:** the user approved every builder's call first settled in the I02
  code as built
  ([FND-53](../decisions/project-foundation.md#fnd-53--i02-stage-gate-passed)). They are kept
  [below](#builders-calls-approved-at-the-i02-stage-gate-fnd-53) as a settled record, and no
  longer open.
- **After the I01 stage gate:** the user approved the key screen mockups
  ([FND-36](../decisions/project-foundation.md#fnd-36--key-screen-mockups-approved)), settled
  where they differed from the requirements (FND-37 to FND-41), approved the brand colours
  ([FND-42](../decisions/project-foundation.md#fnd-42--brand-colours)) and the backlog shape
  ([FND-43](../decisions/project-foundation.md#fnd-43--backlog-shape)), and approved every
  builder's call in the design docs and the backlog as written
  ([FND-44](../decisions/project-foundation.md#fnd-44--builders-proposals-approved-at-the-i01-gate)).
  Those are no longer listed here. What remains is below, each row with the initiative that
  settles it where one is known.

## Backend and outside services

| Topic | What is established | What remains open | Authority / link |
|---|---|---|---|
| Backend API contract (I04) | The app runs on in-app fakes ([FND-21](../decisions/project-foundation.md#fnd-21--how-the-backend-is-mocked)); no contract now ([FND-22](../decisions/project-foundation.md#fnd-22--backend-contract-timing-and-the-mock-in-foundations)); conventions Observed in [O-3](../decisions/project-foundation.md#o-3--backend-api-conventions) | The customer API: sign-in by phone and SMS code, restaurants and menus, orders with accept and decline, tracking, ratings, chat, push registration; designed when I04 starts | [Integrations](../integrations/README.md#the-backend) |
| How builds choose fakes or real adapters (I04) | Fakes now; HTTP adapters in I04 ([FND-22](../decisions/project-foundation.md#fnd-22--backend-contract-timing-and-the-mock-in-foundations)); bindings grouped by provider ([FND-44](../decisions/project-foundation.md#fnd-44--builders-proposals-approved-at-the-i01-gate)) | How a build picks its group of bindings, for example a Vite mode | [Layers](../architecture/layers.md#composition-root) |
| Real providers (I05) | Fakes until I05 ([FND-27](../decisions/project-foundation.md#fnd-27--outside-services-are-fakes-for-now), [FND-35](../decisions/project-foundation.md#fnd-35--real-providers-are-chosen-in-i05)); a synthetic map behind a port ([FND-25](../decisions/project-foundation.md#fnd-25--maps)); the backend sends push through FCM today, Observed only ([O-3](../decisions/project-foundation.md#o-3--backend-api-conventions)) | The real map, SMS, push and device location providers, with their plugins, keys and costs, and how new support chat messages are delivered live | [Integrations](../integrations/README.md#integration-map), [Maps](../modules/maps.md), [Support](../modules/support.md#ports) |
| Secure session storage (I05) | The session is in IndexedDB for now; Capacitor comes in I05 ([FND-33](../decisions/project-foundation.md#fnd-33--native-work-moves-to-the-release-initiative)) | Whether a secure native store replaces it, and which | [Persistence](../data/persistence.md#current-design), [Account](../modules/account.md#ports) |

## Platforms and release

| Topic | What is established | What remains open | Authority / link |
|---|---|---|---|
| Browsers and minimum OS versions (I05) | Chrome only for now ([FND-32](../decisions/project-foundation.md#fnd-32--supported-browsers-and-devices-for-now)) | Other browsers and the minimum Android and iOS versions; the compiler target, ES2024, is checked against them then ([code style](code-style.md#types-and-modules)) | [Requirements](../requirements.md#platforms-and-layout) |
| App icon and logo artwork | Brand colours ([FND-42](../decisions/project-foundation.md#fnd-42--brand-colours)); store name "Ubigo", app ID `io.ubigo.app` ([FND-24](../decisions/project-foundation.md#fnd-24--app-identity)); the brand assets include no app icon ([O-4](../decisions/project-foundation.md#o-4--brand-assets)) | App icon and splash artwork; a true-vector white logo, since `ubigo-logo-white.svg` holds raster images; a single-letter mark, since the copied `ubigo-mark.svg` is the whole wordmark in the older colours | [Design system](../ui/design-system.md#open-questions) |
| Where iOS builds run (I05) | iOS work is in I05 ([FND-33](../decisions/project-foundation.md#fnd-33--native-work-moves-to-the-release-initiative)) | Building and running the iOS app needs a Mac with Xcode; which machine is used | [I05 planning](../../backlogs/I05-production-readiness/I05-E01-stage-planning/I05-E01-001-plan-this-stage.md) |
| Web hosting | The app also runs on the web ([FND-1](../decisions/project-foundation.md#fnd-1--product-and-platforms)) | Where the web version is hosted, and under which domain; no decision or initiative holds it yet | [Architecture overview](../architecture/overview.md#operational-architecture-constraints) |
| Git remote | A local git repository, its remote decided later ([FND-26](../decisions/project-foundation.md#fnd-26--source-repository)); local checkpoint commits with no remote ([FND-45](../decisions/project-foundation.md#fnd-45--local-checkpoint-commits)); the repository is public with a permissive licence ([FND-94](../decisions/project-foundation.md#fnd-94--the-software-must-be-developable-in-the-devbox-environment)), the MIT licence ([FND-95](../decisions/project-foundation.md#fnd-95--mit-licence)); a public-safety check in the foundations ([P-4](../decisions/project-foundation.md#p-4--epics-of-the-first-two-initiatives)) | The remote, and when the repository is first pushed to it | [Document governance](document-governance.md#public-safety) |

## Product

| Topic | What is established | What remains open | Authority / link |
|---|---|---|---|
| Notifying a support cancellation | Support cancels an accepted order ([FND-16](../decisions/project-foundation.md#fnd-16--customer-cancellation)); the notifying events are accepted, declined, on the way, delivered and support replies (REQ-NOT-1, REQ-NOT-2) | Whether an order cancelled by support also notifies the customer, which REQ-NOT-1 leaves out. The I02 fake does not notify it | [Requirements](../requirements.md#notifications), [Notifications](../modules/notifications.md) |

## Extended features (FND-54 to FND-101)

Found on 2026-12-04 while writing the requirements, the module map proposal and the fakes for the
features of FND-54 to FND-97. Each is asked of the user one at a time
([FND-4](../decisions/project-foundation.md#fnd-4--first-step-and-way-of-working)).

**Settled on 2026-12-04.** The user approved the modules and edges for these features, with
Notifications' and Demo's new edges (U199, U200)
([FND-99](../decisions/project-foundation.md#fnd-99--module-map-for-the-extended-features)), now in the
[module map](../modules/README.md#dependency-graph); the rules the features need, U145 to U156
and U158 to U198, with U201 to U215
([FND-100](../decisions/project-foundation.md#fnd-100--rules-the-extended-features-need));
and the package versions and the browser for the end-to-end tests, U157 and U171
([FND-101](../decisions/project-foundation.md#fnd-101--package-versions-for-the-devbox)). These are no longer
open:

- orders in progress, scheduling, pickup, paying for add-ons, the route and re-timing, the
  warehouse stop, how a combined delivery ends (U152 to U156, U158 to U162, U195);
- card charges and refunds, fees and tips, credits, promotions, membership and gift cards,
  including the builder's readings for them, partial credit returns and the service fee when a
  part drops (U145 to U151, U163 to U170, U172, U185 to U190, U202, U203);
- group orders, favourites, the sold-out prompt, leave at the door and 18+ items, the driver
  chat, problem reports and their refund value, shops, sorting, filters, reviews and Ubigo's
  store (U173 to U184, U194, U196 to U198, U201);
- deleting an account that holds money (U191), the notifying events and the two new switches
  (U192, U193), and the Demo controls, which reach the new modules to drive their fakes (U200);
- the Ubigo-only delivery range and stock, the products left when every part drops, the driver
  chat's opening and the fake driver, leaving a group order and its link, unreachable slots and
  18+ items at pickup (U204 to U208);
- photo size, very late for pickup, refund days, expired cards, payment records of a deleted
  account, favourites that no longer exist and where leave at the door is remembered (U209), and
  the scheduled orders above five, repricing, the sample data's choices, the builders' readings
  for refunds, Ubigo orders, rewards, mixed cancels and route timing, and a free dish's options
  (U210 to U215).
- a customer editing the text and stars of their public review, shown as Edited with the reply
  kept, or deleting it, at any time, the restaurant's rating following (U221);
- the builder's readings for offer summaries, campaign credits, Ubigo's suggestions, renewal
  days and review edits, and a membership trial refused on an expired card (U227);
- a card refund arriving 5 days after it is made, the warehouse part with no status of its own,
  the price filter taking several levels, shops with no price level, Ubigo's store delivering
  only, so it offers no pickup, renewal by calendar month, an expired card not being saved,
  adding to a placed order from acceptance to the first pick-up, sending in the driver chat until
  1 hour after delivery, and the builder's calls on orders and on 18+ substitutes (U216 to U220,
  U222 to U226, U228, U230), and friends reading a placed group order's status (U231, U233).

What remains is below:

| Topic | What is established | What remains open | Authority / link |
|---|---|---|---|
| Combined deliveries | Up to three restaurants within 2 km, measured from the first; out-of-range ones flagged when the first is removed ([FND-57](../decisions/project-foundation.md#fnd-57--at-most-three-restaurants-close-together)); the fee when only Ubigo products remain and when the driver chat opens are settled ([FND-100](../decisions/project-foundation.md#fnd-100--rules-the-extended-features-need), U205, U206) | What the app offers when an item would add a fourth restaurant, or one out of range | [Requirements](../requirements.md#cart), [Orders](../modules/orders.md#key-business-rules) |
| Cart total | The cart shows items, fee and total ([FND-39](../decisions/project-foundation.md#fnd-39--cart-totals)); a service fee exists ([FND-81](../decisions/project-foundation.md#fnd-81--a-service-fee-and-no-other-extra-fees)) | Whether the cart's total holds the service fee | [Requirements](../requirements.md#cart) |
| Card payments | Charged in full at order; drops refunded to the card first ([FND-100](../decisions/project-foundation.md#fnd-100--rules-the-extended-features-need), U147, U148); saved cards deleted with the account (U191); an expired saved card cannot be charged, and past payments are kept anonymised (U209); a refund arrives 5 days after it is made (U216); an already expired card is not saved (U223), nor can a membership, trial or not, start on one (U227) | Nothing; the screens are I03's | [Payments](../modules/payments.md#key-business-rules) |
| Group orders | Host and friends signed in, up to 10, own items only, the host closes it ([FND-100](../decisions/project-foundation.md#fnd-100--rules-the-extended-features-need), U173); a friend can leave, the host only cancels, and the invite is an app link with a random code (U207); friends read a placed order's live status through Orders, read only (U231, U233) | Nothing; the screens are I03's | [Group Orders](../modules/group-orders.md#key-business-rules) |

## Settled at the second I02 stage gate (FND-102)

Settled: the user approved each as built at the second I02 stage gate on 2026-12-04
([FND-102](../decisions/project-foundation.md#fnd-102--second-i02-stage-gate-passed)), and each is
marked **Approved (FND-102)** on its page. They stay listed here as a record; none is open.

| Topic | What was the builder's call | Page |
|---|---|---|
| Ports of the new modules | The name and calls of each new module's port, as built in I02-E08; the modules, their boundaries and edges were approved before ([FND-99](../decisions/project-foundation.md#fnd-99--module-map-for-the-extended-features)) | [Module map](../modules/README.md#modules) |
| Stores of the new modules | The names, keys and seeds of the extended features' stores | [Persistence](../data/persistence.md#data-ownership) |
| Sample data for the extended features | What the sample data holds, built in I02-E08-026, beside the choices of U212 approved before ([FND-100](../decisions/project-foundation.md#fnd-100--rules-the-extended-features-need)); the fakes register it with System's store registry and a reset restores it ([FND-30](../decisions/project-foundation.md#fnd-30--fake-backend-state-is-kept-on-the-device)) | [Fake backend](../integrations/fake-backend.md#sample-data) |
| Demo controls for the extended features | Which controls there are, built in I02-E08-025 | [Fake backend](../integrations/fake-backend.md#developer-controls), [Demo](../modules/demo.md#key-business-rules) |
| Builder's calls under U226 to U233 | Each call recorded under U226 to U233 in [FND-100](../decisions/project-foundation.md#fnd-100--rules-the-extended-features-need), and the details first settled in the I02-E08 code | Each [module page](../modules/README.md#modules) |

## Builder's calls approved at the I02 stage gate (FND-53)

Settled: the user approved each as built at the I02 stage gate on 2026-12-04
([FND-53](../decisions/project-foundation.md#fnd-53--i02-stage-gate-passed)), and each is marked
**Approved (FND-53)** on its page. They stay listed here as a record; none is open.

| Topic | The builder's call | Page |
|---|---|---|
| Ratings ──> Restaurants | Ratings uses Restaurants; Restaurants owns each restaurant's rating tally, in its `rating-tallies` store, and the Ratings fake feeds it. This replaces the I01 design's tally in System | [Module map](../modules/README.md#dependency-graph), [Ratings](../modules/ratings.md), [Restaurants](../modules/restaurants.md), [persistence](../data/persistence.md#data-ownership) |
| Failure codes | Which dotted codes each port returns, listed on each module page; their names follow FND-49 | Every [module page](../modules/README.md#modules) |
| Phone number input | `+355`, `00355`, `355`, a trunk `0` or nothing before the `6`; spaces, dashes, dots and brackets ignored; then 6 and 8 digits | [System](../modules/system.md#key-business-rules) |
| City names | Matched ignoring case and spaces around them, not accents | [System](../modules/system.md#key-business-rules) |
| Seams only the fakes use | Abstract classes in the fake's Infrastructure folder, not ports: `RidePlanner` and the demo hooks | [Layers](../architecture/layers.md#how-the-fakes-behave-like-a-server) |
| Font files | Served from `public/fonts/poppins/` rather than `src/ui/assets/fonts/` | [Architecture overview](../architecture/overview.md#source-map) |
| Storage engine | One engine for both databases, whose device part stays in I04; a `meta` store in each database with each store's seed version | [Persistence](../data/persistence.md#current-design) |
| Account details | The SMS inbox keeps the last message in memory only; fakes erase a deleted customer's data through deletion hooks, asked in the order Orders, Addresses, Ratings, Support, with Ratings joined through a composition adapter | [Account](../modules/account.md#key-business-rules), [Ratings](../modules/ratings.md#key-business-rules) |
| Starting the fakes | One app initializer: the clock's stored anchor, then the Demo badge, then the notification centre | [Layers](../architecture/layers.md#composition-root) |
| Address details | Field lengths; Skanderbeg Square as central Tirana; joining addresses at sign-in in one call | [Addresses](../modules/addresses.md#key-business-rules) |
| Search and discovery | Only restaurants that deliver to the place; case-, accent- and space-insensitive; open restaurants first | [Restaurants](../modules/restaurants.md#key-business-rules) |
| Delivery time before ordering | Preparation plus a straight-line ride at 25 km/h, since Restaurants may not use Maps; tracking's arrival may differ slightly | [Restaurants](../modules/restaurants.md#key-business-rules), [fake backend](../integrations/fake-backend.md#sample-data) |
| Sample menus | Menus other than Pizzeria Vesa's made up; a fourth Kodra add-on; a sold-out Byrektore item; Mira's two-flavour ice cream; every restaurant within about 1.3 km of the demo address | [Fake backend](../integrations/fake-backend.md#sample-data) |
| Orders | The quote's delivery time range; reorder as a pure step; the order's own address copy; `isCatchUp` changes | [Orders](../modules/orders.md#key-business-rules) |
| Arrival and positions | The arrival is the planned delivered time, changed only by Demo; positions at most every 2 seconds of real time | [Tracking](../modules/tracking.md#key-business-rules) |
| Demo controls | "Decline the next order" kept in memory only; the order controls act on the customer's orders in progress; the component gallery at `/demo/components`; a reset goes to Home and reloads the app | [Demo](../modules/demo.md#key-business-rules) |
| Chat auto-replies | Greeting only for the first message; general chats get the thanks for *cancel* and *where*; a reply's words fixed when sent; no message length limit | [Fake backend](../integrations/fake-backend.md#chat-auto-replies), [Support](../modules/support.md#key-business-rules) |
| Notification details | None for a placed or cancelled order; support notifications only for the signed-in customer's chats; the 6-second banner on the simulated clock | [Notifications](../modules/notifications.md#key-business-rules) |
| Synthetic map layout | Street spacing, Tirana's river, diagonal and park, one town plan for the other cities, 25 km/h | [Maps](../modules/maps.md#key-business-rules) |
| Street names in the other 15 cities | Left to the I02 stage gate by FND-48; made-up names, kept by FND-53 | [Maps](../modules/maps.md#key-business-rules) |
| Component gallery map | The gallery shows no map, since Demo may not use Maps, kept by FND-53. The other choices were a Demo ──> Maps edge, or moving the gallery to the shell | [Design system](../ui/design-system.md#core-components), [Demo](../modules/demo.md#key-business-rules) |
| Banner order and duration | The reset notice first, then the Demo SMS code, then notifications; the reset notice and the SMS banner stay until tapped or dismissed, not 6 seconds | [UI](../ui/README.md#notification-banners) |
| "Cancelled by you" | The words for an order the customer cancelled, beside the approved "Cancelled by support" | [UI](../ui/README.md#accessibility-and-text) |
| Checkbox corner | `--radius-xs`, 4 px, where the mockups draw 6 px | [Design system](../ui/design-system.md#radii) |
| SMS-code input | One one-time-code field drawn as six boxes | [Design system](../ui/design-system.md#core-components) |
| Delivery place on the routes | The routes of Home, search, a restaurant and the cart resolve the place (FND-52) with `resolveDeliveryPlace` and give it to the page as its `place` input; `null` when neither an address nor the device's location is known | [UI](../ui/README.md#delivery-place), [Restaurants](../modules/restaurants.md#key-business-rules), [Cart](../modules/cart.md#key-business-rules), [Addresses](../modules/addresses.md#key-business-rules) |
| Parts from other modules | A screen gets a part drawn by a module it may not use from its route: `OrderParts` brings Tracking's panel and Ratings' form into Orders' order page; `PROFILE_SECTIONS` brings Addresses' saved addresses and Notifications' settings into Account's profile | [UI](../ui/README.md#parts-from-other-modules), [Orders](../modules/orders.md#key-business-rules), [Account](../modules/account.md#key-business-rules) |
| Home bell marker | The home bell has no unread marker, since Restaurants may not use Notifications. The other choice was moving the marker into the shell | [UI](../ui/README.md#shell-and-navigation), [Restaurants](../modules/restaurants.md#key-business-rules) |
| How the read-only screens are built | Screens read the ports themselves through pure view functions, with no application services until I03, except Support's chat list | [UI](../ui/README.md#read-only-screens) |
| Inactive actions on cart and checkout | Shown but doing nothing until I03, not drawn disabled, to keep the mockups' look | [Cart](../modules/cart.md#key-business-rules), [Orders](../modules/orders.md#key-business-rules) |
| Discovery and menu against the mockups | No tablet "Sign in" or "See all" on Home; no "Search the menu"; no tablet cart panel beside the menu; "320 ratings", not "320+"; one illustration per dish key | [Restaurants](../modules/restaurants.md#key-business-rules), [UI](../ui/README.md#shell-and-navigation) |
| Cart against the mockup | The stepper shows a trash icon at quantity 1, where the mockup draws a minus; line thumbnails are tinted squares | [Cart](../modules/cart.md#key-business-rules), [Design system](../ui/design-system.md#core-components) |
| Checkout without a map | No map above the address, as the mockup has, since Orders may not use Maps | [Orders](../modules/orders.md#key-business-rules) |
| Orders list, receipt and rating layouts | 20 orders at a time with "Show more orders"; the list rows, the receipt and the rating form are the builder's design, with no mockup; an inactive "Order again" button | [Orders](../modules/orders.md#key-business-rules), [Ratings](../modules/ratings.md#key-business-rules) |
| Tracking screen details | "Expected around" on the Delivered step until delivery; not built yet: smooth driver movement (it jumps about every 2 seconds), the dotted route travelled, Demo's "Next step" button | [Tracking](../modules/tracking.md#key-business-rules) |
| Sign-in step from the address | `/sign-in?step=code&phone=…` shows the code step, so each step can be previewed | [Account](../modules/account.md#key-business-rules), [UI](../ui/README.md#routes) |
| Screens with no mockup | The profile, the support chat and the notifications list are built from the design system's cards and list rows; the profile and the chat show a sign-in prompt to a signed-out customer until the guard comes in I03 | [UI](../ui/README.md#read-only-screens), [Account](../modules/account.md#key-business-rules), [Support](../modules/support.md#key-business-rules), [Notifications](../modules/notifications.md#key-business-rules) |
| Listing the support chats | With no port call to list them, `SupportConversations` opens the general chat and one for each of the 20 latest orders, starting any not started, and hides empty order chats | [Support](../modules/support.md#key-business-rules) |
| Opening a listed notification | Opens its order or chat but does not mark it read until I03 | [Notifications](../modules/notifications.md#key-business-rules) |
| An address's floor | Shown as the customer typed it | [Addresses](../modules/addresses.md#key-business-rules) |
| Demo preview controls | The sample order is placed for whoever is signed in, signing the demo customer in only when nobody is; sign-in and placing use fake-only calls; the cart controls go through `DemoCartHooks`, with no Demo ──> Cart edge | [Demo](../modules/demo.md#key-business-rules) |
| Per-module text files | Each module's screen words in a file of their own in `src/ui/system/text/`, gathered by `TEXT` | [UI](../ui/README.md#accessibility-and-text) |
| Small fixes before the gate, approved by FND-53 | Main road names move along their road clear of the markers, or are left out, and a river's name is left out under a marker; on a phone the Demo badge sits on top of the bottom bar and the order strip, and in the corner above the cart and action bars elsewhere; the tab icon is the green "ub" of `ubigo-mark.svg` recoloured to `#1E6F4D`; the key screens' end-to-end tests run at 12:00 in Tirana | [Maps](../modules/maps.md#key-business-rules), [UI](../ui/README.md#demo-controls), [Design system](../ui/design-system.md#brand-assets), [code style](code-style.md#tests) |
| New design-system pieces | 6 illustrations drawn for the app beside the mockups' 13, and `<app-food-art>`; the switch; `flow-page.css`; the sheet's media slot; the Phone and Cash icons | [Design system](../ui/design-system.md#icons-and-imagery), [Design system](../ui/design-system.md#core-components) |

## Rule for resolving an unknown

Resolve an unknown through a user-approved decision record or an explicit
approved plan. Link that record here and update the affected design, module, or
UI page. A code implementation can establish current behaviour, but should
not silently be presented as a user-approved product policy.
