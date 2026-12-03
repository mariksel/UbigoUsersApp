# Open Decisions and Explicit Unknowns

Owns the list of what is still open: the questions the user has not answered and the topics a
later initiative will settle. It prevents undocumented assumptions from becoming requirements or
architecture.

## Version and status

- **Design version:** `D0.2.0`.
- **Status:** Known gaps based on the
  [project foundation decisions](../decisions/project-foundation.md) as of 2026-12-03, up to
  FND-49. Each row links the record or page that will settle it. The builder's calls first
  settled in the I02 code are listed [below](#builders-calls-pending-the-i02-stage-gate) until
  the I02 stage gate, as [document governance](document-governance.md#decision-records) asks.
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
| Git remote | A local git repository ([FND-26](../decisions/project-foundation.md#fnd-26--source-repository)); a public-safety check in the foundations ([P-4](../decisions/project-foundation.md#p-4--epics-of-the-first-two-initiatives)) | The remote, and whether the repository is ever published | [Document governance](document-governance.md#public-safety) |

## Product

| Topic | What is established | What remains open | Authority / link |
|---|---|---|---|
| Notifying a support cancellation | Support cancels an accepted order ([FND-16](../decisions/project-foundation.md#fnd-16--customer-cancellation)); the notifying events are accepted, declined, on the way, delivered and support replies (REQ-NOT-1, REQ-NOT-2) | Whether an order cancelled by support also notifies the customer, which REQ-NOT-1 leaves out. The I02 fake does not notify it | [Requirements](../requirements.md#notifications), [Notifications](../modules/notifications.md) |

## Builder's calls pending the I02 stage gate

Each is marked **Proposed (builder's call)** on its page. None is approved until the user says so
at the I02 stage gate.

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
| Street names in the other 15 cities | Left to the I02 stage gate by FND-48; made-up names for now | [Maps](../modules/maps.md#key-business-rules) |
| Component gallery map | The gallery shows no map, since Demo may not use Maps. The other choices: add a Demo ──> Maps edge, or move the gallery to the shell | [Design system](../ui/design-system.md#core-components), [Demo](../modules/demo.md#key-business-rules) |
| Banner order and duration | The reset notice first, then the Demo SMS code, then notifications; the reset notice and the SMS banner stay until tapped or dismissed, not 6 seconds | [UI](../ui/README.md#notification-banners) |
| "Cancelled by you" | The words for an order the customer cancelled, beside the approved "Cancelled by support" | [UI](../ui/README.md#accessibility-and-text) |
| Checkbox corner | `--radius-xs`, 4 px, where the mockups draw 6 px | [Design system](../ui/design-system.md#radii) |
| SMS-code input | One one-time-code field drawn as six boxes | [Design system](../ui/design-system.md#core-components) |

## Rule for resolving an unknown

Resolve an unknown through a user-approved decision record or an explicit
approved plan. Link that record here and update the affected design, module, or
UI page. A code implementation can establish current behaviour, but should
not silently be presented as a user-approved product policy.
