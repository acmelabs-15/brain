---
id: DEC-140
status: accepted # proposed | accepted | superseded by DEC-NNN
kind: decision # architecture exactly when all three adr-test answers are true
adr-test:
  hard-to-reverse: false
  surprising: true
  real-trade-off: true
from: IDEA-022#36 # a row (IDEA-NNN#NN, SPEC-NNN#NN), an idea or spec (IDEA-NNN, SPEC-NNN), or user
evidence: [RES-279] # the RES files this decision rests on
decided: 2026-12-01 by Peter
---
# DEC-140: The statusline has an empty row between its pill rows, and one pill row in a low terminal

## Context
DEC-133 gives the statusline two pill rows at most, with one empty row after the last pill row. Two points were open: whether an empty row is between the two pill rows, and what shows when Claude Code permits fewer rows than the layout needs. Claude Code cuts the rows of a mod at the `StatusLine` site from the bottom. With no `statusLine` command it permits 4 rows or more from a terminal height of 22, 3 rows at 20 to 21, 2 rows at 18 to 19, 1 row at 16 to 17, and no row at 15 and less (RES-279).

## Decision
Peter decided on 2026-12-01, in four answers.

1. An empty row is between the two pill rows, as in the script of today. The two-row layout is 4 rows: pill row, empty row, pill row, empty row.
2. A layout uses only the rows that it needs. The one-row layout is 2 rows, the pill row and its empty row, at each terminal height. His words: "we should only use 4 rows if we need four rows even when 22+ and 20-21 - if we only need 2 then we should only use 2", and "there should be an empty row after them as well".
3. When Claude Code permits 3 rows or fewer, the statusline has one pill row. All pills are in that row, by the steps and the hide order of DEC-133. His words: "if there can only be 3 or less rows just keep it as a single row usign all of the responsive steps and hide order of DEC-133".
4. When that row is still too wide after the steps and the hide order, the mod hides each pill that still does not fit. His words: "taht way there can always be an empty line after it - if all of the responsive steps and hide order of DEC-133 isn't enough just hide the pills that still overflow teh width".

| Rows that Claude Code permits | Terminal height | What shows |
|---|---|---|
| 4 or 5 | 22 and more | The layout that the width needs: pill row and empty row, or pill row, empty row, pill row and empty row. |
| 2 or 3 | 18 to 21 | One pill row with all pills, and the empty row. |
| 1 | 16 to 17 | One pill row with all pills, with no empty row. |
| 0 | 15 and less | Nothing. |

## Reasons
- A mod cannot change the limit. `maxRows` of the site is read-only, and Claude Code cuts the rows so that its hint line stays on the screen (RES-279).
- No setting changes the limit. The settings reference of Claude Code has 252 settings, and none names the rows or the height of the status line; no environment variable does (https://code.claude.com/docs/en/settings-reference.md#statusline, https://code.claude.com/docs/en/env-vars.md, checked 2026-12-01).
- One rule for each low terminal is simpler than a rule for 3 rows and a different rule for 2 rows.
- The empty row after the pills stays down to 2 rows.

## Considered Options
- No empty row between the two pill rows (3 rows). Rejected: the pills of the two rows touch, and the look changes from today.
- Always show the rows that the layout needs. This was Peter's first wish. Not possible for a mod: only the output of a `statusLine` command that passes unchanged is not cut, and then the script draws and the mod draws nothing. Peter did not reopen DEC-123.
- With 3 rows, two pill rows and one empty row; with 2 rows, two pill rows that touch (the agent's first proposal, and its second with the empty row kept). Replaced by Peter's rule 3.
- No rule, so that Claude Code cuts the layout. Rejected: at a height of 18 to 19 the right group is lost while an empty row shows.

## Consequences
- The mod reads `maxRows` at each draw and chooses the layout from it and from the width.
- Rule 4 hides a pill whole; Claude Code does not cut a pill at the edge of the row. The agent's reading, which Peter confirmed on 2026-12-01 (DEC-141): rule 4 holds for each pill row at each terminal height, also for a row of the two-row layout, and the pills go from the right end of the row. This takes the place of one reading of DEC-133 ("after the last entry of its list a row has no more rule, and Claude Code cuts it at its edge").
- In the one shared row of rule 3, the right group does not move to a second row after step 3 of DEC-133. The agent's reading, which Peter confirmed on 2026-12-01 (DEC-141): the row then hides the parts of the right list of DEC-133 first, and then the parts of the left list.
- The limit values are of Claude Code 2.1.334 and are not documented. The mod uses `maxRows` itself, not the terminal height.
- In fullscreen rendering Claude Code permits fewer rows while a task list or a notice needs them (the type file, RES-279). The same rule applies then. DEC-162 corrects this point: `maxRows` does not change then, so the mod cannot apply the rule, and the cut is a known limit. The terminal heights of the table are true for fullscreen rendering only (DEC-161).
