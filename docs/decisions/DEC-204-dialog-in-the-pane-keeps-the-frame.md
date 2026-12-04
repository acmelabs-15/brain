---
id: DEC-204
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
# DEC-204: The dialog in the pane keeps the frame of Claude Code

While the band is collapsed, a dialog opens in a pane (DEC-183). Claude Code draws a white frame around the pane, so the dialog shows two outlines, and the fill of the dialog does not reach that frame. At checkpoint 56 Peter saw it in the classic renderer and decided on 2026-12-03, in the chat, to leave it (his words: "it isn't meant to be displayed in the pane - but it's something that we can't fix so I'm okay with leaving it").

The pane call `$.ui.open` of the mods API of 2.1.334 has no option that hides or colors the frame. Two changes in the mod stay possible and are not built: the dialog can leave out its own outline while it is in the pane, and the pane call takes a `backgroundColor`. Peter knew both when the record was written.

## Consequences
- The docs can name the look of a dialog in the pane as a known limit.
- No golden state and no test changes.
