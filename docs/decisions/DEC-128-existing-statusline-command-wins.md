---
id: DEC-128
status: accepted # proposed | accepted | superseded by DEC-NNN
kind: decision # architecture exactly when all three adr-test answers are true
adr-test:
  hard-to-reverse: false
  surprising: true
  real-trade-off: true
from: IDEA-022#13 # a row (IDEA-NNN#NN, SPEC-NNN#NN), an idea or spec (IDEA-NNN, SPEC-NNN), or user
evidence: [RES-270] # the RES files this decision rests on
decided: 2026-12-01 by Peter
---
# DEC-128: A person's own statusLine command wins; setup offers the switch and keeps the old one

People install Brain for its skills, and some of them have a `statusLine` command of their own in the settings. A tree of the mod at the `StatusLine` site takes the place of that command's output (RES-270), so a Brain update would remove a statusline that a person made. Peter decided on 2026-12-01 that the person's command wins: with a command in the settings, the mod draws nothing; with no command, the mod draws the pills.

He also decided how a person with a command gets the Brain statusline. A skill of Brain tells the agent how to check for a `statusLine` command. If one is set, the agent tells the person that they have a statusline and that Brain gives one, and asks through ask-user-question if they want the Brain statusline in its place. The question says that their statusline is kept. On a yes, the switch keeps the old statusline, so that the person can turn it on again at each later time.

## Considered Options
- The mod draws in each case, with an option to turn it off. Rejected: a person's own statusline is gone after a Brain update until they find the option.
- The two show together. Rejected: two statuslines on the screen, and the same facts twice.

## Consequences
- The mod reads the `text` prop of the site to see if a command is set; it is null with no command (RES-270).
- The switch must not delete the person's `statusLine` entry without a copy. The spec chooses how: an option of the plugin that makes the mod draw over the command, or a move of the entry to a place from which the setup puts it back.
- Peter's own move from the script is the same flow: the setup asks him, and his script stays kept.
- Where the flow lives, in setup-brain or in a skill of its own, is the agent's choice (IDEA-022#19).
- Changed by DEC-215 on 2026-12-03: with Brain installed for a project, the setup changes no user setting. What then happens to a person's command in the user settings is open in DEC-215.
- Changed by DEC-216 on 2026-12-03: the setup moves no command. After the person's yes, the mod draws over the command where the statusline is on, and the person's own statusline shows in each other project.
