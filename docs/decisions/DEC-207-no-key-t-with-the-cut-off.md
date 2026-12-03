---
id: DEC-207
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
# DEC-207: With the fixed cut off in the options, the key t does not exist

DEC-206 says what the key `t` does while the name of the directory is cut: it shows the full name for 15 to 20 seconds. It left one case open. A person can turn the fixed cut off in the options, and the build then lets `t` turn the cut on for the session. Peter decided in the question dialog on 2026-12-03 ("No `t` in that case"): with the fixed cut off in the options, the key `t` does nothing and its hint does not show. The key exists only to see a cut name in full.

## Considered Options
- The rule of DEC-206 the other way: `t` cuts the name for 15 to 20 seconds. Rejected by Peter.
- As the build has it: `t` turns the cut on, and it stays for the session. Rejected: `t` then acts in two different ways, by the value of the option.

## Consequences
- The hint `t` shows only while the fixed cut is on in the options and the name is longer than its cut length. This adds a condition to the agent's choice 31.
- A person with the fixed cut off cannot shorten a long name for a moment.
- This is a named difference from the prototype of DEC-185, which has `t` in each case.
