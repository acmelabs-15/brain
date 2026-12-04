---
id: DEC-154
status: accepted # proposed | accepted | superseded by DEC-NNN
kind: decision # architecture exactly when all three adr-test answers are true
adr-test:
  hard-to-reverse: false
  surprising: false
  real-trade-off: true
from: IDEA-022#47 # a row (IDEA-NNN#NN, SPEC-NNN#NN), an idea or spec (IDEA-NNN, SPEC-NNN), or user
evidence: [RES-274] # the RES files this decision rests on
decided: 2026-12-01 by Peter
---
# DEC-154: Each content of a pill sits on one center line

In the font build of today the bar is centered on the middle of the cell (680 units), and the icons and the ring are centered on the middle of a capital letter (716 units), so that they line up with the text (RES-274). Asked which of the two the bar gets, Peter said on 2026-12-01: "i feel like option 1 and option 2 should result in teh same look". He then decided the rule: each content of a pill has one center line. The text, the icons, the ring and the bar all sit on it. The font build puts the bar on the line of the icons and the ring, and the setup uses the config of the terminal to bring that line to the middle of the row, as far as the terminal permits. This is the condition of DEC-124 that the space above the content of a pill equals the space below it.

## Considered Options
- The bar stays on the middle of the cell, as today. Rejected: two center lines that differ by 36 units, which is not the rule that Peter described.

## Consequences
- The bar moves by 36 of 1360 units from today, less than half a pixel at Peter's font size.
- In Ghostty the line `adjust-font-baseline = -1` moves the text down by one pixel today. If Ghostty moves the shapes of a mapped font with it is not verified. The spec finds the config lines for each terminal of DEC-148.
- Peter checks the result at the first font build, in his terminal. If the look is wrong, a new record changes this one.
