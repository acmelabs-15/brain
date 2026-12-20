---
id: DEC-220
status: accepted # proposed | accepted | superseded by DEC-NNN
kind: decision # architecture exactly when all three adr-test answers are true
adr-test:
  hard-to-reverse: false
  surprising: false
  real-trade-off: false
from: user # a row (IDEA-NNN#NN, SPEC-NNN#NN), an idea or spec (IDEA-NNN, SPEC-NNN), or user
evidence: [] # the RES files this decision rests on
decided: 2026-12-19 by Peter
---
# DEC-220: The screen test runs in parallel parts

The screen test of the statusline (DEC-155) takes 279 to 290 s in one job, and each release waits for it. The setup of a job takes about 5 s. So CI runs the plans in five parallel parts of about one minute each, for each Claude Code version. Peter asked for it on 2026-12-19, to make CI faster.

## Consequences
- The list `plans` of `.github/workflows/statusline-screen.yml` names the plans of each part. A unit test fails when a stored plan is in no part or in two parts.
- A failed part names its plans. GitHub can run that part again alone.
- A longer plan makes its part slower. Move a plan to another part when one part takes much longer than the others.
