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
- Changed by DEC-189 on 2026-12-02: the Model dialog makes a call only for a changed value, and the reference test compares the recorded calls by that rule. The prototype logged the three calls on each Enter.
- Changed by DEC-190 on 2026-12-02: while the account cannot run fast mode, the hint `f` does not show and the FAST MODE control is disabled. DEC-193 keeps both usable while fast mode is on.
- Changed by DEC-192 on 2026-12-02: in a real session, while the keyboard focus is on, a person can expand a collapsed band again, and the dialog then opens in the band, not in the pane. The golden states do not change.
- Changed by DEC-194 on 2026-12-02: for a directory whose name has an ending, Open in Finder runs `open -R`, where the prototype runs `open`. No golden state has such a name.
- Changed by DEC-195 on 2026-12-02: the Model dialog opens with the effort level of the model pill. So the states `main` 32, 34 and 37 are one named exception of the replay (SPEC-010 R16.9, the agent's choice 73).
- Changed by DEC-198 on 2026-12-02: the Directory dialog draws a line of its description as plain text when the line has a character outside `!` to `~`. The prototype draws a blank cell for that character. No golden state has such a name.
- Changed by DEC-199 on 2026-12-02: the mod asks for a pane with the rows that the dialog needs, 26 for the Model dialog, where the prototype asks for 24. The replay gets one named exception for the rows of the recorded `$.ui.open` call.
- Changed by DEC-200 on 2026-12-02: when `$.ui.open` does not place the pane, the mod closes the dialog as Esc does. The prototype keeps the dialog open with nothing on the screen. No golden state has a failed pane.
- Changed by DEC-202 on 2026-12-03: the 46 dialog shapes that meet a neighbor (the chip, the item box fill, the item box outline and the segment outline) move to codes that Ghostty does not constrain, with an overlap, so that a 1x screen shows no lines (RES-309). The font golden gets new hashes for them, and the replay reads the old codes of the golden states through a code map. The look at 2x stays the same.
- Changed by DEC-203 on 2026-12-03: with two pill rows, the hint row shows under the last pill row, where the prototype puts it after the first pill row. When the rows do not fit, the empty row after the hint row goes first, then the empty row above it. Each golden state with two pill rows and the focus is a named exception of the replay.
- Changed by DEC-205 on 2026-12-03: a key with Ctrl or Meta is not a key of the focused pill. It ends the focus and goes to Claude Code, where the prototype takes Ctrl+F as `f` and Ctrl+T as `t`.
- Changed by DEC-206 on 2026-12-03: a cut that the key `t` turned off comes back by itself after 15 to 20 seconds, and a second `t` before that time puts it back at once. In the prototype the state of `t` stays.
- Changed by DEC-207 on 2026-12-03: with the fixed cut off in the options, the key `t` does nothing and its hint does not show. The prototype has `t` in each case.
- Changed by DEC-209 on 2026-12-03: a dialog in the band always has its full form, with a fixed header and footer and a body that scrolls; the small forms of the prototype go, and the Model dialog has EFFORT beside FAST MODE at each window height. Each golden state that shows another form changes.
