---
id: DEC-206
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
# DEC-206: The cut of a name comes back by itself after the key t

With the focus on the directory pill, `t` turns the fixed cut of a long name off, so that the pill shows the full name. Today that state stays for the session (SPEC-010 R15.6, the agent's choice 83). Peter decided at checkpoint 56, in the question dialog on 2026-12-03 (his words: "if truncation has been enabled for a pill and it is applied, doesn't need to be ctrl+t, just t will toggle the truncation off (it will automatically truncate it again after 15-20s - if t is pressed again before the auto reapply it gets manually reapplied again"): the cut comes back by itself 15 to 20 seconds after `t` turned it off. A second `t` before that time puts the cut back at once.

## Consequences
- The time is 15 seconds, and the timer of 5 seconds of R16.11 puts the cut back at its first tick after that time. So the cut is back 15 to 20 seconds after the key. This value is the agent's choice inside Peter's range.
- The cut is back also when the focus ended in that time.
- The agent's choice 83 changes: a cut that `t` turned off does not stay through `/clear` or to the end of the process.
- Not decided: the other direction. With the option for the fixed cut off, `t` turns the cut on today, and it stays. The build keeps that until Peter decides.
- This is a named difference from the prototype of DEC-185. The first effect of `t` is as before, so no golden state changes for it.
- Changed by DEC-207 on 2026-12-03: the case that this record left open is decided. With the fixed cut off in the options, the key `t` does nothing and its hint does not show.
