# Backlog System

Owns how the Markdown backlog is organized, read, and maintained. AI agents must
consult it before changing backlog structure or records. The project's agent
instructions ([CLAUDE.md](../../../CLAUDE.md)) link here.

## Status

The backlog is lighter than DeliveriesSimulator's
([FND-20](../../design/decisions/project-foundation.md#fnd-20--docs-and-backlog-system)):
there are no priority folders and no archive folders or archive index files.
The initiative and epic files list their children, and status is a field, so
records never move. The exact shape was proposed in
[P-3](../../design/decisions/project-foundation.md#p-3--lighter-backlog-shape) and approved
as built in
[FND-43](../../design/decisions/project-foundation.md#fnd-43--backlog-shape). Details P-3 did
not settle were the builder's call; they are marked **Approved (FND-43)** below.

## Authority and evidence

The backlog is canonical for work lifecycle status. Design, decision, and
approved plan documents remain authoritative for product rules, architecture,
and acceptance details. A backlog item must link to those sources and must not
turn an undecided detail into an approved requirement.

Keep work lifecycle separate from evidence and decision status. Evidence labels
are `Observed`, `Approved`, `Implemented`, `Planned`, `Undecided`, and
`Superseded`, as defined in
[document governance](../../design/governance/document-governance.md#evidence-and-status-vocabulary).
Preserve contradictory source claims; represent unresolved status conflicts as
`Blocked` with `Undecided` evidence until the user resolves them.

## Navigation structure

The hierarchy is Initiative → Epic → Item, and an item may have internal phases.

```text
docs/backlogs/
  development-backlog.md
  I01-design-and-requirements/
    I01-design-and-requirements-backlog.md
    I01-E01-requirements-and-decisions/
      I01-E01-requirements-and-decisions-backlog.md
      I01-E01-001-<slug>.md
```

- `development-backlog.md` lists the initiatives, one line each.
- Each initiative has a folder directly under `docs/backlogs/`, named
  `<initiative-id>-<title-slug>/`. It holds the initiative's backlog file,
  `<initiative-id>-<title-slug>-backlog.md`, and one folder per epic.
- Each epic folder, `<epic-id>-<title-slug>/`, holds the epic's backlog file,
  `<epic-id>-<title-slug>-backlog.md`, and its item files directly inside it.
- Each item is one file, `<item-id>-<title-slug>.md`, in its epic folder.

Name folders and files with the stable ID followed by a succinct title slug, in
lowercase kebab-case. Derive each slug from the canonical title; keep the words
needed to identify its central subject and intent, and do not truncate
mechanically if that makes the title unclear. IDs remain the authoritative
identifiers and do not change when titles, priorities, or statuses change.
Update paths and links when a title slug changes.

Initiatives, epics, and items never move. A `Done` or `Cancelled` item stays in
its epic folder, and its status field says so.

## Identifiers

Use stable, priority-independent identifiers:

- Initiative: `I01`
- Epic: `I01-E01`
- Item: `I01-E01-001`
- Internal item phase: `I01-E01-001-P01`

Allocate epic numbers within the initiative and item numbers within the epic.
Do not encode priority or lifecycle status into IDs. Titles follow the ID after
an em dash: `I01-E01-001 — Title`.

## List entry formats

Each list entry stays on one line, even beyond 100 characters, as
[document governance](../../design/governance/document-governance.md#markdown-line-length)
allows.

`development-backlog.md`, one entry per initiative:

```text
- [I01 — Design and requirements](I01-design-and-requirements/I01-design-and-requirements-backlog.md) — In Progress — Last updated: 2026-12-03
```

An epic backlog's `## Items` list, one entry per item:

```text
- [I01-E01-001 — Title](I01-E01-001-slug.md) — Status — Priority: High — Last updated: 2026-12-03
```

An initiative backlog's `## Epics` list, one entry per epic. **Approved (FND-43):** the same form
as an item entry, with the epic's derived status, priority, and date.

```text
- [I01-E01 — Title](I01-E01-slug/I01-E01-slug-backlog.md) — Status — Priority: High — Last updated: 2026-12-03
```

## Initiative and epic files

An initiative backlog file has:

1. The H1 `# <initiative-id> — <Title>`.
2. A field table with the columns `ID`, `Status`, `Created`, `Last updated`, and
   `Completed`, holding one row of derived values (see
   [Roll-up](#roll-up-to-epics-and-initiatives)). **Approved (FND-43):**
   one row with these columns, rather than a `Field` and `Value` table.
3. A one-paragraph scope that links the decisions governing it.
4. `## Epics`, the list of its epics.

An epic backlog file has:

1. The H1 `# <epic-id> — <Title>`.
2. A one-paragraph scope that links the decisions governing it. **Approved (FND-43):** the
   paragraph ends with a link to the parent initiative's backlog file.
3. `## Items`, the list of its items.

The [initiative](templates/initiative-backlog.md) and [epic](templates/epic-backlog.md)
templates show the layout.

## Item record

Each item is one Markdown file. Its H1 is `<ID> — <Title>`, followed by a field
table and sections in this order. The [item template](templates/item.md) shows
the layout.

| Field | Use |
| --- | --- |
| `ID` | Stable item ID. |
| `Parent` | Link to the epic backlog file. |
| `Status` | One lifecycle status. |
| `Priority` | `Critical`, `High`, `Normal`, or `Low`. |
| `Evidence` | One or more evidence labels. |
| `Created` | Date the item was created. |
| `Last updated` | Date anything in the item last changed. |
| `Completed` | Completion date, or `Not completed`. |

Sections:

1. `Scope`
2. `Acceptance criteria`
3. `Dependencies`
4. `Sources and evidence`
5. `Internal phases`, only when the source defines phases
6. `Status history`

Write records and lists within the
[Markdown line length](../../design/governance/document-governance.md#markdown-line-length)
limit.

Do not add `Owner` or `Review date` fields. Use ISO 8601 calendar dates
(`YYYY-MM-DD`). Update `Last updated` whenever anything in the item changes.

## History

`Status history` is append-only. Record each entry with the date of the change
and enough linked evidence to explain it, in the form
`- 2026-12-03 — Created as Proposed.`; do not rewrite or delete earlier entries.

**Approved (FND-43):** there is no separate priority history. A priority change is appended to
the status history, for example
`- 2026-12-04 — Priority changed from Normal to High. <Reason.>`

## Lifecycle

Lifecycle status describes the current work state and must be one of:

| Status | Use |
| --- | --- |
| `Proposed` | Captured, but not yet ready to start. |
| `Ready` | Scope and prerequisites are sufficiently clear to begin. An item becomes `Ready` once its dependencies are `Done`; its open questions are settled when it is planned. |
| `In Progress` | Work has started and is not complete. |
| `Blocked` | Work cannot proceed or its status or scope has an unresolved conflict. |
| `Done` | The approved acceptance criteria are complete. |
| `Cancelled` | The user explicitly approved cancelling the work. |

`Done` and `Cancelled` are terminal. The usual transitions are:

| From | To | When |
| --- | --- | --- |
| `Proposed` | `Ready` | Scope is clear and every dependency is `Done`. |
| `Ready` | `In Progress` | Work starts. |
| `In Progress` | `Done` | Every acceptance criterion holds. |
| `Proposed`, `Ready`, or `In Progress` | `Blocked` | Work cannot proceed, or a conflict needs the user. |
| `Blocked` | The status it had before | The blocker is resolved; record how. |
| Any non-terminal status | `Cancelled` | The user explicitly approves it. |

Every transition appends a `Status history` entry and sets `Completed` when the
status becomes `Done` or `Cancelled`.

Evidence labels describe the evidence attached to an item and are separate from
lifecycle status. Preserve conflicting source evidence and mark it `Undecided`;
do not select a side without user direction. Cancellation is never inferred
from inactivity or supersession and requires explicit user approval.

## Phase status and item roll-up

For an item with source-defined phases, track each phase in its
`Internal phases` table using the lifecycle statuses, and derive the item status
in this order:

1. `Done` when all phases are `Done`.
2. Otherwise, `Blocked` when any phase is `Blocked`.
3. Otherwise, `In Progress` when any phase is `In Progress` or `Done` while other phases remain.
4. Otherwise, `Ready` when any phase is `Ready`.
5. Otherwise, `Proposed`.

The second rule preserves blockers even when other phases have completed. If an
item has no source-defined phases, set its lifecycle status directly from the
source record and evidence. Do not invent phases to make an item fit the roll-up
rule. **Approved (FND-43):** phases are listed in ID order.

## Roll-up to epics and initiatives

Epic and initiative values are derived from their children and shown only in
the lists and the initiative field table; do not add lifecycle fields to an epic
file.

- **Status.** While any child is non-terminal, use the first that applies:
  `Blocked`, `In Progress`, `Ready`, then `Proposed`. When every child is
  terminal, use `Done` if any child is `Done`, otherwise `Cancelled`.
- **Priority** of an epic: the highest priority among its items (`Critical`,
  `High`, `Normal`, `Low`).
- **Created** of an initiative: the earliest `Created` date among its items.
- **Last updated:** the latest `Last updated` date among the children.
- **Completed** of an initiative: the latest item completion date when every
  epic is terminal; otherwise `Not completed`.

**Approved (FND-43):** an epic or initiative with no items yet shows
`Proposed`, the date it was created, and `Not completed`.

## Sort order

Sort every list by `Last updated` descending, then priority (`Critical`,
`High`, `Normal`, `Low`), then stable ID ascending. The initiative list in
`development-backlog.md` shows no priority, so it sorts by `Last updated`
descending, then ID. Reposition an entry when its date changes.

## Creating records

Copy the matching template from the templates folder and replace every
`{placeholder}`. A link that still contains a placeholder is not a broken link
until the placeholder is filled in, but no placeholder may remain in a record.

| Template | Creates |
| --- | --- |
| [item.md](templates/item.md) | One item, in its epic folder |
| [initiative-backlog.md](templates/initiative-backlog.md) | The initiative backlog file |
| [epic-backlog.md](templates/epic-backlog.md) | The epic backlog file |

A new initiative starts with its folder, its backlog file, and an entry in
`development-backlog.md`. A new epic starts with its folder, its backlog file,
and an entry in its initiative's `## Epics` list.

## Keeping lists in step

A change to an item's title, status, date, priority, or phases must update, in
the same change:

1. The item file: the field, `Last updated`, and the `Status history`.
2. The item's entry in its epic's `## Items` list, repositioned by the sort
   order.
3. The epic's entry in its initiative's `## Epics` list, with its derived
   status, priority, and date, repositioned by the sort order.
4. The initiative's field table.
5. The initiative's entry in `development-backlog.md`, repositioned by the sort
   order.

A change to an epic's or initiative's title updates its own file and the entry
that lists it, and every link to a renamed path.

## Manual validation

Run these checks after every edit under `docs/`, for every file changed. A broken
link is a failed edit; do not report the task complete until the checks pass.

- Every relative link resolves to an existing file.
- No line holds a link fragment that lost its start, such as a line beginning with
  a file name and a closing parenthesis.
- Every row of a table has the same number of columns, and no plain text line
  sits between table rows.
- Every code fence is closed.
- In the diff, every changed line keeps its original prefix: bullet, number,
  indent, leading table pipe, or link start.
- After a rename, a search of the repository finds no link to the old path.
- Every list shows the same status, priority, and date as the records beneath
  it, and the derived values follow the roll-up rules.
- List entries are in the required sort order after a date change.
- Dates are ISO 8601 and the history entry exists.
- No `{placeholder}` remains in a record.

Problems in files you did not edit are existing damage: do not hide them and do
not guess a repair; report them to the user.

## Backlog

- [Development backlog](../development-backlog.md)
