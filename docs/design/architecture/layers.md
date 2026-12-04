# Layer Responsibilities and Contracts

Owns what each layer may do and what it may depend on, how the ports to outside services are bound,
and how the fakes behind them behave like a server. The overall structure is in the [architecture
overview](overview.md).

## Version and status

- **Architecture version:** `A0.2.1`.
- **Status:** Approved in
  [FND-2](../decisions/project-foundation.md#fnd-2--stack-and-architecture-style) as
  DeliveriesSimulator's layers
  ([O-1](../decisions/project-foundation.md#o-1--deliveriessimulator-stack-and-style)), and for
  ports with fakes in
  [FND-21](../decisions/project-foundation.md#fnd-21--how-the-backend-is-mocked),
  [FND-22](../decisions/project-foundation.md#fnd-22--backend-contract-timing-and-the-mock-in-foundations)
  and [FND-27](../decisions/project-foundation.md#fnd-27--outside-services-are-fakes-for-now).
  Implemented in the foundations initiative (I02), and enforced by `npm run check:architecture`
  and the purity specs in `scripts/`. Details marked **Approved (FND-44)** were the builder's call,
  approved at the I01 stage gate
  ([FND-44](../decisions/project-foundation.md#fnd-44--builders-proposals-approved-at-the-i01-gate)).
  Details first settled in the I02 code were the builder's call and are marked
  **Approved (FND-53)**: the user approved them at the I02 stage gate
  ([FND-53](../decisions/project-foundation.md#fnd-53--i02-stage-gate-passed)).

## Layer model

There are five layers, as in DeliveriesSimulator. Domain, Application.Core, and Application form
the framework-free core: they do not import Angular or call browser APIs. Application.Core sits
between Application and Domain and wraps Domain.

| Layer | Folder | Responsibility | May depend on |
|---|---|---|---|
| Domain | `src/domain` | Entities and value objects, such as a cart, an order's status, money in ALL and an Albanian phone number, and the rules that always hold, as immutable classes whose methods are pure | Nothing outside itself |
| Application.Core | `src/application-core` | Pure records and steps the use cases share, and the ports: one abstract class for each outside service, which Infrastructure implements | Domain |
| Application | `src/application` | Use cases, such as placing an order or verifying a sign-in code, and the services that coordinate them | Application.Core, Domain |
| Infrastructure | `src/infrastructure` | Everything at the edge: the fakes of the backend and the other outside services now, the HTTP and native adapters later; device storage | Application.Core, Domain |
| UI | `src/ui` | Angular views, which call Application | Application, Application.Core, Domain |

Each layer has a top-level source folder with [module](../modules/README.md) folders inside, and
one module can appear in several layers. A module gets a folder in a layer when it has code there,
and its code map is updated then. As in DeliveriesSimulator, the Domain and Infrastructure roots
hold module folders only, and shared code sits in the [System](../modules/system.md) module. A
module folder exists only once it has code: no empty folders are kept. A layer with no code at
all would hold a `.gitkeep` file, so git keeps its folder; none does now. UI's root also holds
`shell/`, `styles.css` and `test-setup.ts`; `scripts/layer-folders.spec.mjs` checks what each
root may hold.

## Ports to outside services

Every outside service is a port with a fake, until the HTTP adapters of I04 and the real providers
chosen in I05 replace them
([FND-21](../decisions/project-foundation.md#fnd-21--how-the-backend-is-mocked),
[FND-27](../decisions/project-foundation.md#fnd-27--outside-services-are-fakes-for-now),
[FND-35](../decisions/project-foundation.md#fnd-35--real-providers-are-chosen-in-i05)). A port is
an abstract class in `src/application-core/<module>/`. Its fake is in
`src/infrastructure/<module>/`. Application calls the port and never knows which implementation it
has.

| Outside service | Port module | Fake now | Real adapter |
|---|---|---|---|
| Backend API, one port or more per module (sign-in, profile, addresses, restaurants, orders, tracking, ratings, support chat) | Each module that calls it | In-memory fake with state in IndexedDB ([FND-30](../decisions/project-foundation.md#fnd-30--fake-backend-state-is-kept-on-the-device)) | HTTP adapter for Ubigo.BackendV0, designed and written in I04 ([FND-22](../decisions/project-foundation.md#fnd-22--backend-contract-timing-and-the-mock-in-foundations)) |
| SMS codes | [Account](../modules/account.md) | The code is shown on screen ([FND-27](../decisions/project-foundation.md#fnd-27--outside-services-are-fakes-for-now)) | Decided in I05 ([FND-27](../decisions/project-foundation.md#fnd-27--outside-services-are-fakes-for-now), [FND-33](../decisions/project-foundation.md#fnd-33--native-work-moves-to-the-release-initiative)) |
| Push notifications | [Notifications](../modules/notifications.md) | An in-app banner ([FND-27](../decisions/project-foundation.md#fnd-27--outside-services-are-fakes-for-now)) | Decided in I05; the backend uses FCM today ([O-3](../decisions/project-foundation.md#o-3--backend-api-conventions)) |
| Device location | [Addresses](../modules/addresses.md) | A location picked on the synthetic map ([FND-27](../decisions/project-foundation.md#fnd-27--outside-services-are-fakes-for-now)) | Decided in I05 |
| Maps | [Maps](../modules/maps.md) | A synthetic map ([FND-25](../decisions/project-foundation.md#fnd-25--maps)) | Decided in I05 ([FND-25](../decisions/project-foundation.md#fnd-25--maps)) |
| Chat delivery | [Support](../modules/support.md) | Auto-replies from a fake support agent | The messages go through the Ubigo backend's API ([FND-17](../decisions/project-foundation.md#fnd-17--contact-and-support)), wired in I04; how they are delivered live is decided in I05 ([FND-27](../decisions/project-foundation.md#fnd-27--outside-services-are-fakes-for-now), [FND-35](../decisions/project-foundation.md#fnd-35--real-providers-are-chosen-in-i05)) |

The [integrations](../integrations/README.md) page lists every port by name, and [fake
backend](../integrations/fake-backend.md) designs the fakes.

A port speaks in the core's own types and typed results, not in HTTP or provider terms. A fake
returns the same typed failures a real adapter would, so the screens for errors are built and
tested against the fakes ([validation and errors](#validation-and-errors)).

## Composition root

Application depends on the ports Application.Core defines and never on an Infrastructure module. A
composition root outside the five layers binds each port to its implementation at startup, through
Angular's dependency injection, and is the only code that may see every layer. Each port's abstract
class is its own injection token, as in DeliveriesSimulator.

- **Now (I02 and I03):** every port is bound to its fake.
- **I04:** the backend ports are bound to HTTP adapters
  ([FND-22](../decisions/project-foundation.md#fnd-22--backend-contract-timing-and-the-mock-in-foundations)).
- **I05:** Capacitor is added, and the SMS, push, location and map ports are bound to native or
  provider adapters
  ([FND-27](../decisions/project-foundation.md#fnd-27--outside-services-are-fakes-for-now),
  [FND-33](../decisions/project-foundation.md#fnd-33--native-work-moves-to-the-release-initiative)).

**Approved (FND-44):** the bindings are grouped by provider in
`src/composition/`, with `fake-backend.providers.ts` now and an HTTP group added in I04, and
`app.config.ts` picks the group. As built in I02, `fake-backend.providers.ts` gathers one
providers file per module from `src/composition/fakes/`, and `app.config.ts` spreads its
`FAKE_BACKEND_PROVIDERS` beside the routes and the `AppReload` binding, which reloads the
browser page (`src/ui/system/app-reload.ts`). The [Demo](../modules/demo.md) controls are bound
only with the fakes, so a build against the real backend has no demo controls. How a build
chooses its group (for example a Vite mode) is decided in I04.

**Approved (FND-53):** the fakes start through one app initializer, in this order: the
simulated clock loads its stored anchor, so the time goes on from where it was; the shell's Demo
badge shows the clock's speed and follows its changes; then `NotificationCentre.start()` loads
the device's list and starts receiving, so changes made while the app was closed are listed
without banners.

## How the fakes behave like a server

The fakes stand in for the server, so they also simulate what happens there: the restaurant
accepting or declining an order
([FND-15](../decisions/project-foundation.md#fnd-15--restaurant-accepts-or-declines)), the order
moving on, the driver moving on the map, and support replying in the chat
([FND-22](../decisions/project-foundation.md#fnd-22--backend-contract-timing-and-the-mock-in-foundations)).
The detailed timeline is in [fake backend](../integrations/fake-backend.md).

**Approved (FND-44):**

- **Driven by a clock port.** System's `Clock` port gives the time. The fakes never read the
  device's clock or start their own timers: each fake works out its state from stored times and the
  clock's `now`. For example, an order placed at a time and accepted after 45 seconds is "accepted"
  for any `now` at or after that moment. A `Scheduler` port, also in System, wakes the fakes when
  the next step is due, so the screens update.
- **A simulated clock in the app.** The composition root binds `Clock` to a simulated clock that
  runs at a chosen speed and can be advanced by the [Demo](../modules/demo.md) controls. The whole
  app reads the same clock, so countdowns on screen match the fakes.
- **A manual clock in tests.** Tests bind a manual clock that moves only when the test says so, so
  every timed step is deterministic. Randomness, such as an SMS code or a generated ID, comes from
  System's `RandomSource` port, which tests bind to a fixed sequence.
- **Pure rules, kept in Infrastructure.** The fakes' rules (when a restaurant accepts, where the
  driver is) are pure functions inside each fake's Infrastructure folder, tested with the manual
  clock. They are not Domain rules: the real backend owns them, and they go away when the HTTP
  adapter replaces the fake.
- **One fake per module, following the module graph.** A fake uses only the modules its own module
  may use. The Orders fake owns the whole order timeline; the Tracking fake works out the driver's
  position from that timeline and the map, so Orders never calls Tracking. Notifications watches
  the Orders and Support fakes and turns their changes into banners.
- **Seams only the fakes use stay in Infrastructure.** **Approved (FND-53):** where one
  fake needs another that its module may use, but no real adapter will, the seam is an abstract
  class in the fake's own Infrastructure folder, bound by the composition root, not a port in
  Application.Core: the Orders fake's `RidePlanner`, served by Tracking's `MapRidePlanner`, and
  the [Demo](../modules/demo.md) hooks on the Orders, Tracking, Support and Account fakes.
- **Survives restarts.** The fakes' state and the clock's anchor are stored in IndexedDB
  ([FND-30](../decisions/project-foundation.md#fnd-30--fake-backend-state-is-kept-on-the-device)).
  Because state is worked out from stored times, an order placed before the app was closed has
  moved on when it is opened again.

## Checking the rules

As in DeliveriesSimulator, `npm run check:architecture` fails when a dependency points the wrong
way, when the core imports Angular or uses a browser API, or when one module imports another
without the [module map](../modules/README.md#dependency-graph) showing that dependency.
`.dependency-cruiser.cjs` holds the rules and reads the graph from the module map, and
`tsconfig.core.json` compiles the core without browser types. The same rules apply to fakes: a fake
in `src/infrastructure/orders/` may use `src/infrastructure/restaurants/` only because Orders may
use Restaurants.

An Angular import in the core is caught by dependency-cruiser's `core-is-framework-free` rule,
not by the core type check. `scripts/core-purity.spec.mjs`, run with the tests, also refuses the
time, randomness and browser globals the core may reach only through ports, such as `Date`,
`setTimeout`, `crypto`, `window` and `indexedDB`, and `scripts/layer-folders.spec.mjs` checks the
layer roots.

## Immutability

Domain and Application.Core are strictly immutable and pure; Application.Core's only classes are
its ports. Application does the orchestration and may hold mutable services to do it, such as the
service that holds the signed-in session or the cart, while its data stays immutable except where a
benchmark proves that is a considerable performance problem, as in DeliveriesSimulator
([O-1](../decisions/project-foundation.md#o-1--deliveriessimulator-stack-and-style)). Each module's
state is an immutable class in Domain, and its commands return a new state.

## Data and mapping flow

Inner layers define their own data shapes and know nothing about outer ones. UI converts the core's
shapes into its own. Infrastructure converts them into what it stores or sends, so Angular, storage
and HTTP shapes do not reach the core.

- **Persisted records.** Nothing is stored directly. Each stored record has its own `Persisted*`
  type, such as `PersistedOrder`, with a schema version, and a repository in Infrastructure maps
  every persisted record to its application record and back
  ([persistence](../data/persistence.md)).
- **Backend shapes.** The fakes return the core's types. In I04 the HTTP adapters map the backend's
  JSON, which is camelCase with numeric enums and ISO-8601 UTC times
  ([O-3](../decisions/project-foundation.md#o-3--backend-api-conventions)), to the same types, so
  the features do not change.

## Validation and errors

Each layer checks its own concerns:

- UI checks form input for quick feedback, such as a phone number's format.
- Application checks use-case input, such as a cart that is empty or from a restaurant that is
  closed.
- Domain enforces the rules that must always hold, such as one restaurant per cart.

Expected failures are returned as typed results, never thrown. They include a wrong SMS code, an
order that can no longer be cancelled
([FND-16](../decisions/project-foundation.md#fnd-16--customer-cancellation)), a restaurant that
declined ([FND-15](../decisions/project-foundation.md#fnd-15--restaurant-accepts-or-declines)), no
network once a real backend exists, and a full IndexedDB. Exceptions are reserved for bugs. UI
shows each typed result in words from the text catalogue
([FND-10](../decisions/project-foundation.md#fnd-10--languages)) and has one catch-all for the
rest.

**Approved (FND-44):** each failure carries a dotted code, such as
`order.cannotCancel`, in the style of the backend's error codes
([O-3](../decisions/project-foundation.md#o-3--backend-api-conventions)), so the I04 adapters can
map the backend's codes onto the same results. The real codes are designed in I04
([FND-22](../decisions/project-foundation.md#fnd-22--backend-contract-timing-and-the-mock-in-foundations)).

## Cross-links

- [Architecture overview](overview.md)
- [Capabilities and modules](../modules/README.md)
- [Integrations](../integrations/README.md) and [fake backend](../integrations/fake-backend.md)
- [Persistence](../data/persistence.md)
