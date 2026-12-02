---
id: DEC-185
status: accepted # proposed | accepted | superseded by DEC-NNN
kind: decision # architecture exactly when all three adr-test answers are true
adr-test:
  hard-to-reverse: false
  surprising: false
  real-trade-off: true
from: IDEA-022#89 # a row (IDEA-NNN#NN, SPEC-NNN#NN), an idea or spec (IDEA-NNN, SPEC-NNN), or user
evidence: [RES-303] # the RES files this decision rests on
decided: 2026-12-02 by Peter
---
# DEC-185: The final focus prototype is the exact reference for the build

## Context
Peter refined the keyboard focus prototype of row 89 through versions 1 to 4.21 (RES-303). After 4.21 he set its last scope: one dialog for the directory pill (the one that Enter opens), and one look for each part, with no `v` key.

## Decision
Peter decided on 2026-12-02: "I want to really make sure that what we just spent all of this time refining gets implemented exactly as it is now functionality and render wise - how ever it gets implemented I don't care, but it should look and function exactly as it does now."

The final prototype, version 5.0, is the reference. The build may use any code structure (DEC-184 gives the components), but each state must draw the same cells and act the same way.

How the build is held to it (agent's choice, cheap to change):
- The final prototype is frozen in `session-5/row89/final/` of the scratch folder: the mod, the font build, the font and the terminal config.
- Golden captures of every state of the focus and the dialogs (cells with character, colors and attributes, and picture placements, with the key sequence to reach each state), at 210×60 and 160×44 in fullscreen and at 210×60 in the classic renderer, are copied into the repo as test data.
- A repo test replays each key sequence on the built mod at seam 2 of DEC-155 and compares every cell; the build's font is compared glyph by glyph with the prototype font for each code it uses.
- RES-303's part "Final reference (version 5.0)" holds every measure, color, glyph code, key, hint word, hint condition and action call; the spec cites it.
- Peter looks at the built mod in Ghostty at a checkpoint, beside the frozen prototype.

## Consequences
- Any difference from the reference is a defect, unless a new decision names it.
- Row 87 carries this into SPEC-010 and its plan.
