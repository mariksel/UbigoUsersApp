# Open Decisions and Explicit Unknowns

Owns the list of what is still open: the questions the user has not answered and the topics a
later initiative will settle. It prevents undocumented assumptions from becoming requirements or
architecture.

## Version and status

- **Design version:** `D0.1.0`.
- **Status:** Known gaps based on the
  [project foundation decisions](../decisions/project-foundation.md) as of 2026-12-03, up to
  FND-44. This is not a proposal list; each row links the record or page that will settle it.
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
| Notifying a support cancellation | Support cancels an accepted order ([FND-16](../decisions/project-foundation.md#fnd-16--customer-cancellation)); the notifying events are accepted, declined, on the way, delivered and support replies (REQ-NOT-1, REQ-NOT-2) | Whether an order cancelled by support also notifies the customer, which REQ-NOT-1 leaves out | [Requirements](../requirements.md#notifications), [Notifications](../modules/notifications.md) |

## Rule for resolving an unknown

Resolve an unknown through a user-approved decision record or an explicit
approved plan. Link that record here and update the affected design, module, or
UI page. A code implementation can establish current behaviour, but should
not silently be presented as a user-approved product policy.
