---
id: DEC-198
status: accepted # proposed | accepted | superseded by DEC-NNN
kind: decision # architecture exactly when all three adr-test answers are true
adr-test:
  hard-to-reverse: false
  surprising: true
  real-trade-off: true
from: SPEC-010 # a row (IDEA-NNN#NN, SPEC-NNN#NN), an idea or spec (IDEA-NNN, SPEC-NNN), or user
evidence: [RES-303] # the RES files this decision rests on
decided: 2026-12-02 by Peter
---
# DEC-198: The Directory dialog draws a directory name with a character outside ASCII as plain text

The description of the Directory dialog shows the directory name (DEC-186). Above an item box the mod draws the description with the raised glyphs of the statusline font, and the font has them only for the 94 characters `!` to `~` (RES-303, part "Final reference (version 5.0)"). So a name such as `café` shows a blank cell in place of `é`. The prototype does the same, and the build followed it (DEC-185).

Peter decided in the question dialog on 2026-12-02 ("Plain text line"): when a line of the description has a character with no raised glyph, the mod draws that one line as plain text. The name then shows in full. That line sits 60 px above the first item, not 69 px, because plain text is 9 px lower than the raised glyphs.

## Considered Options
- The blank cell, exact to the prototype. Rejected: a person with such a directory name sees a gap in the name.
- The decision at the look of checkpoint 56. Rejected: a change then comes after the five-axis review.

## Consequences
- A line with no such character does not change: it keeps its raised glyphs and its 69 px.
- A form of the dialog with no blank rows does not change: it draws its description as plain text already.
- This is a named difference from the prototype of DEC-185. No golden state has such a name, so the reference test does not change.
