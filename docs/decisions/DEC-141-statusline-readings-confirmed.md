---
id: DEC-141
status: accepted # proposed | accepted | superseded by DEC-NNN
kind: decision # architecture exactly when all three adr-test answers are true
adr-test:
  hard-to-reverse: false
  surprising: false
  real-trade-off: false
from: IDEA-022#37 # a row (IDEA-NNN#NN, SPEC-NNN#NN), an idea or spec (IDEA-NNN, SPEC-NNN), or user
evidence: [RES-279, RES-278] # the RES files this decision rests on
decided: 2026-12-01 by Peter
---
# DEC-141: Peter confirms nine readings of the statusline rules

DEC-133, DEC-135 and DEC-140 each named readings of the agent that Peter had not confirmed. Peter got the nine readings as one list on 2026-12-01 and answered: "they're correct". One reading of DEC-133 was replaced before his answer by rule 4 of DEC-140. Each reading below is now a rule for the spec.

The responsive rules (DEC-133, DEC-140):

1. Each row hides only its own parts. A row that is too wide does not hide a part of the other row.
2. A pill that still does not fit after the steps and the hide order is hidden whole. This holds for each pill row at each terminal height, also for a row of the two-row layout. The pills go from the right end of the row.
3. The folder name is cut after the branch segment goes and before the effort segment goes. The cut takes only as much as the row needs, and 8 characters of the name stay at least.
4. `reloads` is the word of the auto reload segment at each width. With the amount it reads `reloads $50`.

The options for the parts of a pill (DEC-135):

5. The usage pills `5h` and `7d` have only a percentage in their data. The value after their bar is the percentage or `none`; "units" is not in the list of these two pills.
6. The default icon of a segment is none.
7. The title option of the folder pill, the repo pill and the model pill has the default `none`, because the text of these pills is data.
8. In the model pill, the icon `progress` shows the ring when limit data exists, and the robot icon when it does not.

The low terminal (DEC-140):

9. In the one shared pill row of a low terminal, the parts of the right list of DEC-133 go first, and then the parts of the left list.

## Consequences
- The reading of DEC-133 "after the last entry of its list a row has no more rule, and Claude Code cuts it at its edge" does not hold. Reading 2 takes its place.
- Reading 2 can hide the context pill in a very narrow row. The spec sets the order from the right end and says what shows when no pill fits.
