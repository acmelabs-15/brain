---
id: DEC-176
status: accepted # proposed | accepted | superseded by DEC-NNN
kind: decision # architecture exactly when all three adr-test answers are true
adr-test:
  hard-to-reverse: false
  surprising: false
  real-trade-off: true
from: SPEC-010#31 # a row (IDEA-NNN#NN, SPEC-NNN#NN), an idea or spec (IDEA-NNN, SPEC-NNN), or user
evidence: [RES-287] # the RES files this decision rests on
decided: 2026-12-02 by Peter
---
# DEC-176: An agent runs the Apple Terminal test of task 31, with screenshots

DEC-170 and SPEC-010 R14 said that Peter starts the Apple Terminal test of RES-287 part 5 (task 31). On 2026-12-02 Peter decided that he does not run it: "you need to figure out how to run it in a way where it doesnt block everything else". He approved that an agent runs it on his Mac in the background: it installs the test font, opens one Apple Terminal window for each test profile through AppleScript, runs `show.sh`, saves a screenshot of each window, judges each look against the look table of RES-287 part 5, and then removes the font, the profiles and their window positions.

## Consequences
- The agent's reading of the screenshots takes the place of Peter's look for task 31. Peter sees the screenshots at checkpoint 34.
- Only the Apple Terminal phase waits for task 31: tasks 32 and 33, checkpoint 34, and through them task 37.
- If macOS asks for Screen Recording permission for the screenshots, the agent stops and the main session asks Peter for that one click.
