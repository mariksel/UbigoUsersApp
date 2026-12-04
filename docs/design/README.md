# Ubigo Users App Design

This directory holds the versioned design and architecture record for the Ubigo Users App: the
customer app for ordering food from restaurants through the Ubigo delivery platform
([FND-5](decisions/project-foundation.md#fnd-5--who-the-app-is-for)). It records approved
decisions, the design built on them, and what is still open. It is a navigable
document graph: follow the links between system, requirements, architecture, modules, UI, data,
integrations, decisions and backlog.

## Start here

- [System overview](system/overview.md) — purpose, product boundary, actors, and how the app
  relates to the Ubigo backend.
- [Requirements](requirements.md) — what the customer can do, by journey step, each linked to
  its decision.
- [Architecture overview](architecture/overview.md) — stack, runtime composition, source map
  and constraints.
- [Layers](architecture/layers.md) — layer rules, ports and fakes, validation and errors.
- [Modules](modules/README.md) — module map and the dependency graph the architecture check
  reads.
- [UI](ui/README.md) — shell, navigation and responsive layout for phone, tablet and web.
- [Design system](ui/design-system.md) — brand colours, type, spacing and core components.
- [Key screen mockups](ui/mockups/README.md) — phone and tablet mockups, approved at the I01
  stage gate.
- [Data](data/persistence.md) — what is stored on the device and how it changes.
- [Integrations](integrations/README.md) — outside services, their ports, and their fakes.
- [Fake backend](integrations/fake-backend.md) — how the in-app fakes behave until the real
  backend and providers arrive.
- [Code style](governance/code-style.md) — how the code is written, and what checks each rule.
- [Document governance](governance/document-governance.md) — evidence vocabulary, ownership
  and Markdown rules.
- [Versioning](governance/versioning.md) — independent version labels.
- [Open decisions](governance/open-decisions.md) — everything still undecided; nothing here is
  promoted to a decision by assumption.
- [Development backlog](../backlogs/development-backlog.md) — lifecycle status, stable work IDs,
  priorities, dependencies and history.

Decision records:

- [Project foundation](decisions/project-foundation.md) — every user decision (`FND-n`),
  observed findings (`O-n`), proposals (`P-n`) and the question log (`U-n`).
- [Implementation roadmap](roadmap/implementation-roadmap.md) — the five initiatives `I01` to
  `I05` and their epics.

New module pages start from the [module template](modules/_module-template.md).

## Version snapshot

| Version type | Recorded baseline | Meaning |
|---|---|---|
| Design (`D`) | `D0.2.0` | `D0.1.0` was the first design baseline from the design and requirements initiative (`I01`): requirements, architecture, modules, UI shell, fake backend, design system and key screens, approved at the `I01` stage gate on 2026-12-03 (FND-36 to FND-44). `D0.2.0` adds what the foundations initiative (`I02`) built: code maps, the ports' methods, FND-45 to FND-52, the read-only key screens, and the builder's calls first settled in the I02 code, approved at the `I02` stage gate on 2026-12-04 (FND-53). A page changed after its baseline only to correct or clarify it carries a patch version, such as `D0.1.2` or `D0.2.1`. |
| Architecture (`A`) | `A0.2.0` | Clean architecture as in DeliveriesSimulator: framework-free core, five layers plus a composition root, every outside service behind a port with an in-app fake. Planned as `A0.1.0`; Implemented in `I02`, with the restaurant rating tally moved from System to Restaurants through a Ratings ──> Restaurants edge, approved at the `I02` stage gate (FND-53). |

These are independent labels. See [versioning](governance/versioning.md).

## Current state and evidence

- **Approved:** the decisions `FND-1` to `FND-53` in the
  [decision record](decisions/project-foundation.md#approved-decisions). At the `I01` stage gate
  on 2026-12-03 the user approved the key screen mockups (`FND-36`), settled where they differed
  from the requirements (`FND-37` to `FND-41`), approved the brand colours and the backlog shape
  (`FND-42`, `FND-43`), and approved every builder's call in these pages as written (`FND-44`);
  those are marked "Approved (FND-44)". `FND-45` to `FND-49` followed during `I02`: local
  checkpoint commits, the demo decline and advance controls, real Tirana street names on the
  synthetic map, and the failure code names the code uses. `FND-50` to `FND-52` added the
  read-only key screens to `I02`, kept the demo sample order to the opening hours, and let the
  customer browse at the device's location before choosing an address. At the `I02` stage gate
  on 2026-12-04 the user approved the foundations and every builder's call first settled in the
  `I02` code as built (`FND-53`); those are marked "Approved (FND-53)". `FND-54` to `FND-98`
  widen the finished app with more features, all production ready, reopen `I02` for the
  devbox migration and their fakes, and add `I03-E13` to `I03-E30`; the
  [requirements](requirements.md) hold them.
- **Approved (FND-99):** the modules and edges for those features, in the
  [module map](modules/README.md#dependency-graph), with Notifications' and Demo's edges to the
  new modules; their fakes are built in `I02-E08` and their screens Planned for `I03`.
- **Approved (FND-100):** the rules the extended features need, U145 to U203, in the
  [requirements](requirements.md) and the module pages.
- **Approved (FND-101):** until `I03` is complete the stack is the devbox set, Angular 21 on
  Node 22.21 with Playwright 1.56.1 driving the installed Chrome, as the
  [architecture overview](architecture/overview.md#stack) lists.
- **Approved (FND-102):** the second `I02` stage gate, passed on 2026-12-04
  ([FND-102](decisions/project-foundation.md#fnd-102--second-i02-stage-gate-passed)): the devbox
  migration, its run simulated under Node 22.21.0 in place of a run on the devbox itself, and the
  fakes for the extended features with their ports, stores, sample data and Demo controls. The
  builder's calls first settled in the `I02-E08` code, those recorded under U226 to U233 among
  them, are marked "Approved (FND-102)". `I02` is closed again; `I03` may start once the user
  says so.
- **Open:** the topics on the [open-decisions page](governance/open-decisions.md), each settled in
  the initiative it names, such as the backend contract in `I04` and the real providers in `I05`.
- **Implemented:** the foundations initiative (`I02`), closed at its stage gate on 2026-12-04
  (`FND-53`): the tooling and `npm run check`, the layers
  and composition root, the System module, the app shell with the design tokens, core components
  and text catalogue, and every port with its fake, the demo controls and the sample data, and the
  key screens, read-only, on live fake data (FND-50). Each page's status and code map say what
  exists. The customer's actions on the screens come in `I03`, which may now start.
