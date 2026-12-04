---
id: DEC-202
status: accepted # proposed | accepted | superseded by DEC-NNN
kind: decision # architecture exactly when all three adr-test answers are true
adr-test:
  hard-to-reverse: false
  surprising: true
  real-trade-off: true
from: SPEC-010#56 # a row (IDEA-NNN#NN, SPEC-NNN#NN), an idea or spec (IDEA-NNN, SPEC-NNN), or user
evidence: [RES-309] # the RES files this decision rests on
decided: 2026-12-03 by Peter
---
# DEC-202: The dialog shapes that meet a neighbor move to codes that Ghostty does not constrain

At checkpoint 56 Peter saw thin lines in the pink fill of a chosen value and of a chosen item, on his external monitor, which draws at 1x. RES-309 has the cause: Ghostty keeps each plane-16 glyph inside the box of the font face, and at 1x that box is smaller than the cell. The frozen prototype has the same lines, so the build equals the reference of DEC-185. Peter decided in the question dialog on 2026-12-03 ("Fix it now"): the four shape sets that meet a neighbor move to codes that Ghostty does not constrain, with an overlap past the cell edges. The sets are the chip, the item box fill, the item box outline and the segment outline, 46 glyphs.

## Considered Options
- Keep the shapes, and name a 1x screen as a known limit in the docs. Rejected: Peter uses the external monitor each day, and the same lines show on a 2x screen at other font sizes, such as 13 pt.
- Fix it after checkpoint 56, as a task of its own. Rejected by Peter: the fix builds while he finishes the look.
- A Ghostty config key. Rejected: one config serves both screens, and no key closes the gap with no change of the 2x look (RES-309).

## Consequences
- The 46 shapes get new codes in U+142C to U+14FF, which the terminal map of R11.7 already holds. The map does not change. A text with one of these Canadian Aboriginal Syllabics characters then shows a dialog shape in a terminal that is set up, as R15.10 says for the block.
- This is a named change of the reference of DEC-185. The font golden gets new hashes for the 46 glyphs, and the replay reads the 64 golden states that hold an old code through a code map. The golden files of the frozen prototype do not change.
- The look at 2x must stay the same, pixel for pixel. The model of RES-309 says so; Peter's look at both screens, beside the frozen prototype, confirms it before checkpoint 56 closes.
- The test font of checkpoint 56 is built and installed again, with Peter's approval at that time, and the checkpoint tools are rehearsed again.
