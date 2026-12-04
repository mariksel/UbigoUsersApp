# Architecture Overview

Owns how the source is structured, which stack it is built with, and which way dependencies point.
Layer rules are in [layers](layers.md). What the app does is in the [system
overview](../system/overview.md) and the [requirements](../requirements.md).

## Version and status

- **Architecture version:** `A0.2.4`.
- **Status:** Approved for the stack and style in
  [FND-2](../decisions/project-foundation.md#fnd-2--stack-and-architecture-style) and
  [FND-31](../decisions/project-foundation.md#fnd-31--package-versions), with the devbox
  versions of [FND-101](../decisions/project-foundation.md#fnd-101--package-versions-for-the-devbox)
  until I03 is complete, for the platforms in
  [FND-1](../decisions/project-foundation.md#fnd-1--product-and-platforms),
  [FND-32](../decisions/project-foundation.md#fnd-32--supported-browsers-and-devices-for-now) and
  [FND-33](../decisions/project-foundation.md#fnd-33--native-work-moves-to-the-release-initiative),
  and for the fakes in
  [FND-21](../decisions/project-foundation.md#fnd-21--how-the-backend-is-mocked) and
  [FND-27](../decisions/project-foundation.md#fnd-27--outside-services-are-fakes-for-now).
  Implemented: the [foundations initiative](../roadmap/implementation-roadmap.md) (I02) built the
  workspace, the build, the layers, the composition root and every port's fake. Details first
  settled in the I02 code were the builder's call and are marked **Approved (FND-53)**: the user
  approved them at the I02 stage gate
  ([FND-53](../decisions/project-foundation.md#fnd-53--i02-stage-gate-passed)).
  Details not settled by an earlier decision were the builder's call and are marked
  **Approved (FND-44)**: they were approved at the I01 stage gate
  ([FND-44](../decisions/project-foundation.md#fnd-44--builders-proposals-approved-at-the-i01-gate)).
  What is still open is on the [open decisions](../governance/open-decisions.md) page.

## Style and dependency direction

The app uses the same stack and architecture style as DeliveriesSimulator
([FND-2](../decisions/project-foundation.md#fnd-2--stack-and-architecture-style),
[O-1](../decisions/project-foundation.md#o-1--deliveriessimulator-stack-and-style)). It follows
clean architecture with a framework-free core. Dependencies point inward: UI and Infrastructure
depend on the core, and the core does not depend on them. [Layers](layers.md) describes the layers.
The modules inside them, and which module may use which, are in the [module
map](../modules/README.md).

## Stack

Versions are pinned exactly. They matched DeliveriesSimulator
([FND-31](../decisions/project-foundation.md#fnd-31--package-versions)) until the devbox required
Node 22.21 and packages at least three weeks old
([FND-94](../decisions/project-foundation.md#fnd-94--the-software-must-be-developable-in-the-devbox-environment)).
Until I03 is complete the project uses the devbox set
([FND-101](../decisions/project-foundation.md#fnd-101--package-versions-for-the-devbox)), which
amends FND-31: Angular 21 in place of 22, with the older TypeScript, Vitest, jsdom, Playwright and
lint plugins that go with it. The lockfile is generated under Node 22.21. The return to Angular 22
comes after I03.

| Part | Choice | Version | Status |
|---|---|---|---|
| Language | TypeScript | 5.9.3 | Approved ([FND-101](../decisions/project-foundation.md#fnd-101--package-versions-for-the-devbox), amending [FND-31](../decisions/project-foundation.md#fnd-31--package-versions)) |
| Runtime for tools | Node | 22.21 or later: `engines` is `>=22.21.0`, and `.nvmrc` names 22.21.0 | Approved ([FND-94](../decisions/project-foundation.md#fnd-94--the-software-must-be-developable-in-the-devbox-environment), [FND-101](../decisions/project-foundation.md#fnd-101--package-versions-for-the-devbox)) |
| Framework | Angular: standalone components, OnPush, signals, `inject()`, built-in control flow, zoneless | 21.2.26, with `@angular/build` 21.2.30 | Approved ([FND-2](../decisions/project-foundation.md#fnd-2--stack-and-architecture-style), [FND-101](../decisions/project-foundation.md#fnd-101--package-versions-for-the-devbox)) |
| Components | Angular CDK only, no Angular Material; hand-written components | 21.2.14 | Approved ([FND-2](../decisions/project-foundation.md#fnd-2--stack-and-architecture-style), [FND-101](../decisions/project-foundation.md#fnd-101--package-versions-for-the-devbox)) |
| Data and streams | Immutable.js and RxJS; no NgRx or other state library | 5.1.9 and 7.8.2 | Approved ([FND-2](../decisions/project-foundation.md#fnd-2--stack-and-architecture-style), [FND-31](../decisions/project-foundation.md#fnd-31--package-versions)) |
| Build | Vite with the Analog Angular plugin, not the Angular CLI | Vite 8.3.5, `@analogjs/vite-plugin-angular` 2.9.5 | Approved ([FND-2](../decisions/project-foundation.md#fnd-2--stack-and-architecture-style), [FND-31](../decisions/project-foundation.md#fnd-31--package-versions)) |
| Unit and component tests | Vitest, with jsdom for components; coverage 95/90/90 as DeliveriesSimulator | Vitest and its coverage 4.1.12, jsdom 29.1.1 | Approved ([FND-2](../decisions/project-foundation.md#fnd-2--stack-and-architecture-style), [FND-101](../decisions/project-foundation.md#fnd-101--package-versions-for-the-devbox)) |
| End-to-end tests | Playwright, Chromium only, at phone, tablet and desktop sizes, driving the Chrome installed on the machine (the `chrome` channel), since the devbox has no internet (U171) | 1.56.1 | Approved ([FND-94](../decisions/project-foundation.md#fnd-94--the-software-must-be-developable-in-the-devbox-environment), [FND-101](../decisions/project-foundation.md#fnd-101--package-versions-for-the-devbox), [FND-32](../decisions/project-foundation.md#fnd-32--supported-browsers-and-devices-for-now)) |
| Mutation tests | Stryker, on the pure core, on demand | 10.1.1 | Approved ([FND-2](../decisions/project-foundation.md#fnd-2--stack-and-architecture-style), [FND-31](../decisions/project-foundation.md#fnd-31--package-versions)) |
| Checks | Prettier, Stylelint, ESLint with functional, jsdoc and Angular rules, dependency-cruiser, the core type check, the public-safety check | As DeliveriesSimulator, except angular-eslint 21.4.0, eslint-plugin-jsdoc 63.3.3 and `@vitest/eslint-plugin` 1.6.27; without the `prefer-style-binding` rule, which angular-eslint 21 lacks | Approved ([FND-2](../decisions/project-foundation.md#fnd-2--stack-and-architecture-style), [FND-31](../decisions/project-foundation.md#fnd-31--package-versions), [FND-101](../decisions/project-foundation.md#fnd-101--package-versions-for-the-devbox)) |
| Storage | IndexedDB, tested with `fake-indexeddb` | 6.2.6 for the test package | Approved ([FND-30](../decisions/project-foundation.md#fnd-30--fake-backend-state-is-kept-on-the-device), [FND-31](../decisions/project-foundation.md#fnd-31--package-versions)) |
| Native shell | Capacitor, with Android and iOS projects for `io.ubigo.app`, store name "Ubigo" | 9.0.0 | Planned for I05 ([FND-24](../decisions/project-foundation.md#fnd-24--app-identity), [FND-31](../decisions/project-foundation.md#fnd-31--package-versions), [FND-33](../decisions/project-foundation.md#fnd-33--native-work-moves-to-the-release-initiative)) |

Until the production-readiness initiative (I05) the app is a pure web app, tested in Chrome
([FND-33](../decisions/project-foundation.md#fnd-33--native-work-moves-to-the-release-initiative),
[FND-32](../decisions/project-foundation.md#fnd-32--supported-browsers-and-devices-for-now)).
Capacitor is not installed before then. Because every outside service is a port with a fake
([FND-27](../decisions/project-foundation.md#fnd-27--outside-services-are-fakes-for-now)),
Capacitor and the native adapters that replace the fakes can be added in I05 without changing the
features.

## Runtime composition

Everything runs inside the app. There is no server to start: each backend capability and each other
outside service is an abstract-class port with an in-app fake
([FND-21](../decisions/project-foundation.md#fnd-21--how-the-backend-is-mocked),
[FND-27](../decisions/project-foundation.md#fnd-27--outside-services-are-fakes-for-now)), and the
fakes keep their state on the device in [IndexedDB](../data/persistence.md)
([FND-30](../decisions/project-foundation.md#fnd-30--fake-backend-state-is-kept-on-the-device)).
The fake backend is designed in [fake backend](../integrations/fake-backend.md).

Vite runs the Angular build directly, through the Analog plugin. At startup, a [composition
root](layers.md#composition-root) binds each port to its implementation. Until the backend
integration initiative (I04) every port is bound to its fake. In I04 the backend ports are bound to
HTTP adapters for Ubigo.BackendV0
([FND-22](../decisions/project-foundation.md#fnd-22--backend-contract-timing-and-the-mock-in-foundations));
in I05 the device ports (location, push notifications, SMS code reading) and the map are bound to
native or provider adapters ([FND-25](../decisions/project-foundation.md#fnd-25--maps),
[FND-27](../decisions/project-foundation.md#fnd-27--outside-services-are-fakes-for-now),
[FND-33](../decisions/project-foundation.md#fnd-33--native-work-moves-to-the-release-initiative)).

`src/composition/main.ts` starts the app, with the bindings in `src/composition/app.config.ts`.
As in DeliveriesSimulator, `npm run dev` runs the
development server, `npm run build` makes a build, `npm run preview` serves it, `npm run check`
runs every check and test ([FND-28](../decisions/project-foundation.md#fnd-28--stage-gates)), `npm
run format` formats the code, and `npm run test:mutation` runs mutation testing. The plugin's type
checking is turned on in `vite.config.ts`, so a type error in code or a template fails the build.
The scripts for Capacitor (sync, and running on Android and iOS) are added in I05
([FND-33](../decisions/project-foundation.md#fnd-33--native-work-moves-to-the-release-initiative)).

## Source map

This is the layout built in I02, as in DeliveriesSimulator
([O-1](../decisions/project-foundation.md#o-1--deliveriessimulator-stack-and-style)), with
[module](../modules/README.md) folders inside each layer. Each module page has its own code map.

| Path | Responsibility | Status |
|---|---|---|
| `src/domain/` | Domain layer | Implemented |
| `src/application-core/` | Application.Core layer: pure records and steps, and the ports as abstract classes | Implemented |
| `src/application/` | Application layer: use cases and the services that coordinate them; Demo's, Notifications' and Support's chat list now, the others in I03 | Implemented |
| `src/infrastructure/` | Infrastructure layer: the fakes now, the HTTP and native adapters later | Implemented |
| `src/ui/` | UI layer: the shell, the sections, the design system's components, the text catalogue, and each module's screens, read-only until I03 ([UI](../ui/README.md#read-only-screens)) | Implemented |
| `src/composition/` | Composition root, outside the layers: `main.ts`; `app.config.ts`, with the routes, the browser's `AppReload` and the fakes' providers; `fake-backend.providers.ts`, with the one app initializer that starts the fakes; and one providers file per module in `fakes/` | Implemented |
| `index.html`, `vite.config.ts`, `tsconfig.json`, `tsconfig.app.json` | Entry page and build | Implemented |
| `.dependency-cruiser.cjs`, `tsconfig.core.json` | [Architecture check](layers.md#checking-the-rules), reading the [dependency graph](../modules/README.md#dependency-graph) | Implemented |
| `vitest.config.ts`, `playwright.config.ts`, `tsconfig.spec.json` | Test tools: Vitest's core, UI and tools projects, where the UI project, which also runs the composition root's specs, sends only `src/ui/` files through the Angular compiler; Playwright with phone, tablet and desktop viewports in Chromium | Implemented |
| `stryker.config.json`, `vitest.stryker.config.ts` | Mutation testing | Implemented |
| `.editorconfig`, `.gitattributes`, `.prettierrc.json`, `.prettierignore`, `eslint.config.mjs`, `.stylelintrc.json` | Code style | Implemented |
| `public/fonts/poppins/` | Poppins font files and their licence, bundled so the app works offline (**Approved (FND-44)**); served from `public/` rather than `src/ui/assets/fonts/` (**Approved (FND-53)**) | Implemented |
| `public/brand/` | The logos the app shows | Implemented |
| `public/illustrations/` | The flat food illustrations ([design system](../ui/design-system.md#icons-and-imagery)) | Implemented |
| `*.spec.ts`, beside the code they test | Unit and component tests | Implemented |
| `*.testing.ts`, beside the code they stand in for | Helpers for those tests, such as a manual clock | Implemented |
| `e2e/` | End-to-end tests | Implemented |
| `scripts/` | Project tools: the public-safety, offline and licence checks, with the list of shipped assets and their licences (`asset-licences.json`); the version report; the background mutation runner; and the specs for core purity and layer folders | Implemented |
| `capacitor.config.ts`, `android/`, `ios/` | Capacitor configuration and the native projects for `io.ubigo.app` | Planned for I05 ([FND-33](../decisions/project-foundation.md#fnd-33--native-work-moves-to-the-release-initiative)) |

## Operational architecture constraints

- **No server needed.** The app is developed against fakes inside it, so it can be finished before
  the backend ([FND-3](../decisions/project-foundation.md#fnd-3--backend-and-independence-from-it),
  [FND-21](../decisions/project-foundation.md#fnd-21--how-the-backend-is-mocked)). Nothing runs
  besides the app.
- **Works offline.** Because the fakes and their data are on the device, every feature works with
  no network ([FND-21](../decisions/project-foundation.md#fnd-21--how-the-backend-is-mocked),
  [FND-30](../decisions/project-foundation.md#fnd-30--fake-backend-state-is-kept-on-the-device)).
  How the app behaves offline with the real backend is designed in I04.
- **No native plugins or third-party SDKs** before I05: no SMS, push, location, map or chat SDK
  ([FND-27](../decisions/project-foundation.md#fnd-27--outside-services-are-fakes-for-now),
  [FND-33](../decisions/project-foundation.md#fnd-33--native-work-moves-to-the-release-initiative)).
- **Chrome only for now.** Other browsers and the minimum Android and iOS versions are settled in
  I05
  ([FND-32](../decisions/project-foundation.md#fnd-32--supported-browsers-and-devices-for-now)).
- **Albania only, in English.** Prices in Albanian Lek (ALL), phone numbers with +355, the 16
  Albanian cities the backend accepts, time zone Europe/Tirane
  ([FND-11](../decisions/project-foundation.md#fnd-11--launch-market)). English only, with the text
  kept in one catalogue ([FND-10](../decisions/project-foundation.md#fnd-10--languages)).
- **Light theme only,** with colours as tokens
  ([FND-29](../decisions/project-foundation.md#fnd-29--theme)).
- **Mobile first.** Tablet and web look roughly like the tablet version
  ([FND-1](../decisions/project-foundation.md#fnd-1--product-and-platforms)); the
  [UI](../ui/README.md) page describes the layouts.
- **Local git repository** for now; the remote is decided later
  ([FND-26](../decisions/project-foundation.md#fnd-26--source-repository)).
- Hosting of the web version is [undecided](../governance/open-decisions.md).

## Architecture decisions and evolution

- [Project foundation decisions](../decisions/project-foundation.md)
- Planned structural changes: HTTP adapters for the backend in I04
  ([FND-22](../decisions/project-foundation.md#fnd-22--backend-contract-timing-and-the-mock-in-foundations));
  Capacitor, the native projects and the native and provider adapters in I05
  ([FND-33](../decisions/project-foundation.md#fnd-33--native-work-moves-to-the-release-initiative),
  [FND-27](../decisions/project-foundation.md#fnd-27--outside-services-are-fakes-for-now)).
