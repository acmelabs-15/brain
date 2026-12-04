---
id: DEC-193
status: accepted # proposed | accepted | superseded by DEC-NNN
kind: decision # architecture exactly when all three adr-test answers are true
adr-test:
  hard-to-reverse: false
  surprising: false
  real-trade-off: true
from: SPEC-010 # a row (IDEA-NNN#NN, SPEC-NNN#NN), an idea or spec (IDEA-NNN, SPEC-NNN), or user
evidence: [RES-305] # the RES files this decision rests on
decided: 2026-12-02 by Peter
---
# DEC-193: A person can turn fast mode off while the account cannot run it

DEC-190 turns the hint `f`, the key `f` and the FAST MODE control off while the account cannot run fast mode. Fast mode can be on at that time, as in run 2 of RES-305, and the person then cannot turn it off with the mod. Peter decided in the question dialog on 2026-12-02 ("Yes, off can go"): while fast mode is on, the hint `f` shows and the key acts, and the FAST MODE control is not disabled, so a change to off can go. A change to on stays blocked while the account cannot run fast mode. This changes DEC-190 for the direction off only.

## Considered Options
- DEC-190 as it is, for both directions. Rejected: the mod then offers no way out of a setting that cannot work, and off costs nothing.

## Consequences
- The rule for Haiku does not change: the hint `f` does not show on Haiku, and FAST MODE is disabled while Haiku 5.5 is chosen in the dialog.
- The case is short in a real session: Claude Code turns fast mode off itself at the first request that the API refuses (the probe of the checkpoint 56 tools, part F).
- The golden states of DEC-185 have no account data, so the reference test does not change.
