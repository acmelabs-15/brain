---
id: DEC-167
status: accepted # proposed | accepted | superseded by DEC-NNN
kind: decision # architecture exactly when all three adr-test answers are true
adr-test:
  hard-to-reverse: false
  surprising: false
  real-trade-off: true
from: IDEA-022#73 # a row (IDEA-NNN#NN, SPEC-NNN#NN), an idea or spec (IDEA-NNN, SPEC-NNN), or user
evidence: [RES-279, RES-286] # the RES files this decision rests on
decided: 2026-12-01 by Peter
---
# DEC-167: The spend pill goes before the usage pill 7d in a narrow row

Rule 4 of DEC-133 hides parts of the right pill row in a fixed order until the row fits, and it does not name the spend pill, which stays in the first version (DEC-163). Peter decided on 2026-12-01 that the spend pill and its reset segment go after the usage credits pill and before the usage pill `7d`. The spend pill is the newest pill and only some accounts have it, so it goes before the weekly limit.

The hide order of the right row is now:

1. the segments `reloads` and `total` of the usage credits pill
2. the usage credits pill
3. the reset segment of the spend pill
4. the spend pill
5. the reset segment of the usage pill `7d`
6. the usage pill `7d`

The usage pill `5h` stays, as in DEC-133.

## Considered Options
- The spend pill goes last, after the usage pill `7d`. Not chosen.
- The spend pill goes first, before a part of the usage credits pill. Not chosen.
