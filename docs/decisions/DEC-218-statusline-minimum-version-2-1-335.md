---
id: DEC-218
status: accepted # proposed | accepted | superseded by DEC-NNN
kind: decision # architecture exactly when all three adr-test answers are true
adr-test:
  hard-to-reverse: false
  surprising: false
  real-trade-off: true
from: SPEC-010#80 # a row (IDEA-NNN#NN, SPEC-NNN#NN), an idea or spec (IDEA-NNN, SPEC-NNN), or user
evidence: [RES-317] # the RES files this decision rests on
decided: 2026-12-03 by Peter
---
# DEC-218: The minimum version of Claude Code for the statusline is 2.1.335

By DEC-215 the mod reads the switch of the statusline from the project settings, which it can do first in `session.start`. So the hooks that are there only while the switch is `on` are registered in `session.start` (SPEC-010, the agent's choice 185). Task 80 ran the probe of RES-317 on Claude Code 2.1.334, the minimum version of DEC-147: that version refuses it ("on() is for register(); a hook may not register hooks"), and 2.1.335 allows it. Peter decided on 2026-12-03, in the question dialog: the minimum version becomes 2.1.335.

## Considered Options
- Keep 2.1.334, register each hook in `register`, and check the switch in each hook. Not chosen: the mod then hears each key of each person who has Brain, and the rule that the statusline costs nothing while it is off goes.
- Try the call and catch the refusal. Not chosen: two paths, and on 2.1.334 a switch in a project file gives no keyboard focus.

## Consequences
- Changes DEC-147: the version gate of the mod, the check of the setup, the pin of the CI screen test and the release gate, and the docs name 2.1.335.
- On 2.1.334 the statusline does not show, and no error shows.
- No release has the statusline, so no person loses it.
- The move of the version in each file is one small task after the tasks 80 to 82, because those tasks change the same files at this time.
