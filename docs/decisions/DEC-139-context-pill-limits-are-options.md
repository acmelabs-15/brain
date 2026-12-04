---
id: DEC-139
status: accepted # proposed | accepted | superseded by DEC-NNN
kind: decision # architecture exactly when all three adr-test answers are true
adr-test:
  hard-to-reverse: false
  surprising: false
  real-trade-off: true
from: IDEA-022#40 # a row (IDEA-NNN#NN, SPEC-NNN#NN), an idea or spec (IDEA-NNN, SPEC-NNN), or user
evidence: [RES-281, RES-278] # the RES files this decision rests on
decided: 2026-12-01 by Peter
---
# DEC-139: The four limits of the context pill are options

The context pill has four limits: warning at 200,000 tokens or 50% of the context window, and critical at 400,000 tokens or 80% of the context window (DEC-138). Peter had made the limits of the usage pills and the credits pill options (DEC-137), and was "not totally sure" for the context pill. He decided on 2026-12-01 that each of the four limits is an option in `settings.json`, with the values of DEC-138 as the defaults. The reasons: the numbers are estimates, Anthropic calls its own number "not a fast rule", and each newer model loses less quality in a long context (RES-281).

## Considered Options
- Only the two token counts are options, and the shares are fixed. Rejected: a user with a small window then cannot move its limits.
- No options. Rejected: a change of a limit then needs a new release of Brain.

## Consequences
- The statusline gets four more keys. Each one is a free number with a default (DEC-134): a value that is not a number stops the full mod at the next session start, and the mod's own code limits the value (RES-278).
- The spec says what the mod does with a value that makes no sense: a share above 100, a number below 0, and a warning limit above the critical limit.
- IDEA-022#10 lists the four keys and their defaults.
