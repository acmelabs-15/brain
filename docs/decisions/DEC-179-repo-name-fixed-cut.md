---
id: DEC-179
status: accepted # proposed | accepted | superseded by DEC-NNN
kind: decision # architecture exactly when all three adr-test answers are true
adr-test:
  hard-to-reverse: false
  surprising: false
  real-trade-off: true
from: IDEA-022#81 # a row (IDEA-NNN#NN, SPEC-NNN#NN), an idea or spec (IDEA-NNN, SPEC-NNN), or user
evidence: [] # the RES files this decision rests on
decided: 2026-12-02 by Peter
---
# DEC-179: The repo name gets its own fixed cut at 20 cells

Peter decided on 2026-12-02 that the repo name (the project name on its host) gets the fixed cut of DEC-178: on by default, 20 cells, "…", with its own switch and its own length, so that each name can have its own length. One shared switch and length for all names, and no cut for the repo name, were rejected.

## Consequences
- Agent's choices, cheap to change: the keys `statuslineRepoCut` (a pick, default `on`) and `statuslineRepoCutLength` (a number, default 20), detail rows of `/config` (DEC-152). The rule for a length that makes no sense is the one of DEC-178.
- The repo name does not join the width cut of DEC-150: the hide order of the left row stays as it is (agent's choice). The fixed cut already bounds the name, and project names are mostly short.
- A new exception to the default look of DEC-166, which the default look test names, for a project name longer than 20 cells.
