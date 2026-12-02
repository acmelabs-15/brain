---
id: DEC-134
status: accepted # proposed | accepted | superseded by DEC-NNN
kind: decision # architecture exactly when all three adr-test answers are true
adr-test:
  hard-to-reverse: true
  surprising: false
  real-trade-off: true
from: IDEA-022#30 # a row (IDEA-NNN#NN, SPEC-NNN#NN), an idea or spec (IDEA-NNN, SPEC-NNN), or user
evidence: [RES-267, RES-278] # the RES files this decision rests on
decided: 2026-12-01 by Peter
---
# DEC-134: A switch or a name is a pick, and a limit is a free number

A user sets the options of the statusline in `settings.json`, and Claude Code checks each value before it loads the mod: a value of the wrong type stops the full Brain mod at the next session start. Only a text with a fixed list of values, a pick, gives its default for a wrong value (RES-278). Peter decided on 2026-12-01, two times with the answer "Mixed": a switch or a name is a pick, and a limit is a free number.

## Considered Options
- Each option is a pick. This was the agent's recommendation: no hand edit can stop the mod. Rejected: a limit is then a list of steps and not a free number.
- Natural kinds: true or false for a switch, a free number for a limit. Rejected: a wrong switch value from a hand edit also stops the mod.

## Consequences
- A pick in the manifest means that a Claude Code version before 2.1.271 cannot load the Brain plugin at all, its skills included (RES-278). Peter accepted this cost with his answer.
- A value that is not a number in a number option still stops the full mod. To make this the only such case, a number option declares no `min` and no `max`, and the mod's own code limits the value (the way of Flightdeck, RES-278).
- A switch holds the text `on` or `off`, not true or false.
- Each option has a default. A number or a boolean option with no default arrives as an empty text (RES-278).
- A title, an icon name and each other free text is a text with no list. A number or a list in its place stops the mod; an empty text passes.
