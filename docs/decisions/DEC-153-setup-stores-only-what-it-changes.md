---
id: DEC-153
status: accepted # proposed | accepted | superseded by DEC-NNN
kind: decision # architecture exactly when all three adr-test answers are true
adr-test:
  hard-to-reverse: false
  surprising: false
  real-trade-off: true
from: IDEA-022#53 # a row (IDEA-NNN#NN, SPEC-NNN#NN), an idea or spec (IDEA-NNN, SPEC-NNN), or user
evidence: [RES-280] # the RES files this decision rests on
decided: 2026-12-01 by Peter
---
# DEC-153: The statusline setup stores only the options that it changes

The options dialog of Claude Code opens at an enable of the plugin while an option has no stored value, and a setup can stop that only if it stores a value for each option (RES-280). Peter decided on 2026-12-01 that the setup stores only what it changes: the switch that enables the statusline, and no default. Each default then stays live, so a later Brain release that changes a default reaches each person, and `settings.json` stays short.

## Considered Options
- The setup stores the default of each of the about 80 options, so that no dialog opens at a later enable. Rejected: about 80 lines in `settings.json`, and a stored value wins over a later default of the plugin (RES-280).

## Consequences
- The dialog opens again when a person disables and enables Brain. That is rare.
- The dialog at an install inside a session opens in each case; no setup can stop it (RES-280).
- A person who presses `Save` in the dialog stores the default of each pick. The docs say that `Esc` keeps each default live.
- When the setup turns the statusline off again, or puts a person's old `statusLine` command back (DEC-128), it changes the same one switch.
- Changed by DEC-215 on 2026-12-03: the setup writes the switch to the settings of the scope where the plugin is installed, and the mod reads the options of the project settings and of the local settings itself.
