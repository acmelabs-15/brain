---
id: DEC-169
status: accepted # proposed | accepted | superseded by DEC-NNN
kind: decision # architecture exactly when all three adr-test answers are true
adr-test:
  hard-to-reverse: false
  surprising: false
  real-trade-off: true
from: IDEA-022#75 # a row (IDEA-NNN#NN, SPEC-NNN#NN), an idea or spec (IDEA-NNN, SPEC-NNN), or user
evidence: [RES-287] # the RES files this decision rests on
decided: 2026-12-01 by Peter
---
# DEC-169: The full font for Apple Terminal has the family name Brain Mono

Apple Terminal uses one font for each profile, so the font build makes a second, full font for it: the letters of Google Sans Code with the shapes and the icons of the statusline (DEC-160). The agent named it `Brain Mono` inside DEC-160, and Peter had not confirmed that name. Peter decided on 2026-12-01 that the family name of the full font is `Brain Mono`. The name tells that the font is a full monospace font, and it stays near to `Brain`, the name of the statusline font (DEC-158). A person sees the name in the font list of Apple Terminal.

## Considered Options
- `Brain Terminal`. Not chosen: it does not say that the font has letters.
- `Brain Code`. Not chosen.

## Consequences
- Changed by DEC-211 on 2026-12-03: the full font `Brain Mono` is removed from the font build, because Apple Terminal is not supported (DEC-210).
