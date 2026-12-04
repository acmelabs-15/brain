---
id: DEC-162
status: accepted # proposed | accepted | superseded by DEC-NNN
kind: decision # architecture exactly when all three adr-test answers are true
adr-test:
  hard-to-reverse: false
  surprising: true
  real-trade-off: true
from: IDEA-022#67 # a row (IDEA-NNN#NN, SPEC-NNN#NN), an idea or spec (IDEA-NNN, SPEC-NNN), or user
evidence: [RES-285, RES-279] # the RES files this decision rests on
decided: 2026-12-01 by Peter
---
# DEC-162: The cut of the statusline by an open task list is a known limit

## Context
The mod chooses its layout from `maxRows`, the row limit that Claude Code gives (DEC-140). In fullscreen rendering, a task list that is open while the session is idle takes rows from the statusline in a low terminal. Claude Code cuts the rows of the mod from the bottom, `maxRows` does not change, and the hook does not run, so the mod gets no signal (RES-285). At a terminal height of 24 with 3 tasks, the screen shows the first pill row and its empty row, and the second pill row is cut.

## Decision
Peter decided on 2026-12-01: the mod has no rule for this case. It draws by DEC-140. The spec and the docs name the case as a known limit, with Ctrl+T, which hides the task list, as the way out.

## Reasons
- The case needs four things at one time: task tools that are on, an open list in an idle session, a low terminal, and for the first cut a width that needs two pill rows.
- The cut ends when the list closes: with Ctrl+T, or about 1 second after the last task is done (RES-285).
- A rule can only guess. The mod can watch the task tool calls, but the count of rows that Claude Code then leaves is not documented.

## Considered Options
- The mod watches the task tool calls and draws the one-row layout while it thinks that a list is open in an idle session. Rejected: a guess from numbers that are not documented, more code and more tests, and it helps only while Claude Code leaves 2 or 3 rows.

## Consequences
- The measured cut in fullscreen rendering (RES-285, part 1): the two-row layout loses rows below a terminal height of 28 with 3 tasks, and below 34 with 6 tasks and more. No statusline row shows at a height of 21 and less with 3 tasks, and at 27 and less with 6 tasks and more.
- So a long open task list in a low terminal can hide the full statusline, the one-row layout too, until the list closes.
- This corrects one consequence of DEC-140: "Claude Code permits fewer rows while a task list or a notice needs them. The same rule applies then." The mod cannot apply the rule, because `maxRows` does not change. A notice took no row from the statusline in any test (RES-285).
- The task tools are on by default only for some older models, by the docs; the tests turned them on with a variable. That Peter's sessions have a task list at all is not verified (RES-285, part 4).
- The numbers are of Claude Code 2.1.334 and are not documented. A later version can change them, and can give a mod the signal; a new record then changes this decision.
