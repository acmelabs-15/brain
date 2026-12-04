---
id: DEC-203
status: accepted # proposed | accepted | superseded by DEC-NNN
kind: decision # architecture exactly when all three adr-test answers are true
adr-test:
  hard-to-reverse: false
  surprising: false
  real-trade-off: true
from: SPEC-010#56 # a row (IDEA-NNN#NN, SPEC-NNN#NN), an idea or spec (IDEA-NNN, SPEC-NNN), or user
evidence: [] # the RES files this decision rests on
decided: 2026-12-03 by Peter
---
# DEC-203: The hint row shows under the last pill row

In a narrow window the pills take two rows. SPEC-010 R15.4 and the prototype put the hint row after the first pill row, so it shows between the two pill rows. At checkpoint 56 Peter reported this as wrong (his words: "when the left pills go to the second row the hints should be displayed under the second row with a row between them and after the hints"). Peter decided on 2026-12-03: the hint row shows under the last pill row.

The full layout needs 6 rows: pill row, empty row, pill row, empty row, hint row, empty row. Claude Code gives the statusline 5 rows at most, and 4 in some layouts. Peter decided in the question dialog ("Row after the hints goes") which rows go when the rows do not fit: first the empty row after the hint row, then the empty row above the hint row. The empty row between the two pill rows stays. So 5 rows give pill row, empty row, pill row, empty row, hint row; 4 rows give pill row, empty row, pill row, hint row.

## Considered Options
- The empty row between the pill rows goes first. Rejected: the pills are full cell height, so the two pill rows then touch, and the second pill row moves one row up when the focus starts.
- Keep the hint row after the first pill row, as the prototype has it. Rejected: Peter reported it as wrong.

## Consequences
- The order is the one that R15.4 already has for one pill row: the last empty row goes first, then the row above the hint row.
- This is a named change of the reference of DEC-185. Each golden state with two pill rows and the focus is a named exception of the replay.
- With fewer than 4 rows for two pill rows and the focus, the spec names the layout; the task asks when a case is not covered.
