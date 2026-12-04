---
id: DEC-150
status: accepted # proposed | accepted | superseded by DEC-NNN
kind: decision # architecture exactly when all three adr-test answers are true
adr-test:
  hard-to-reverse: false
  surprising: false
  real-trade-off: true
from: IDEA-022#62 # a row (IDEA-NNN#NN, SPEC-NNN#NN), an idea or spec (IDEA-NNN, SPEC-NNN), or user
evidence: [RES-279] # the RES files this decision rests on
decided: 2026-12-01 by Peter
---
# DEC-150: The branch name is cut with three dots before the branch segment goes

Rule 4 of DEC-133 gives the hide order of a left row that is still too wide: the branch segment of the repo pill goes, then the folder name is cut and ends with three dots, then the effort segment of the model pill goes. Peter added one step on 2026-12-01: "in the responsive steps for the git project pill, the branch segment, before hiding it we should truncate it with a "..."". The branch name follows the rule of the folder name (DEC-141): the cut takes only as much as the row needs, at least 8 characters of the name stay before the three dots, and the segment goes only when that is still too wide.

The order of the left list is now:

1. The branch name is cut and ends with `...`.
2. The branch segment of the repo pill goes.
3. The folder name is cut and ends with `...`.
4. The effort segment of the model pill goes.

## Considered Options
- A minimum of 4 characters for the branch name. Rejected: a name of 4 characters often tells too little, and the two names then have different rules.

## Consequences
- This changes the left list of rule 4 of DEC-133. The other rules of DEC-133, DEC-140 and DEC-141 stay.
- A long branch name is the common cause of a left group that is too wide: with long content the left group needs a terminal width of 184 today (RES-279). The cut makes the branch stay visible in more widths.
- A branch name of 11 characters or fewer is not cut: 8 characters and three dots are not shorter than the name.
