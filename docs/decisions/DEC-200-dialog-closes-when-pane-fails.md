---
id: DEC-200
status: accepted # proposed | accepted | superseded by DEC-NNN
kind: decision # architecture exactly when all three adr-test answers are true
adr-test:
  hard-to-reverse: false
  surprising: false
  real-trade-off: true
from: SPEC-010 # a row (IDEA-NNN#NN, SPEC-NNN#NN), an idea or spec (IDEA-NNN, SPEC-NNN), or user
evidence: [] # the RES files this decision rests on
decided: 2026-12-02 by Peter
---
# DEC-200: A dialog closes when Claude Code does not draw its pane

While the band is collapsed, Enter opens a dialog in a pane with `$.ui.open` (DEC-183). That call can answer `isPlaced: false`, or it can reject. The type file of the mods API names two causes: a terminal with no surface, and a pane that another plugin holds. The build then writes one line to the debug log, and the dialog stays open, does not show, and takes each key until Esc.

The prototype does the same, and SPEC-010 did not name the case. Peter decided in the question dialog on 2026-12-02 ("Close the dialog"): when the call fails, the mod closes the dialog as Esc does. The focus stays on its pill, and one line goes to the debug log.

## Considered Options
- The dialog as the prototype has it: open, with nothing on the screen. Rejected: the dialog then takes each key until Esc, and the person does not see it.

## Consequences
- This is a named difference from the prototype of DEC-185. No golden state has a failed pane, so the reference test does not change.
