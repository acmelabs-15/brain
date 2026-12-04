---
id: DEC-145
status: accepted # proposed | accepted | superseded by DEC-NNN
kind: decision # architecture exactly when all three adr-test answers are true
adr-test:
  hard-to-reverse: false
  surprising: false
  real-trade-off: true
from: IDEA-022#57 # a row (IDEA-NNN#NN, SPEC-NNN#NN), an idea or spec (IDEA-NNN, SPEC-NNN), or user
evidence: [RES-283] # the RES files this decision rests on
decided: 2026-12-01 by Peter
---
# DEC-145: The session-end message has a switch, on by default, and needs the statusline

The mod sends a note that tells the main agent to prepare the end of the session (DEC-143, DEC-144), and Peter wanted a user to be able to turn it off: "This should also probably be something the user can disable via the settings." He decided on 2026-12-01 that the message has one option, a switch that is on by default, and that the mod sends the note only while the statusline is enabled. A person who enabled the statusline sees the context pill at critical, so the note is no surprise, and a Brain update changes no session of a person with no statusline.

## Considered Options
- On by default for each Brain user, with or without the statusline. Rejected: a Brain update then changes the sessions of each user on Claude Code with no step by that user, and nothing on the screen shows that a note was sent (RES-283).
- Off by default. Rejected: each person, Peter too, must turn it on.

## Consequences
- The switch holds the text `on` or `off` (DEC-134). IDEA-022#10 sets its key.
- A person with no statusline cannot get the note. A later version can change that with a new record.
- The note is sent only when the two options are on: the statusline (DEC-131) and this switch.
