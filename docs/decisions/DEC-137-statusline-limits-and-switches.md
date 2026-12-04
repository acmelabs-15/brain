---
id: DEC-137
status: accepted # proposed | accepted | superseded by DEC-NNN
kind: decision # architecture exactly when all three adr-test answers are true
adr-test:
  hard-to-reverse: false
  surprising: false
  real-trade-off: true
from: IDEA-022#33 # a row (IDEA-NNN#NN, SPEC-NNN#NN), an idea or spec (IDEA-NNN, SPEC-NNN), or user
evidence: [RES-278] # the RES files this decision rests on
decided: 2026-12-01 by Peter
---
# DEC-137: Limits and the pull request switch are options; colors and a second context layout are not

The script has 17 values that can be an option, beside the options for the parts of a pill (RES-278, DEC-135). Peter decided on 2026-12-01 which of them a user can change in the first version. The limits of the levels are options: "sure they can define their own". The read of the pull request number has a switch: "allow turn that read off - on by default". The context pill has one layout, the one of today: "Context pill should work exactly as it does now - only thing that may change are what the threshold values are." The colors are no option: "For teh colors I think none for now."

## Considered Options
- Color options for each level: the pill color and the text color (6 options), or also the fill and the track of a bar (12 options). Peter's condition for a later version: color options must also cover the text color on each level color, and "possibly" the fill and the track.
- The second layout of the context pill, with two bars (`split`). Rejected: it is 24 cells wider, and each responsive step needs a second rule for it.
- Options for the seconds between repaints, the minutes between usage requests, the minutes between pull request reads, the names of the main branch and the label texts. The agent advised against them, and Peter did not ask for them. The titles of DEC-135 cover the label texts.

## Consequences
- The limits with a settled default: a usage pill has the level warning from 75%; the credits pill has warning from 75% and critical from 90% of the money that the account can spend.
- The 4 limits of the context pill wait for IDEA-022#34: the rule for its levels is open, and Peter is "not totally sure" that a user can change them.
- Two more options are fixed by older decisions: `statusline` (off or on, default off, DEC-131) and the account data (on or off, default on, DEC-125).
- The kinds of the values are DEC-134: a switch is a pick, a limit is a free number.
