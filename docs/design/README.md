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
| Design (`D`) | `D0.1.0` | First design baseline from the design and requirements initiative (`I01`): requirements, architecture, modules, UI shell, fake backend, design system and key screens. Approved at the `I01` stage gate on 2026-12-03 (FND-36 to FND-44). |
| Architecture (`A`) | `A0.1.0` | Planned clean architecture as in DeliveriesSimulator: framework-free core, five layers plus a composition root, every outside service behind a port with an in-app fake. Nothing is built yet. |

These are independent labels. See [versioning](governance/versioning.md).

## Current state and evidence

- **Approved:** the decisions `FND-1` to `FND-44` in the
  [decision record](decisions/project-foundation.md#approved-decisions). At the `I01` stage gate
  on 2026-12-03 the user approved the key screen mockups (`FND-36`), settled where they differed
  from the requirements (`FND-37` to `FND-41`), approved the brand colours and the backlog shape
  (`FND-42`, `FND-43`), and approved every builder's call in these pages as written (`FND-44`);
  those are marked "Approved (FND-44)".
- **Open:** the topics on the [open-decisions page](governance/open-decisions.md), each settled in
  the initiative it names.
- **Implemented:** nothing yet. The repository holds documentation only; code starts in the
  foundations initiative (`I02`).
