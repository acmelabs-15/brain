---
id: DEC-152
status: accepted # proposed | accepted | superseded by DEC-NNN
kind: decision # architecture exactly when all three adr-test answers are true
adr-test:
  hard-to-reverse: false
  surprising: false
  real-trade-off: true
from: IDEA-022#54 # a row (IDEA-NNN#NN, SPEC-NNN#NN), an idea or spec (IDEA-NNN, SPEC-NNN), or user
evidence: [RES-280, RES-290] # the RES files this decision rests on
decided: 2026-12-01 by Peter
---
# DEC-152: The /config menu hides the detail rows of the statusline, and one switch shows them

Each of the about 80 statusline options is declared (DEC-142), so the `/config` menu of Claude Code gets about 80 rows for them, after its own 43 rows. A mod can hide rows there with a `config.describe` hook; a hidden option still takes a value from `settings.json` and from `/config <key>=<value>` (RES-280). Peter decided on 2026-12-01 that the mod hides the detail rows, keeps the main switches, and has one more switch that shows all rows again. The main switches are the statusline, the account data, the read of the pull request number and the session-end note.

## Considered Options
- Hide the detail rows with no switch to show them. This was the agent's recommendation. Not chosen: a user then cannot find a detail option in `/config` at all.
- Show each row. Rejected: each Brain user gets a long menu, also a user with no statusline.

## Consequences
- The switch that shows all rows is one more option, a pick with `on` and `off`, off by default (DEC-134). IDEA-022#10 sets its key.
- A hide rule can follow an option while a session runs. The type file says that the answers of `config.describe` are kept until the loaded plugins change or the mod asks for a new answer (RES-280). The test of IDEA-022#65 showed that it works at once: a change of the switch reloads the mod, and the menu shows or hides the rows in less than 0.3 s (RES-290).
- The hide works only in `/config`. The options dialog at an install or an enable still lists each option (RES-280). IDEA-022#53 decides what the setup stores.
- The search of `/config` does not find a hidden row, so the docs list each option.
