---
id: DEC-126
status: accepted # proposed | accepted | superseded by DEC-NNN
kind: decision # architecture exactly when all three adr-test answers are true
adr-test:
  hard-to-reverse: false
  surprising: false
  real-trade-off: true
from: IDEA-022#09 # a row (IDEA-NNN#NN, SPEC-NNN#NN), an idea or spec (IDEA-NNN, SPEC-NNN), or user
evidence: [RES-271, RES-275] # the RES files this decision rests on
decided: 2026-12-01 by Peter
---
# DEC-126: The first version holds all pills, built in phases

The mod draws all of the statusline (DEC-123) and gets the account data itself (DEC-125). Peter decided on 2026-12-01 that the first version holds all pills, the account data included, in one spec and one release. The build has phases: the pills that need only what Claude Code gives a mod come first, with a checkpoint where Peter looks at them in his terminal, and the account data comes in the next phase. A first release without the account data was rejected, because it cannot replace Peter's script without a loss: the ring for the weekly limit of the model, the usage pills in fast mode and the amounts of the credits pill all need that data (RES-271, RES-275).

## Consequences
- Peter keeps `~/.claude/statusline.ts` in use until the release, and switches only when all pills are there (IDEA-022#13).
- The first release comes later than a release without the account data, because it waits for that part.
- The plan puts a checkpoint after the phase without account data.
