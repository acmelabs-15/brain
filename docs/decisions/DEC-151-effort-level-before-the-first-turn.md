---
id: DEC-151
status: accepted # proposed | accepted | superseded by DEC-NNN
kind: decision # architecture exactly when all three adr-test answers are true
adr-test:
  hard-to-reverse: false
  surprising: false
  real-trade-off: true
from: IDEA-022#42 # a row (IDEA-NNN#NN, SPEC-NNN#NN), an idea or spec (IDEA-NNN, SPEC-NNN), or user
evidence: [RES-272] # the RES files this decision rests on
decided: 2026-12-01 by Peter
---
# DEC-151: Before the first turn, the effort level comes from a chain of sources

The model pill shows the effort level of the model. From the first model request Claude Code gives a mod that value in the typed event `turn.step`; before the first turn a mod can only read it from the display text of the `Welcome` site or from the saved setting (RES-272, DEC-123). Peter decided on 2026-12-01 that the mod uses a chain before the first turn: the display text when the mod can read it; if not, the saved setting; if that is absent, the model pill shows no effort segment until the first turn. The pill then looks as today in almost each session, and it never shows a guess.

## Considered Options
- No effort segment before the first turn at all. Rejected: each new session then starts with a model pill that has no effort level, which is not the look of today.

## Consequences
- From the first turn the typed value wins over each other source.
- Before the first turn the value can be wrong in a rare case, when the saved setting is not what the session uses.
- A later Claude Code version can change the words of the display text. The mod must check the text against a strict pattern and go to the next source when it does not match. The spec names the tested version (DEC-147).
- Changed by DEC-187 on 2026-12-02: with no Welcome text and no saved level, the effort segment shows `medium`, the default of each model.
- Changed by DEC-195 on 2026-12-02: from the first turn the newer of two notes gives the effort level: the last `turn.step` of the main conversation, or the last text of the live `Welcome` site. The chain gets the variable `CLAUDE_CODE_EFFORT_LEVEL` before the saved setting (SPEC-010 R2.3 and R16.9).
