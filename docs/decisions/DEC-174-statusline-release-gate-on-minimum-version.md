---
id: DEC-174
status: accepted # proposed | accepted | superseded by DEC-NNN
kind: decision # architecture exactly when all three adr-test answers are true
adr-test:
  hard-to-reverse: false
  surprising: false
  real-trade-off: true
from: SPEC-010#02 # a row (IDEA-NNN#NN, SPEC-NNN#NN), an idea or spec (IDEA-NNN, SPEC-NNN), or user
evidence: [] # the RES files this decision rests on
decided: 2026-12-01 by Peter
---
# DEC-174: The release gate runs the screen test on Claude Code 2.1.334 only

DEC-155 runs the screen test with Claude Code 2.1.334 and the newest version, for each pull request that touches the mod, each day and before each release. The release workflow runs on each push to `main`, so the screen test gates each Brain release, the skills included. Peter decided on 2026-12-01 that the release gate runs only the 2.1.334 leg, the minimum version of DEC-147. The daily run and the pull request runs still test the newest version, so a break by a new Claude Code version shows the next day, and a release of an unrelated fix does not wait for the mod.

## Considered Options
- Both versions in the release gate, as task 02 built it first. Rejected: a new Claude Code version that breaks the screen test stops each Brain release until the mod is fixed.

## Consequences
- A release can go out while the statusline is broken on the newest Claude Code. The failed daily run shows it.
