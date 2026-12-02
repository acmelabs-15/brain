---
id: DEC-182
status: accepted # proposed | accepted | superseded by DEC-NNN
kind: decision # architecture exactly when all three adr-test answers are true
adr-test:
  hard-to-reverse: false
  surprising: false
  real-trade-off: false
from: IDEA-022#89 # a row (IDEA-NNN#NN, SPEC-NNN#NN), an idea or spec (IDEA-NNN, SPEC-NNN), or user
evidence: [RES-303] # the RES files this decision rests on
decided: 2026-12-02 by Peter
---
# DEC-182: A pill at the level warning has the fill #f58130

Peter decided on 2026-12-02, while he looked at the focus prototype: "The background color for a pill with a warning status should be #f58130". Until now a pill at the level warning had the fill `#c4881c` of the script (`mod/statusline/pill.ts:69`).

## Consequences
- The colors of the level warning change in the mod: the fill is `#f58130`. The text color and the two progress colors of that level are the agent's choice, to fit the new fill (the progress track today is a darker form of the old fill, `#956715`).
- A new exception to the default look of DEC-166, which the default look test of SPEC-010 R13 names. Colors stay no option (DEC-137).
- Row 87 carries the change into SPEC-010 and its plan.
