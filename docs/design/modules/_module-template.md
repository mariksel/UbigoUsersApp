# {Module name}

Owns {what this module owns, in one sentence}.

## Version and status

- **Design version:** `{version}`.
- **Status:** {What exists, what is approved but not built, and what is planned, using the evidence
  vocabulary: Observed, Approved, Implemented, Planned, Undecided, Superseded. Link the backlog
  items that track it.}

## Current and approved responsibilities

{What this module owns, and what it leaves to other modules. Link the
[requirements](../requirements.md) section it serves.}

## Key business rules

{Each rule, with its source: a linked decision, such as (FND-14), or **Proposed** as the
builder's call, not user-approved. A proposed rule is also listed in
[open decisions](../governance/open-decisions.md). Do not record an undecided detail as a rule;
add it to open decisions.}

## Dependencies

{Other modules this one uses and is used by, from the [dependency
graph](README.md#dependency-graph), each linked.}

## Ports

{Each port this module defines in `src/application-core/{module}/`, as an abstract class, with the
fake that implements it now and when its real adapter is decided. Write "None" if the module calls
no outside service.}

| Port | What it stands for | Fake now | Real adapter |
|---|---|---|---|
| `{PortName}` | {The outside service} | `{FakeName}`: {what the fake does} | {I04 or I05, with the decision} |

## Code map

| Path | Purpose | Status |
|---|---|---|
| `{path}` | {What lives here} | {Planned or Implemented} |
