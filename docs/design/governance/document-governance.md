# Document Governance

Owns how the design documents, the decision records, and the other repository documents are
written and maintained. Version labels are described separately in [versioning](versioning.md).

## Version and status

- **Design version:** `D0.1.5`.
- **Status:** Approved. These are DeliveriesSimulator's governance rules, adopted for this app in
  [FND-20](../decisions/project-foundation.md#fnd-20--docs-and-backlog-system). Changes made for
  this app were the builder's call and were approved at the I01 stage gate
  ([FND-44](../decisions/project-foundation.md#fnd-44--builders-proposals-approved-at-the-i01-gate)).

## Evidence and status vocabulary

Every document distinguishes source-backed observations from approved
decisions and proposed future work. Use these status terms consistently:

- **Observed:** confirmed in checked-in source, or in a named outside source,
  at the time of review.
- **Approved:** explicitly recorded in a user-approved decision or plan.
- **Implemented:** behaviour or code exists in the workspace; does not itself
  imply deployment or release.
- **Planned:** present in an approved implementation plan but not
  necessarily implemented.
- **Undecided:** absent approval or evidence; do not treat as a requirement.
- **Superseded:** an earlier document or record says something inconsistent
  with current source or a later decision; link the old source and call out
  the discrepancy.

Code exists from the foundations initiative (I02) on. Each page's status and code map say what
is Implemented; a statement about code that does not exist yet stays Planned.

## Decision records

The [project foundation decisions](../decisions/project-foundation.md) hold the
records that the design pages cite:

- `FND-n` — a decision the user approved, with its date and the question it answers.
- `O-n` — an observed finding, with where and when it was observed.
- `P-n` — a proposal awaiting the user's approval.
- `Un` — a question put to the user, in the Undecided table, with its answer once given.

Ask the user one question at a time; do not assume an answer
([FND-4](../decisions/project-foundation.md#fnd-4--first-step-and-way-of-working)).
Record each decision as it is made. A record keeps its ID for good. An
amendment is added to the record with its date, and a decision that replaces an
earlier one marks the earlier record Superseded and links the new one.

When a document needs a detail the user has not decided, mark it **Proposed** as the
builder's call, not user-approved, as
[FND-10](../decisions/project-foundation.md#fnd-10--languages) does, and list it
in [open decisions](open-decisions.md) until the user approves or overrules it.
The builder's calls made in I01 were approved at its stage gate
([FND-44](../decisions/project-foundation.md#fnd-44--builders-proposals-approved-at-the-i01-gate))
and are marked **Approved (FND-44)**. Those first settled in the I02 code were approved at the
I02 stage gate
([FND-53](../decisions/project-foundation.md#fnd-53--i02-stage-gate-passed)), are marked
**Approved (FND-53)**, and are listed in
[open decisions](open-decisions.md#builders-calls-approved-at-the-i02-stage-gate-fnd-53).
Those first settled in the I02-E08 code, and the builder's calls recorded under U226 to U233,
were approved at the second I02 stage gate
([FND-102](../decisions/project-foundation.md#fnd-102--second-i02-stage-gate-passed)) and are
marked **Approved (FND-102)**.

## Document ownership and graph maintenance

`docs/design/README.md` is the entry point. Each design page opens with an
"Owns …" sentence that names what it is authoritative for, then a "Version and
status" block. Module documents link to dependent capabilities, shared
cross-cutting documents, approved decisions, and relevant source. When a concept
has a dependency, add a link at the point it matters and a reciprocal link when
it improves navigation. Keep links relative and test them when adding or moving
pages.

When code changes materially, update the related page and the relevant
version label and status. Pages in this graph
summarize a plan and link to the authoritative plan or decision record
instead of repeating it in full. A decision counts as approved only when its
source says so.

Project-specific architecture, design constraints, and business rules belong
in the appropriate design, module, integration, decision, or plan document, not
in agent instruction files such as `CLAUDE.md`, `AGENTS.md`, or
`copilot-instructions.md`. Agent instructions should provide general working
guidance and link to the design-document entry point and relevant authoritative
project documents. When adding project-specific guidance, update the owning
document and ensure agents can discover it through those links rather than
duplicating its content in instructions.

## Conflicts and gaps

If documents conflict with each other or with code, or a rule is ambiguous, stop
and ask the user. Do not choose a side by inference. After clarification, update
code and documents together. Mark an unresolved conflict in the backlog as
`Blocked` with `Undecided` evidence, and record it in
[open decisions](open-decisions.md).

When reviewing or changing code, check that the documents capture its business
logic and architectural decisions accurately and unambiguously. Ask the user when
closing a gap needs an unstated business or architectural decision.

## Writing

- Documents are in English, in plain words, with ISO 8601 dates (`YYYY-MM-DD`).
- IDs and titles are separated by an em dash (`—`), as in `FND-9 — Sign-up and
  sign-in method` and `I01-E01 — Requirements and decisions`.

## Public safety

The repository is public under the MIT licence
([FND-94](../decisions/project-foundation.md#fnd-94--the-software-must-be-developable-in-the-devbox-environment),
[FND-95](../decisions/project-foundation.md#fnd-95--mit-licence)); its remote is still
[open](open-decisions.md), and commits stay local
([FND-45](../decisions/project-foundation.md#fnd-45--local-checkpoint-commits)).
**Approved (FND-44):** repository files hold no email addresses, no drive-letter or
home-folder paths, and no file URLs. Sibling repositories are named, not linked by a local path:
DeliveriesSimulator for the reference project and Ubigo.BackendV0 for the backend.
The public-safety check planned in I02-E01
([P-4](../decisions/project-foundation.md#p-4--epics-of-the-first-two-initiatives))
scans for them. It also fails on a `.env` file and on a tracked agent, skill or workflow file,
`CLAUDE.md` included
([FND-100](../decisions/project-foundation.md#fnd-100--rules-the-extended-features-need), U231;
[FND-103](../decisions/project-foundation.md#fnd-103--no-claudemd-in-the-public-repository);
[code style](code-style.md#what-npm-run-check-runs)).

## Markdown line length

Markdown text should fit one screen width. Long lines are hard to read in an
editor and make git diffs hard to review, because a one-word change marks the
whole paragraph as changed. This applies to all Markdown in the repository,
including design documents, backlog records, and backlog lists.

- Keep lines under 100 characters. Wrap prose by hand, preferably after a
  sentence or clause, so a later edit changes as few lines as possible.
- Indent the continuation lines of a list item to the item's text.
- Never break inside a link: keep its bracketed text and its target on one
  line, and start a new line before the link when it would not fit.
- These may exceed 100 characters when they cannot be wrapped: table rows
  (one row per line), headings, a single long link or path, and lines inside
  code fences.
- Backlog list entries stay on one line each, like table rows, even when
  they exceed 100 characters. This covers the list entries in
  `development-backlog.md` and the `*-backlog.md` files under `docs/backlogs`;
  the prose in those files is wrapped.

## Editing Markdown safely

These rules apply to every edit under `docs/`, and matter most for AI agents, whose
partial replacements can silently damage a document.

- Read the target file fully, or the whole region you edit, before editing. Never
  edit from memory or from truncated search results.
- Read the owning design documents linked from the record you change.
- Make the smallest edit that works. Never rewrite or regenerate a whole document.
- Match and replace complete lines, from the first character (bullet, number,
  indent, or leading `|`) to the last. Keep the same prefix, indentation, and
  trailing pipe or punctuation. A replacement that starts or ends mid-link,
  mid-bullet, or mid-table-row can delete the link prefix or leading cell, leaving
  a line that begins with a file name and a closing parenthesis.
- Preserve full link syntax (the link text in square brackets directly followed by
  the target in parentheses), list markers and indentation, table pipes and column
  counts, heading levels, code fences, and the em dash (`—`) separators the files
  already use.
- Keep the line endings, trailing newline, and encoding of the existing file.
- Keep one table row per line; escape literal pipes in cells as `\|`.
- Change backlog records only through the
  [backlog lifecycle](../../backlogs/system/backlog-system-guide.md#lifecycle).
  The backlog is lighter than DeliveriesSimulator's: status is a field, and records
  never move between folders.

After every edit, run the
[manual validation](../../backlogs/system/backlog-system-guide.md#manual-validation).
