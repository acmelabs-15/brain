---
id: DEC-217
status: accepted # proposed | accepted | superseded by DEC-NNN
kind: decision # architecture exactly when all three adr-test answers are true
adr-test:
  hard-to-reverse: false
  surprising: false
  real-trade-off: true
from: SPEC-010#30 # a row (IDEA-NNN#NN, SPEC-NNN#NN), an idea or spec (IDEA-NNN, SPEC-NNN), or user
evidence: [RES-317] # the RES files this decision rests on
decided: 2026-12-03 by Peter
---
# DEC-217: A project install has its switch in the shared project settings, and the mod stays off where the font is not set up

DEC-215 left open which file holds the switch of the statusline for a project install. The project settings file `.claude/settings.json` is shared in git, so a switch there turns the statusline on for each person who clones the repo and has Brain, also for a person with no statusline font, who then sees wrong glyphs. The local settings file is for one person. Peter decided on 2026-12-03, in the question dialog, in his own words:

"in '.claude/settings.json' in the project - the mod could do a check when it starts and if it can't be found either provide a warning to the agent on session start and if the font can't be found act as if the statusline is not enabled, even if it is or something - tell the user to run the brain-setup where it would get installed or something"

What is decided:

1. For a project install the setup writes the switch into `.claude/settings.json` of the project.
2. The mod checks at its start that the statusline font is set up on this Mac.
3. Where it is not, the mod acts as if the statusline is off, also while the switch is `on`.
4. In that case the session start gives one warning: the statusline is on for this project, its font is not set up here, and `/setup-brain` sets it up.

Peter left the details open ("or something"). The spec change chooses them as agent's choices: how the mod finds that the font is set up, where the warning shows, and how often.

## Considered Options
- The switch in `.claude/settings.local.json`, for one person. Not chosen by Peter: the switch follows the scope of the plugin, and the font check covers a person with no font.

## Consequences
- Closes the open point of DEC-215 on the two files.
- A person who clones a repo with the switch `on` and has Brain gets no wrong glyphs. They get the warning and the offer of the setup.
- The setup for such a person has no switch to write: it sets up the font, the terminal config and the key.
- The mod has one more gate, and the session start has one more line in that one case.
