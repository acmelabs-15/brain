---
id: DEC-171
status: accepted # proposed | accepted | superseded by DEC-NNN
kind: decision # architecture exactly when all three adr-test answers are true
adr-test:
  hard-to-reverse: false
  surprising: false
  real-trade-off: true
from: IDEA-022 # a row (IDEA-NNN#NN, SPEC-NNN#NN), an idea or spec (IDEA-NNN, SPEC-NNN), or user
evidence: [RES-294] # the RES files this decision rests on
decided: 2026-12-01 by Peter
---
# DEC-171: The raw usage answer of the test stays in the scratch folder until the build is done

The test of IDEA-022#77 saved the raw answer of the usage address in one file outside the repo: `~/Dev/ACMElabs/brain-statusline-scratch/session-4/row77/out/live-raw.json`. The file holds Peter's usage percentages and reset times, and no token, no account id and no email (RES-294). Peter decided on 2026-12-01 that the file stays there until the statusline is built. A test of the build can use it as a real example of the answer, so no second request with his login is necessary for that.

## Considered Options
- Delete the file now. Not chosen: a later test that needs a real answer then needs a new request with the login.

## Consequences
- The file never goes into the repo. A test file in the repo uses a made-up answer with the same structure.
- The file is deleted when the statusline is built.
