---
id: DEC-199
status: accepted # proposed | accepted | superseded by DEC-NNN
kind: decision # architecture exactly when all three adr-test answers are true
adr-test:
  hard-to-reverse: false
  surprising: false
  real-trade-off: true
from: SPEC-010 # a row (IDEA-NNN#NN, SPEC-NNN#NN), an idea or spec (IDEA-NNN, SPEC-NNN), or user
evidence: [RES-303] # the RES files this decision rests on
decided: 2026-12-02 by Peter
---
# DEC-199: The pane of a dialog asks for the rows that the dialog needs

While the band is collapsed, Enter opens a dialog in a pane (DEC-183). The mod asks Claude Code for a pane of 24 rows, as the prototype does (RES-303, part "Final reference (version 5.0)"), and the Model dialog has 26 rows there. In the inline pane of the classic renderer its last 2 rows do not show: the hint row and the bottom edge of the panel. The golden state `main-classic-210x60-34-pane-fallback` shows the cut, and each key still acts.

Peter decided in the question dialog on 2026-12-02 ("Ask for 26 rows"): the mod asks for a pane with the rows that the dialog needs, 26 for the Model dialog. If Claude Code gives fewer rows than the mod asks for, the cut stays, and the main session tells Peter.

## Considered Options
- Fit the dialog to 24 rows. Rejected: in the pane the dialog then looks different from the dialog in the band.
- The cut as it is, exact to the prototype. Rejected: the last 2 rows of the dialog stay out of the inline pane.
- The decision at the look of checkpoint 56. Rejected.

## Consequences
- This is a named difference from the prototype of DEC-185. The recorded `$.ui.open` call of each golden state with a pane has `rows: 24`, so the replay gets one named exception for the rows of that call.
- The golden cells do not change. The reference of the classic renderer keeps its 24 rows, so rows 25 and 26 of the build stay a named exception of the replay.
- The case is rare since DEC-192: while the focus is on, a person can expand the band again, and the dialog then opens in the band.
