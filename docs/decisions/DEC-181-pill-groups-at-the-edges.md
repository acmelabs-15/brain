---
id: DEC-181
status: accepted # proposed | accepted | superseded by DEC-NNN
kind: decision # architecture exactly when all three adr-test answers are true
adr-test:
  hard-to-reverse: false
  surprising: false
  real-trade-off: false
from: IDEA-022#86 # a row (IDEA-NNN#NN, SPEC-NNN#NN), an idea or spec (IDEA-NNN, SPEC-NNN), or user
evidence: [] # the RES files this decision rests on
decided: 2026-12-02 by Peter
---
# DEC-181: The two pill groups sit at the edges in one row and at the left in two rows

Peter's item 8 of 2026-12-02 asks that the left group sit at the left edge and the right group at the right edge, with at least the gap between two pills of one group between the groups. The mod already does this in one row (`mod/statusline/layout.ts:345-351`: 2 cells, `GAP`). Peter decided on 2026-12-02 that when the right group moves to a second row, it sits at the left edge, as the left group does: "If the right group has been moved to a second row under the left group, in that case it should be aligned to the left side of the terminal window just like the left group is."

## Consequences
- No rule changes. DEC-133 and DEC-141 stay as they are; SPEC-010 R4 states the place of each group so that the build and its tests keep it.
