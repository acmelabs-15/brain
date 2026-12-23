---
id: DEC-224
status: accepted # proposed | accepted | superseded by DEC-NNN
kind: decision # architecture exactly when all three adr-test answers are true
adr-test:
  hard-to-reverse: false
  surprising: false
  real-trade-off: false
from: user # a row (IDEA-NNN#NN, SPEC-NNN#NN), an idea or spec (IDEA-NNN, SPEC-NNN), or user
evidence: [] # the RES files this decision rests on
decided: 2026-12-22 by Peter
---
# DEC-224: The brain plugin is on in this repository

`.claude/settings.json` turns on `brain@acmelabs` beside `marketplace@acmelabs`, names the ACMElabs marketplace, and sets the statusline to `on`. Everyone who works on this repository then uses the released brain, as in the other ACMElabs repositories. This replaces the statement of DEC-223 that the file says nothing about `brain@acmelabs`.

The setting turns the plugin on, but it does not install it. Each person installs it once in the repository with `claude plugin install brain@acmelabs --scope project`. An agent here sees the skills of the released brain, not those of its working tree.

## Considered Options
- Auto-update of the marketplace: Peter keeps it off. A newer brain comes through `/plugin`.
