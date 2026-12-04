# I03-E29-003 — No answer within 5 minutes

| Field | Value |
| --- | --- |
| ID | `I03-E29-003` |
| Parent | [I03-E29 — Sold-out handling](I03-E29-sold-out-handling-backlog.md) |
| Status | Proposed |
| Priority | High |
| Evidence | Approved; Planned |
| Created | 2026-12-04 |
| Last updated | 2026-12-04 |
| Completed | Not completed |

## Scope

If the customer does not answer the prompt within 5 minutes, the item is removed and the total
reduced (FND-77), on the simulated clock.

## Acceptance criteria

- After 5 minutes on the simulated clock without an answer, the item is removed and the total
  reduced.
- The customer is told that the item was removed, and the prompt can no longer be answered.
- The screens work at the phone and tablet sizes, meet WCAG 2.2 AA, give every control an
  accessible name (REQ-PLAT-13), and take their words from the text catalogue.

## Dependencies

- [I03-E29-002 — Answer a sold-out prompt](I03-E29-002-answer-a-sold-out-prompt.md)
- [I02-E04-002 — Simulated clock and speed](../../I02-foundations/I02-E04-fake-backend/I02-E04-002-simulated-clock-and-speed.md)
- [I02-E08-020 — Sold-out prompt](../../I02-foundations/I02-E08-fakes-for-the-extended-features/I02-E08-020-sold-out-prompt.md)

## Sources and evidence

- [Project foundation: FND-77](../../../design/decisions/project-foundation.md#fnd-77--sold-out-items-after-ordering)
- [Project foundation: FND-54](../../../design/decisions/project-foundation.md#fnd-54--the-finished-app-has-more-features-all-production-ready)
- [Requirements: Platforms and layout](../../../design/requirements.md#platforms-and-layout)
- [Requirements: Sold-out items](../../../design/requirements.md#sold-out-items)

## Status history

- 2026-12-04 — Created as Proposed.
