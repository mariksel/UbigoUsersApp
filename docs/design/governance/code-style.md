# Code Style

Owns how the code is written. The rules are DeliveriesSimulator's, adopted with its stack and
architecture style ([FND-2](../decisions/project-foundation.md#fnd-2--stack-and-architecture-style)
and [FND-20](../decisions/project-foundation.md#fnd-20--docs-and-backlog-system)). Where this app
needs something different, the rule says so and is marked **Approved (FND-44)**: the builder's
changes were approved at the I01 stage gate
([FND-44](../decisions/project-foundation.md#fnd-44--builders-proposals-approved-at-the-i01-gate)).

## Version and status

- **Design version:** `D0.1.4`.
- **Status:** Approved by adoption, and the changes for this app in FND-44 and, for the rules
  first set in the I02 code, at the I02 stage gate
  ([FND-53](../decisions/project-foundation.md#fnd-53--i02-stage-gate-passed)). The tooling that
  checks the rules was set up in I02-E01, and the code written in I02 follows them, so most rules
  are Applied. A rule stays Planned where nothing it names exists yet, such as follow-ups, or
  where its check is not written yet. The
  [development backlog](../../backlogs/development-backlog.md) tracks the work.

## How to read this page

- **Source:** where a rule comes from. "DeliveriesSimulator" means its user chose the rule there,
  comparing Google's TypeScript guide, Angular's guide (v22), Airbnb's JavaScript guide, and
  Microsoft's TypeScript guidelines (written for that compiler's own contributors only); the guides
  it agrees with follow. Where they disagree, the user's choice wins. "Approved (FND-44)" or
  "Approved (FND-53)" marks a change for this app. A cited record, such as FND-10, is the
  decision the rule rests on.
- **Checked by:** Prettier, ESLint, Stylelint, dependency-cruiser, a test, or review, where no tool
  can check it.
- **Status:** Planned means the foundations initiative (I02) applies it, or the stage it names.
  Applied means the code follows it.

## Layout

| Rule | Source | Checked by | Status |
| --- | --- | --- | --- |
| 4 spaces. `package.json` and its lock file stay at 2, as npm writes them; Markdown follows [document governance](document-governance.md) | DeliveriesSimulator; Microsoft | Prettier | Applied |
| Single quotes | DeliveriesSimulator; Google, Airbnb | Prettier | Applied |
| Semicolons | DeliveriesSimulator; Google | Prettier | Applied |
| Trailing commas everywhere | DeliveriesSimulator | Prettier | Applied |
| Lines under 100 characters, with code styled vertically rather than horizontally. A string, test title, or selector that cannot break sensibly may run over | DeliveriesSimulator | Prettier, ESLint for comments | Applied |
| LF line endings, UTF-8, a final newline, no trailing whitespace | DeliveriesSimulator | `.editorconfig`, `.gitattributes` | Applied |
| Every `if` has braces | DeliveriesSimulator; stricter than all the guides | ESLint | Applied |
| When Capacitor is added in I05, its generated platform folders (`android/`, `ios/`) are excluded from lint, format, and public-safety checks ([FND-33](../decisions/project-foundation.md#fnd-33--native-work-moves-to-the-release-initiative)) | Approved (FND-44) | The ignore lists of Prettier, ESLint, Stylelint, and the public-safety check | Planned, from I05 |

## Naming

| Rule | Source | Checked by | Status |
| --- | --- | --- | --- |
| Types, classes, and const objects in PascalCase, with PascalCase keys | DeliveriesSimulator | ESLint | Applied |
| Functions and variables in camelCase; module constants in CONSTANT_CASE; no leading underscores, except unused parameters | DeliveriesSimulator; Google | ESLint | Applied |
| Files in kebab-case | Angular | Review | Applied |
| A file is named for the feature or concept, with no `-module` suffix: `orders.ts`, not `orders-module.ts` | DeliveriesSimulator | Review | Applied |
| Whole words in names, allowing loop indexes and common terms such as `id` | DeliveriesSimulator; Microsoft, Airbnb | Review | Applied |
| Booleans read as questions: `isOpen`, `hasDriver` | DeliveriesSimulator; Airbnb | ESLint | Applied |
| Times and distances state their unit: `maxDelayMs`, `distanceMetres` | DeliveriesSimulator | Review | Applied |
| Acronyms as whole words: `JsonValue`, `orderId` | Google | Review | Applied |
| The domain's words are `driver` and `restaurant`, not `courier` and `merchant`, in code, screens, tokens and docs, matching the backend ([FND-41](../decisions/project-foundation.md#fnd-41--driver-not-courier)) | DeliveriesSimulator; FND-41 | Review | Applied |
| The person who orders is a `customer`, not a `user` or `client` ([FND-5](../decisions/project-foundation.md#fnd-5--who-the-app-is-for)) | Approved (FND-44) | Review | Applied |
| One word per concept: always `driver`, with no synonyms | DeliveriesSimulator | Review | Applied |
| Commands are plain functions with imperative names: `placeOrder`, `cancelOrder` | DeliveriesSimulator | Review | Applied |
| Follow-ups are named as requests: `NotifyCustomer`, `MoveDriver` | DeliveriesSimulator | Review | Planned |

## Functions and control flow

| Rule | Source | Checked by | Status |
| --- | --- | --- | --- |
| A top-level function short enough for one line is an arrow function, even when the formatter wraps it; anything longer is a declaration | DeliveriesSimulator | ESLint, partly | Applied |
| Every function states its return type, unless it is a callback typed by where it is passed | DeliveriesSimulator; stricter than Google | ESLint | Applied |
| A state function takes the state first: `cancelOrder(state, orderId)` | DeliveriesSimulator | Review | Applied |
| A call's result goes into a local before it is passed as an argument, with no exceptions, in source and tests: `const order = placeOrder(state, cart);` then `trackOrder(order, clock)` | DeliveriesSimulator | ESLint | Applied |
| Never reassign parameters | DeliveriesSimulator; Airbnb | ESLint | Applied |
| No `else` after `return` | DeliveriesSimulator; Airbnb | ESLint | Applied |
| No nested ternaries | DeliveriesSimulator; Airbnb | ESLint | Applied |
| Complexity of at most 10 per function | DeliveriesSimulator | ESLint | Applied |
| No magic numbers, outside tests. -1, 0, 1, and 2 do not count | DeliveriesSimulator | ESLint | Applied |
| `switch` always has a `default`, and handles every case of a const object | DeliveriesSimulator; Google | ESLint | Applied |
| Conditions are explicit: `order !== undefined`, not `order` | DeliveriesSimulator | ESLint | Applied |
| Side effects happen only at the edges: time, randomness, storage, the network, device features, and any other outside dependency stay in Infrastructure, and reach the core through ports, the abstract classes Infrastructure implements ([FND-21](../decisions/project-foundation.md#fnd-21--how-the-backend-is-mocked), [FND-27](../decisions/project-foundation.md#fnd-27--outside-services-are-fakes-for-now)) | DeliveriesSimulator | dependency-cruiser, ESLint, a test | Applied |
| UI never calls Capacitor plugins, `fetch`, `localStorage`, `indexedDB`, `window`, or `document` directly; it reaches them only through ports ([FND-21](../decisions/project-foundation.md#fnd-21--how-the-backend-is-mocked), [FND-27](../decisions/project-foundation.md#fnd-27--outside-services-are-fakes-for-now)) | Approved (FND-44) | ESLint restricted globals and imports, dependency-cruiser | Applied |

## Types and modules

| Rule | Source | Checked by | Status |
| --- | --- | --- | --- |
| Fixed sets of values are const objects, not enums or unions of literals | DeliveriesSimulator | ESLint | Applied |
| `interface` for object shapes; `type` for unions and aliases | DeliveriesSimulator; Google | ESLint | Applied |
| Every interface name starts with `I`: `IOrderLine`, `IDeliveryAddress`. Abstract classes keep plain names: `Clock` | DeliveriesSimulator; against Google and Microsoft | ESLint | Applied |
| Follow-ups are a union of interfaces, `FollowUp`, with no shared base | DeliveriesSimulator | Compiler | Planned |
| The `private` keyword, not `#` | DeliveriesSimulator; Google | ESLint | Applied |
| A class's members in this order: static fields, static methods, fields, getters and setters, the constructor, then methods. Fields, getters, and setters go private, protected, public; methods go public, protected, private; statics follow the same access order. A getter and its setter sit side by side | DeliveriesSimulator | ESLint | Applied |
| Both `null` and `undefined`, by meaning: `null` for a known absence in a record, `undefined` for not found or not passed | DeliveriesSimulator | Review | Applied |
| Distinct ID types, such as `OrderId` and `RestaurantId`, as branded strings rather than plain `string` | DeliveriesSimulator | Compiler | Applied |
| A persisted record's type is its application type with a `Persisted` prefix: `IPersistedOrder` | DeliveriesSimulator | Review | Applied |
| A Domain class has readonly parameter properties, a `declare private readonly brand: never` so that no object literal passes for it, a private constructor that freezes the instance, and static constructors: `create(fields)`, taking `FieldsOf<T>` and checking invariants, and `createNew` where making a new one differs from rebuilding one. A method that changes it returns a new instance | DeliveriesSimulator | ESLint for private constructors and readonly fields; compiler for the brand; review | Applied |
| Money is whole minor units, in a branded `Money` type, in Albanian Lek ([FND-11](../decisions/project-foundation.md#fnd-11--launch-market)) | DeliveriesSimulator | Compiler | Applied |
| No `as` assertions in source, except in the small functions that create IDs and branded numbers: in the files that hold an ID beside its class or on its own, each module's or System submodule's `numbers.ts`, such as `system/money/numbers.ts`, and System's `math.ts` | DeliveriesSimulator; Google | ESLint | Applied |
| Domain, Application.Core, and Application work only with strongly typed values, never JSON or JSON-shaped data. Parsing, serializing, and JSON checks belong in Infrastructure, at persistence, the backend API, and other IO | DeliveriesSimulator | ESLint, for `JSON.parse`, `JSON.stringify`, and JSON imports; review | Applied |
| No primitive types for domain values: a field with a fixed set of values is a const-object type, an identity is a branded ID, and times, durations, counts, and amounts are branded numbers | DeliveriesSimulator | Compiler, review | Applied |
| In source, a value that must exist goes through `required`, not `!`; tests may use `!` | DeliveriesSimulator's strict lint choice | ESLint | Applied |
| Named exports only, except tool config files that require a default | DeliveriesSimulator; Google | ESLint | Applied |
| Imports use relative paths, with no path aliases | DeliveriesSimulator; Google | Review | Applied |
| The compiler uses `exactOptionalPropertyTypes`, `noUnusedLocals`, `noUnusedParameters`, and `verbatimModuleSyntax`, and keeps `noPropertyAccessFromIndexSignature` | DeliveriesSimulator | Compiler | Applied |
| The compiler also uses `allowUnreachableCode: false` and `noUncheckedSideEffectImports` | DeliveriesSimulator | Compiler | Applied |
| The compiler's target and library are ES2024, the lowest with both `toSorted` and `Object.groupBy`. Chrome supports it ([FND-32](../decisions/project-foundation.md#fnd-32--supported-browsers-and-devices-for-now)); the target is checked again when the minimum Android and iOS versions are set in I05 | DeliveriesSimulator | Compiler | Applied |
| Type-only imports are marked `import type` | DeliveriesSimulator | ESLint | Applied |
| One concept per file | DeliveriesSimulator; Angular | Review | Applied |
| No import cycles between files | DeliveriesSimulator | dependency-cruiser | Applied |

## Comments

| Rule | Source | Checked by | Status |
| --- | --- | --- | --- |
| Every exported function, class, type, and constant has a doc comment | DeliveriesSimulator; Google | ESLint | Applied |

## Angular

| Rule | Source | Checked by | Status |
| --- | --- | --- | --- |
| Standalone components only, with no `NgModule`. The code stays modular through its feature folders | DeliveriesSimulator | ESLint | Applied |
| OnPush change detection on every component | DeliveriesSimulator | ESLint | Applied |
| Signals for state: `signal()`, `computed()`, `input()`, `output()` | DeliveriesSimulator | ESLint, review | Applied |
| `inject()`, not constructor injection | DeliveriesSimulator; Angular | ESLint | Applied |
| `protected` for members only the template reads | DeliveriesSimulator; Angular | Review | Applied |
| Angular members first among the fields of their access level, and `readonly`. Statics and the access order come first | DeliveriesSimulator; Angular | Review | Applied |
| Event handlers named for what they do, not the event | DeliveriesSimulator; Angular | Review | Applied |
| Every interactive control, such as a button, a tab, a link, or a slider, has an accessible name and a touch target of at least 48×48 CSS px, the design system's touch-target size and the [UI](../ui/README.md#breakpoints) page's. This replaces DeliveriesSimulator's rule that every control has a tooltip, which suits a desktop app but not touch screens ([FND-1](../decisions/project-foundation.md#fnd-1--product-and-platforms)) | Approved (FND-44) | Review; an end-to-end test where practical | Applied |
| Text shown to users comes from the text catalogue, not literals in templates or components ([FND-10](../decisions/project-foundation.md#fnd-10--languages)) | Approved (FND-44), as FND-10's own builder's call | A test for templates (`src/ui/system/text/literal-text.spec.ts`); review for components | Applied |
| No logic in components: they present, and Application decides | DeliveriesSimulator; Angular | Review | Applied |
| What a view shows is computed by a tested pure function | DeliveriesSimulator | Review | Applied |
| Built-in control flow only: `@if` and `@for` | DeliveriesSimulator | ESLint | Applied |
| `class` and `style` bindings, not `NgClass` or `NgStyle` | DeliveriesSimulator; Angular | ESLint | Applied |
| Separate template and style files, named the same, once a component is more than a few lines | DeliveriesSimulator; Angular | Review | Applied |
| A component split into several files has its own folder of the same name inside its feature folder, such as `src/ui/orders/order-card/`. Its pure-function helpers stay in the feature folder, even when only it uses them | DeliveriesSimulator | Review | Applied |
| Lazy-loaded routes for each top-level section | DeliveriesSimulator | Review | Applied |
| No manual `subscribe` in components | DeliveriesSimulator | ESLint, review | Applied |
| No direct DOM access, except a drawing surface such as the synthetic map ([FND-25](../decisions/project-foundation.md#fnd-25--maps)), which reaches only its own element | DeliveriesSimulator | ESLint, review | Applied |
| `@for` tracks a real ID, unless a list has no identity | DeliveriesSimulator | Review | Applied |
| Colours, spacing, radii, and font sizes only from CSS variables, the [design tokens](../ui/design-system.md), with no inline styles. DeliveriesSimulator's rule covers colours and spacing; radii and font sizes are added here ([FND-29](../decisions/project-foundation.md#fnd-29--theme)) | DeliveriesSimulator; Approved (FND-44) for radii and font sizes | Stylelint, ESLint | Applied |

## Immutability

The design is in the [layers](../architecture/layers.md) page. These are its rules.

| Rule | Source | Checked by | Status |
| --- | --- | --- | --- |
| Domain is strictly immutable and pure | DeliveriesSimulator | ESLint | Applied |
| Application.Core is strictly immutable and pure like Domain; its only classes are the abstract classes Infrastructure implements | DeliveriesSimulator | ESLint | Applied |
| Application does orchestration and coordination, and may hold mutable services. Its data is immutable, except where that would be a considerable performance problem | DeliveriesSimulator | ESLint, review | Applied |
| An exception needs a benchmark that shows the problem, and a comment saying so | DeliveriesSimulator | Review | Planned |
| The fake backend's state is immutable: each change makes a new state ([FND-21](../decisions/project-foundation.md#fnd-21--how-the-backend-is-mocked)). This adapts DeliveriesSimulator's rule that runs are immutable | Approved (FND-44) | A test | Applied |
| Not event sourcing: a record's state is held directly, and nothing derives it from a log. A value a record's own events already record is read from those events, not stored again, such as an order's status | DeliveriesSimulator | Review | Applied |
| A record that changes has an unchanging part and a version part: `Order` and `OrderVersion` | DeliveriesSimulator | Review | Applied |
| Parts of a record that change at different rates have versions of their own, so the part that changes most often keeps its versions small, and the record's full view is all its parts together: the driver's position on a tracked order changes apart from the order's status | DeliveriesSimulator | Review | Applied |
| Persisted records are their own types, and application records are never stored directly | DeliveriesSimulator | Review, tests | Applied |
| No mutation of data: no `push`, in-place `sort`, or field assignment | DeliveriesSimulator | ESLint | Applied |
| `eslint-plugin-functional` checks the immutability rules, using chosen rules rather than its strictest preset: strict for Domain and softer for Application | DeliveriesSimulator | ESLint | Applied |
| Function inputs are read-only types | DeliveriesSimulator | ESLint | Applied |
| No `let` in Domain, apart from proven exceptions | DeliveriesSimulator | ESLint | Applied |
| Tests deep-freeze the state they pass in | DeliveriesSimulator | Tests | Applied |
| Immutable.js for collections, which may be used in every layer, imported in whichever form suits the file | DeliveriesSimulator | Review | Applied |
| `OrderedMap` wherever order matters; a rule never iterates a plain `Map` | DeliveriesSimulator | Review, tests | Applied |
| Records inside collections are plain `readonly` objects | DeliveriesSimulator | Compiler | Applied |
| Simulated progress that is due, such as a restaurant accepting, a driver moving, or a chat reply, is a record worked out from the fake backend's state and the simulated clock, and the fakes turn it into a function call ([FND-22](../decisions/project-foundation.md#fnd-22--backend-contract-timing-and-the-mock-in-foundations)). This adapts DeliveriesSimulator's rule for work due in a run | Approved (FND-44) | Tests | Applied |
| Every Domain type is an immutable class with validating static constructors. In Application, only abstractions and orchestration services are classes | DeliveriesSimulator | ESLint, review | Applied |
| The fake backend's state saved on the device carries a schema version, and a test shows that old saved states still load ([FND-30](../decisions/project-foundation.md#fnd-30--fake-backend-state-is-kept-on-the-device)). This adapts DeliveriesSimulator's rule for saved runs | Approved (FND-44) | Tests | Applied |
| A bug in the fake backend's simulated progress stops it and shows where, and the last good state remains. This adapts DeliveriesSimulator's rule for a bug inside a run | Approved (FND-44) | Tests | Planned |

## Tests

| Rule | Source | Checked by | Status |
| --- | --- | --- | --- |
| Tests are `.spec.ts`, beside the code they test | Angular | Review | Applied |
| Arrange, act, assert, separated by blank lines | DeliveriesSimulator | Review | Applied |
| One behaviour per test | DeliveriesSimulator | Review | Applied |
| No `if` or loops in a test, apart from `it.each`; a helper outside the test body may use them | DeliveriesSimulator | ESLint | Applied |
| Vitest's ESLint rules, such as no focused tests and no test without an assertion | DeliveriesSimulator | ESLint | Applied |
| Coverage of at least 95% of lines, 90% of branches, and 90% of functions | DeliveriesSimulator | `npm run check` | Applied |
| Mutation testing with Stryker, on demand | DeliveriesSimulator | `npm run test:mutation` | Applied |
| End-to-end tests run in Chromium only, at phone (390 × 844), tablet (1366 × 1024, the mockups' size), and desktop (1440 × 900) sizes ([FND-32](../decisions/project-foundation.md#fnd-32--supported-browsers-and-devices-for-now), [FND-44](../decisions/project-foundation.md#fnd-44--builders-proposals-approved-at-the-i01-gate)) | User | Playwright | Applied |
| End-to-end tests of the key screens fix the browser's clock at 12:00 in Tirana, when every sample restaurant is open, so they pass at any time of day ([FND-51](../decisions/project-foundation.md#fnd-51--the-demo-sample-order-keeps-the-opening-hours-rule)) | Approved (FND-53) | Playwright's clock, in `e2e/screens.spec.ts` | Applied |
| Snapshot-equality tests prove that the fake backend's state stays immutable. This adapts DeliveriesSimulator's tests for runs | Approved (FND-44) | Tests | Planned |

## Lint settings

These adjust ESLint's strict rules. DeliveriesSimulator's user reviewed and accepted them on
2026-11-05; they are carried over here, adapted where noted.

- Numbers are allowed in template strings.
- A decorated class may be empty.
- -1, 0, 1, and 2 are not magic numbers.
- A helper in a test file, outside the test body, may use `if` and loops.
- A test may use `forEach` to arrange its data, but not to assert. Assertions over many cases use
  `it.each`, so a failure says which case failed.
- Tests may use `!` and `as`.
- The files that create branded IDs and numbers may use `as`: an ID's file, beside its class or
  on its own, each module's `numbers.ts`, including those of System's submodules, and System's
  `math.ts`.
- Application's services may change their own fields.
- `*.testing.ts` files follow the rules for tests, except that they may not use `as`.
- ESLint checks line length only where Prettier cannot wrap, mainly comments. It leaves out lines
  holding a string, a template, a regular expression, or a test title, and lint-disable comments.
- **Approved (FND-44):** once Capacitor is added in I05, the generated `android/` and
  `ios/` folders are ignored, as in [Layout](#layout).

## What `npm run check` runs

`npm run check` runs these npm scripts in this order. It stops at the first that fails, so any
failing step fails the check. Each script also runs on its own, as `npm run <script>`. From the
I02 gate onward, every stage gate needs it to pass
([FND-28](../decisions/project-foundation.md#fnd-28--stage-gates),
[FND-34](../decisions/project-foundation.md#fnd-34--how-the-design-initiative-closes)).

| Step | Script | What it runs |
| --- | --- | --- |
| 1. Public-safety scan | `check:public-safety` | `scripts/check-public-safety.mjs`: private text in every file git would publish; a `.env` file anywhere outside `node_modules`, ignored or not, with git ignoring `.env*`; and a tracked agent, skill or workflow file, namely `AGENTS.md`, `CLAUDE.md`, `GEMINI.md`, `.cursorrules`, any `SKILL.md`, or a file in `.claude/`, `.cursor/` or `.github/workflows/` ([FND-94](../decisions/project-foundation.md#fnd-94--the-software-must-be-developable-in-the-devbox-environment), [FND-100](../decisions/project-foundation.md#fnd-100--rules-the-extended-features-need), U231, [FND-103](../decisions/project-foundation.md#fnd-103--no-claudemd-in-the-public-repository)) |
| 2. Offline scan | `check:offline` | `scripts/check-offline.mjs`, failing on a remote URL in `src/`, `public/`, `e2e/`, `index.html` or the build and test configs; it allows loopback addresses, XML namespace names, licence texts and comments ([FND-94](../decisions/project-foundation.md#fnd-94--the-software-must-be-developable-in-the-devbox-environment)) |
| 3. Licence audit | `check:licences` | `scripts/check-licences.mjs`, failing on a GPL, LGPL, AGPL, EPL, EUPL, CDDL, CC-BY-SA or SSPL licence, or none, in any installed package, with reviewed exceptions in `scripts/licence-exceptions.json`; and on a shipped font, image or icon that `scripts/asset-licences.json` does not list with a licence that is not copyleft, the Poppins font's SIL Open Font License accepted ([FND-94](../decisions/project-foundation.md#fnd-94--the-software-must-be-developable-in-the-devbox-environment), [FND-100](../decisions/project-foundation.md#fnd-100--rules-the-extended-features-need), U231) |
| 4. Format check | `check:format` | Prettier: `prettier --check .` |
| 5. Style lint | `check:styles` | Stylelint on `src/**/*.css` |
| 6. Lint | `lint` | ESLint: `eslint .` |
| 7. Architecture checks | `check:architecture` | dependency-cruiser, then the framework-free core type check: `tsc -p tsconfig.core.json` |
| 8. Type check | `check:types` | The Angular compiler's type check: `ngc -p tsconfig.spec.json --noEmit` |
| 9. Unit tests with coverage | `test:coverage` | Vitest's core, UI and tools projects, failing below 95% of lines, 90% of branches or 90% of functions |
| 10. End-to-end tests | `test:e2e` | Playwright in Chromium at 390 × 844, 1366 × 1024 and 1440 × 900, against a production build. `e2e/offline.spec.ts` opens every route of `src/ui/shell/routes.ts` and fails on any request outside the local server ([FND-94](../decisions/project-foundation.md#fnd-94--the-software-must-be-developable-in-the-devbox-environment)) |

Mutation testing is not part of it: `npm run test:mutation` runs Stryker on demand, and
`npm run test:mutation:background` starts it detached, for a run longer than the devbox's 20
minutes a command; `npm run test:mutation:status` reports on it. Stryker runs in incremental mode,
keeping each mutant's result in `reports/stryker-incremental.json`, so a run stopped before it
finishes resumes where it stopped
([FND-100](../decisions/project-foundation.md#fnd-100--rules-the-extended-features-need), U231).
The repository's [README](../../../README.md#long-jobs) describes them.

Nor is the version report, since it needs the npm registry: `npm run report:versions` runs
`scripts/report-versions.mjs`. It lists each direct dependency, or with `--all` each installed
version, with its publish date and `engines.node` range. It fails when a range leaves out Node
22.21.0, a direct dependency is not pinned exactly, or a version was published less than 21 days
before the date it was pinned
([FND-94](../decisions/project-foundation.md#fnd-94--the-software-must-be-developable-in-the-devbox-environment),
[FND-101](../decisions/project-foundation.md#fnd-101--package-versions-for-the-devbox)). The
[README](../../../README.md#checking-the-pinned-versions) gives its options.

## Considered and not adopted

DeliveriesSimulator's user looked at these and did not choose them. This app keeps the same choices
([FND-2](../decisions/project-foundation.md#fnd-2--stack-and-architecture-style)).

- **Layout and size:** function and file length limits, a limit on parameters, a nesting limit, and
  a cognitive complexity limit.
- **Design names:** `decide` and `evolve` as standard function names, and state types named for
  each module.
- **Compiler:** `erasableSyntaxOnly`.
- **Vocabulary:** a glossary file as the source of domain words.
- **Code:** one result shape, whether for all functions or only state functions, a fixed position
  for the time parameter, avoiding `++` and `--`, avoiding pass-through getters, sorted imports, no
  `console` in source, and TODOs that name a work ID.
- **Structure:** no barrel files, and one spelling of English.
- **Angular:** tests that find elements by role first, and a signal holding the current snapshot.
- **Tests:** test data builders.
- **Workflow:** a pre-commit hook, a commit message format, VS Code workspace settings, an unused
  code check, markdownlint, and a spell check.
- **Docs tools:** moving the docs checks and the backlog tool into the repository.

### Not carried over

**Approved (FND-44).** These DeliveriesSimulator rules name things this
app does not have, so they are left out or adapted above:

- The named exception for its run digest, and its city-scale performance benchmark.
- The `as` exception for its `version-chain.ts` file.
- Running the simulation in a Web Worker, listed there as not adopted.
- The tooltip on every control, replaced by the accessible name and touch target rule in
  [Angular](#angular).
- The run rules (runs are immutable, work due in a run, saved runs, a bug inside a run), adapted to
  the fake backend in [Immutability](#immutability) and [Tests](#tests).
