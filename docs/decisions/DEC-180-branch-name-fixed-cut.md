---
id: DEC-180
status: accepted # proposed | accepted | superseded by DEC-NNN
kind: decision # architecture exactly when all three adr-test answers are true
adr-test:
  hard-to-reverse: false
  surprising: false
  real-trade-off: true
from: IDEA-022#82 # a row (IDEA-NNN#NN, SPEC-NNN#NN), an idea or spec (IDEA-NNN, SPEC-NNN), or user
evidence: [] # the RES files this decision rests on
decided: 2026-12-02 by Peter
---
# DEC-180: The branch name gets its own fixed cut at 20 cells

Peter decided on 2026-12-02 that the branch name gets the fixed cut of DEC-178: on by default, 20 cells, "…", with its own switch and its own length. The width cut of DEC-150 still cuts the branch name further in a row that is too wide, as for the directory name. A longer default of 30 cells, and no fixed cut, were rejected.

## Consequences
- Agent's choices, cheap to change: the keys `statuslineRepoBranchCut` (a pick, default `on`) and `statuslineRepoBranchCutLength` (a number, default 20), detail rows of `/config` (DEC-152). The rule for a length that makes no sense is the one of DEC-178.
- A new exception to the default look of DEC-166, which the default look test names, for a branch name longer than 20 cells.
