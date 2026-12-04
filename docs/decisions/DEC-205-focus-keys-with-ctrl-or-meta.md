---
id: DEC-205
status: accepted # proposed | accepted | superseded by DEC-NNN
kind: decision # architecture exactly when all three adr-test answers are true
adr-test:
  hard-to-reverse: false
  surprising: false
  real-trade-off: true
from: SPEC-010#56 # a row (IDEA-NNN#NN, SPEC-NNN#NN), an idea or spec (IDEA-NNN, SPEC-NNN), or user
evidence: [RES-301] # the RES files this decision rests on
decided: 2026-12-03 by Peter
---
# DEC-205: A key with Ctrl or Meta is not a key of the focused pill

While the statusline has the keyboard focus, `f` on the model pill turns fast mode on or off, and `t` on the directory pill turns the cut of the name on or off. The mod and the prototype read only the letter of a key, so Ctrl+F acts as `f` and Ctrl+T acts as `t` (RES-301: Ctrl+F arrives as the key `f` with `ctrl`). Fast mode costs usage credits. Peter decided at checkpoint 56, in the question dialog on 2026-12-03 ("option 1"): only the plain key acts. A key with Ctrl or Meta is treated as each other key: it ends the focus and goes to Claude Code.

## Considered Options
- Keep it as the prototype has it. Rejected: a person who presses Ctrl+F means another thing than `f`, and a wrong fast mode change costs money.

## Consequences
- The chord Ctrl+X S that starts and ends the focus stays as it is; it is the command of the key binding, not a key of a pill.
- This is a named difference from the prototype of DEC-185. A golden state that holds a key with Ctrl or Meta, if one exists, is a named exception of the replay.
