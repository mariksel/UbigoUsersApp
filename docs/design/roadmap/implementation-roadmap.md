# Approved Implementation Roadmap

Owns the order of the five initiatives, their purpose, their epics, how each one closes, and the
dependencies between them. Work lifecycle and item status belong in the backlog.

## Version and status

- **Design version:** `D0.3.5`.
- **Scope:** The five initiatives of
  [FND-18](../decisions/project-foundation.md#fnd-18--five-initiatives), decided by the user on
  2026-12-03. The epics of `I01` and `I02` are approved in
  [P-4](../decisions/project-foundation.md#p-4--epics-of-the-first-two-initiatives), as amended by
  [FND-33](../decisions/project-foundation.md#fnd-33--native-work-moves-to-the-release-initiative);
  `I02-E06` is added by
  [FND-50](../decisions/project-foundation.md#fnd-50--read-only-key-screens-in-the-foundations).
  The epics of `I03`, `I04` and `I05` are **Approved (FND-44)**. Source exists from `I02` on.
  `I02` reopens with `I02-E07` to `I02-E09`
  ([FND-96](../decisions/project-foundation.md#fnd-96--i02-reopens-for-the-devbox-migration-and-the-new-fakes)),
  and closes again at the second `I02` stage gate on 2026-12-04
  ([FND-102](../decisions/project-foundation.md#fnd-102--second-i02-stage-gate-passed));
  `I03` gains `I03-E13` to `I03-E30` for the features of FND-54 to FND-97
  ([FND-98](../decisions/project-foundation.md#fnd-98--backlog-shape-for-the-extended-features)).
- **Rule:** Do not infer any roadmap beyond this scope. See
  [open decisions](../governance/open-decisions.md).

Work lifecycle is tracked in the
[backlog](../../backlogs/development-backlog.md); this roadmap remains
authoritative for approved scope, stage dependencies, and status evidence.

## Urgency

There are no fixed dates. `I01` (design and requirements) and `I02` (foundations) must be
finished on 2026-12-03, so implementation can start as soon as possible. No other initiative has
a date ([FND-19](../decisions/project-foundation.md#fnd-19--dates-and-urgency)).

## Phase status snapshot

| Phase | Scope | Approved-plan status | Current evidence |
|---|---|---|---|
| `I01` | Design and requirements: decisions, requirements, design docs, visual design, backlog | Approved (FND-18), epics approved (P-4), done; due 2026-12-03 (FND-19) | Docs written and approved at the I01 stage gate on 2026-12-03 (FND-36 to FND-44); no source |
| `I02` | Foundations: tooling, architecture skeleton, app shell and design system in code, fake backend, read-only key screens; then the devbox migration and the fakes for the extended features | Approved (FND-18), epics approved (P-4, amended by FND-33; I02-E06 by FND-50; I02-E07 to E09 by FND-96 and FND-98); reopened on 2026-12-04 (FND-96) and closed again at the second I02 stage gate the same day (FND-102), done | Implemented up to I02-E06: the tooling, the layers, the shell and design system in code, the fake backend, and the read-only key screens; approved at the first I02 stage gate on 2026-12-04 (FND-53). Implemented in I02-E07 and I02-E08: the devbox stack of FND-101, with Playwright 1.56.1 driving the installed Chrome, and the fakes for the extended features with their sample data and Demo controls; `npm run check` passes under Node 22.21.0 in a devbox run simulated on Windows, accepted in place of a run on the devbox itself; approved at the second I02 stage gate on 2026-12-04 (FND-102) |
| `I03` | Features on the mock: every journey step and every extended feature built on the fakes | Approved (FND-18), epics approved (FND-44; E13 to E30 by FND-98), not started; may start once the user says so, the second I02 stage gate having passed (FND-96, FND-102) | No source |
| `I04` | Backend integration: HTTP adapters for Ubigo.BackendV0 in place of the fakes | Approved (FND-18), epics approved (FND-44), not started | No source |
| `I05` | Production readiness: native apps, real providers, release | Approved (FND-18), epics approved (FND-44), not started | No source |

Each stage ends at its stage gate
([FND-28](../decisions/project-foundation.md#fnd-28--stage-gates)) before the next one starts.

## Dependency graph

```text
I01 ──> I02 ──> I03 ──> I04 ──> I05
```

## Initiatives and epics

### I01 — Design and requirements

Gather the requirements, decide what is open one question at a time, and write the design, the
visual design and the backlog that the other initiatives follow
([FND-4](../decisions/project-foundation.md#fnd-4--first-step-and-way-of-working),
[FND-20](../decisions/project-foundation.md#fnd-20--docs-and-backlog-system),
[FND-23](../decisions/project-foundation.md#fnd-23--visual-design-in-the-design-initiative)).
[Backlog](../../backlogs/I01-design-and-requirements/I01-design-and-requirements-backlog.md).

**Epics, approved (P-4):**

- `I01-E01` Requirements and decisions: the decision record, the
  [requirements](../requirements.md), and the open-decisions page.
- `I01-E02` Design docs: docs entry point and governance pages, system overview, architecture
  and layers, module map and dependency graph, UI shell and responsive layout, fake backend
  design.
- `I01-E03` Visual design: design system (P-2 colours, approved as FND-42; Poppins, spacing, core
  components) and key screen mockups on phone and tablet (home, restaurant and menu, cart and
  checkout, tracking), approved by the user (FND-36).
- `I01-E04` Backlog: lighter backlog guide and templates (P-3, approved as FND-43); initiatives
  `I01` to `I05`; full epics and items for `I02` and `I03`; a single "plan this stage" item for
  `I04` and `I05`.
- `I01-E05` Stage gate.

### I02 — Foundations

The essential structures and the architecture for the rest of the implementation, including
every port the features need and its in-memory fake, so `I03` is only about features
([FND-18](../decisions/project-foundation.md#fnd-18--five-initiatives),
[FND-22](../decisions/project-foundation.md#fnd-22--backend-contract-timing-and-the-mock-in-foundations)).
No Capacitor or native work
([FND-33](../decisions/project-foundation.md#fnd-33--native-work-moves-to-the-release-initiative)).
[Backlog](../../backlogs/I02-foundations/I02-foundations-backlog.md).

**Epics, approved (P-4, amended by FND-33):**

- `I02-E01` Repository and tooling: git, Vite with the Analog plugin, TypeScript, Prettier,
  Stylelint, ESLint, dependency-cruiser, Vitest, Playwright (Chromium only, at phone, tablet and
  desktop sizes, FND-32), Stryker, public-safety check, `npm run check`; package versions as
  [FND-31](../decisions/project-foundation.md#fnd-31--package-versions).
- `I02-E02` Architecture skeleton: layers, composition root, shared system module (IDs, money in
  ALL, time, validation, typed results).
- `I02-E03` App shell and design system in code: tokens, Poppins, responsive shell, lazy routes,
  core components, text catalogue (FND-10).
- `I02-E04` Fake backend: a port and IndexedDB-backed fake for each capability, with sample
  Tirana data, simulated progress driven by a simulated clock, developer controls to advance an
  order, and reset demo data
  ([FND-30](../decisions/project-foundation.md#fnd-30--fake-backend-state-is-kept-on-the-device)).
- `I02-E05` Stage gate.

**Epic added by
[FND-50](../decisions/project-foundation.md#fnd-50--read-only-key-screens-in-the-foundations):**

- `I02-E06` Read-only key screens: every key mockup screen on its real route with the real
  components and live fake data (home, search, restaurant and menu, item options, address
  picker, cart, checkout, orders, tracking with the moving map, receipt, sign-in, profile,
  support chat, notifications list), and demo controls that put the fakes into states the
  screens can show. Actions are shown but come alive in `I03`, which adds the behaviour to these
  screens rather than replacing them. It is done before the `I02` stage gate.

The Capacitor shell that P-4 placed in `I02` moves to `I05`.

**Epics added when `I02` reopens,
[FND-96](../decisions/project-foundation.md#fnd-96--i02-reopens-for-the-devbox-migration-and-the-new-fakes)
and [FND-98](../decisions/project-foundation.md#fnd-98--backlog-shape-for-the-extended-features):**

- `I02-E07` Devbox migration: develop, build and test the project in the devbox environment
  ([FND-94](../decisions/project-foundation.md#fnd-94--the-software-must-be-developable-in-the-devbox-environment)),
  which is required until `I03` is complete. It runs on the devbox stack, Angular 21 on Node 22.21
  with Playwright 1.56.1
  ([FND-101](../decisions/project-foundation.md#fnd-101--package-versions-for-the-devbox)).
  As built, `npm run check` also fails on a remote URL in the app, on a request outside the local
  server on any route, on a copyleft package or shipped asset, on a `.env` file, and on a tracked
  agent, skill or workflow file; mutation testing runs in the background and resumes where it
  stopped; and the README gives the setup steps, as the
  [code style](../governance/code-style.md#what-npm-run-check-runs) page lists. The devbox run was
  simulated on Windows under Node 22.21.0, and the second stage gate accepted it in place of a
  run on the devbox itself
  ([FND-102](../decisions/project-foundation.md#fnd-102--second-i02-stage-gate-passed)).
- `I02-E08` Fakes for the extended features: the ports and fakes the features of FND-55 to
  FND-97 need, including Ubigo's warehouses and products, as the
  [fake backend](../integrations/fake-backend.md#extended-features-i02-e08) page describes
  them as built. Its
  module split is in the [module map](../modules/README.md#modules), **Approved (FND-99)**
  ([FND-99](../decisions/project-foundation.md#fnd-99--module-map-for-the-extended-features)).
- `I02-E09` Second stage gate: `I02` closes again before `I03` starts, so `I03` stays feature
  work ([FND-22](../decisions/project-foundation.md#fnd-22--backend-contract-timing-and-the-mock-in-foundations)).
  It passed on 2026-12-04
  ([FND-102](../decisions/project-foundation.md#fnd-102--second-i02-stage-gate-passed)).

### I03 — Features on the mock

Full implementation of every feature of the first release against the fakes, without the
backend: the screens and use cases on top of the `I02` ports
([FND-7](../decisions/project-foundation.md#fnd-7--first-release-scope),
[FND-22](../decisions/project-foundation.md#fnd-22--backend-contract-timing-and-the-mock-in-foundations)).
For the key screens, `I03` adds the behaviour to the read-only screens of `I02-E06` rather than
replacing them
([FND-50](../decisions/project-foundation.md#fnd-50--read-only-key-screens-in-the-foundations)).
Screens beyond the `I01` key mockups are designed inside each epic
([FND-23](../decisions/project-foundation.md#fnd-23--visual-design-in-the-design-initiative)).
[Backlog](../../backlogs/I03-features-on-the-mock/I03-features-on-the-mock-backlog.md).

**Epics, Approved (FND-44)**, one per section of the
[requirements](../requirements.md):

- `I03-E01` Sign-in and account.
- `I03-E02` Delivery address.
- `I03-E03` Discover restaurants.
- `I03-E04` Restaurant and menu.
- `I03-E05` Cart.
- `I03-E06` Checkout.
- `I03-E07` Order tracking.
- `I03-E08` After delivery.
- `I03-E09` Profile.
- `I03-E10` Support chat.
- `I03-E11` Notifications.
- `I03-E12` Stage gate.

The eleven feature epics are updated to the new rules, and `I03-E12` stays the stage gate.
**Epics added by
[FND-98](../decisions/project-foundation.md#fnd-98--backlog-shape-for-the-extended-features)**,
each building a section of the [requirements](../requirements.md):

- `I03-E13` Combined deliveries and add-ons, with the limit of five orders in progress.
- `I03-E14` Scheduled orders.
- `I03-E15` Pickup.
- `I03-E16` Group orders.
- `I03-E17` Favourites.
- `I03-E18` Card payments.
- `I03-E19` Promotions and the Offers page.
- `I03-E20` Credits and wallet.
- `I03-E21` Membership.
- `I03-E22` Gift cards.
- `I03-E23` Tips and service fee.
- `I03-E24` Shops marketplace.
- `I03-E25` Filters, sorting and dietary tags.
- `I03-E26` Public reviews.
- `I03-E27` Problem reports and refunds.
- `I03-E28` Driver chat and delivery instructions.
- `I03-E29` Sold-out handling.
- `I03-E30` Ubigo products.

Order of work inside `I03`, **Approved (FND-44)**:

```text
E02 Delivery address ──> E03 Discover ──> E04 Restaurant and menu ──> E05 Cart
E01 Sign-in and account ─────────────────────────────────────┐
E05 Cart ──> E06 Checkout <──────────────────────────────────┘
E06 Checkout ──> E07 Order tracking ──> E08 After delivery
E01, E02 ──> E09 Profile
E01, E07 ──> E10 Support chat
E07, E10 ──> E11 Notifications
E01 to E11 ──> E12 Stage gate
```

The order of work for `I03-E13` to `I03-E30`, and how it joins the order above, is not decided;
the stage gate `I03-E12` follows every epic of `I03`.
### I04 — Backend integration

Integrate with Ubigo.BackendV0: design the integration when the initiative starts, then write
the HTTP adapters that replace the fakes
([FND-21](../decisions/project-foundation.md#fnd-21--how-the-backend-is-mocked),
[FND-22](../decisions/project-foundation.md#fnd-22--backend-contract-timing-and-the-mock-in-foundations)).
The backend has no customer API in V0
([O-2](../decisions/project-foundation.md#o-2--the-backend-excludes-a-customer-facing-app-in-v0)),
so this depends on the backend's own plans.
[Backlog](../../backlogs/I04-backend-integration/I04-backend-integration-backlog.md).

**Epics, Approved (FND-44):**

- `I04-E01` Stage planning: plan the initiative's epics and items with the user.
- `I04-E02` Stage gate.

### I05 — Production readiness

Make sure everything is ready for production
([FND-18](../decisions/project-foundation.md#fnd-18--five-initiatives)). It adds Capacitor, the
Android and iOS projects for `io.ubigo.app`, and all native work
([FND-33](../decisions/project-foundation.md#fnd-33--native-work-moves-to-the-release-initiative),
[FND-24](../decisions/project-foundation.md#fnd-24--app-identity)); settles the other browsers
and the minimum Android and iOS versions
([FND-32](../decisions/project-foundation.md#fnd-32--supported-browsers-and-devices-for-now)).
It also chooses and integrates the real providers for maps, SMS, push, location and live chat
delivery ([FND-25](../decisions/project-foundation.md#fnd-25--maps),
[FND-27](../decisions/project-foundation.md#fnd-27--outside-services-are-fakes-for-now),
[FND-35](../decisions/project-foundation.md#fnd-35--real-providers-are-chosen-in-i05)).
[Backlog](../../backlogs/I05-production-readiness/I05-production-readiness-backlog.md).

**Epics, Approved (FND-44):**

- `I05-E01` Stage planning: plan the initiative's epics and items with the user.
- `I05-E02` Stage gate.

## Stage gates

Each initiative ends with a stage-gate epic, as in DeliveriesSimulator. The gate passes when
([FND-28](../decisions/project-foundation.md#fnd-28--stage-gates)):

1. the user approves the stage;
2. the docs match the code; and
3. the full `npm run check` passes.

`I01` has no code and no `npm run check`, which `I02-E01` creates. The `I01` gate passes when
the user approves the docs, the mockups and the backlog, and the manual doc validation passes
(links, tables, line lengths, no private paths); criteria 2 and 3 first apply at the `I02` gate
([FND-34](../decisions/project-foundation.md#fnd-34--how-the-design-initiative-closes)).

## Future versions

Nothing is established beyond these five initiatives.
