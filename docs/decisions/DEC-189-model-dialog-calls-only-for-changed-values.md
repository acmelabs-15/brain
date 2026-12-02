---
id: DEC-189
status: accepted # proposed | accepted | superseded by DEC-NNN
kind: decision # architecture exactly when all three adr-test answers are true
adr-test:
  hard-to-reverse: false
  surprising: false
  real-trade-off: true
from: SPEC-010 # a row (IDEA-NNN#NN, SPEC-NNN#NN), an idea or spec (IDEA-NNN, SPEC-NNN), or user
evidence: [RES-302, RES-303] # the RES files this decision rests on
decided: 2026-12-02 by Peter
---
# DEC-189: The Model dialog makes a call only for a changed value

The frozen focus prototype logged the three calls of the Model dialog (the model, the effort level, fast mode) on each Enter, also for a value that did not change. Peter decided on 2026-12-02, in the question dialog at checkpoint 25 of SPEC-010: Enter makes a call only for a value that differs from the session's value, in the order model, effort level, fast mode. An unchanged value needs no call: the effort call adds one line to the transcript and saves the level as the default of the model, and a model change is saved as the default for new sessions (RES-302).

## Considered Options
- All three calls on each Enter, as the prototype logged them. Rejected: each Enter then adds a transcript line and saves the defaults again, also with no change.

## Consequences
- This confirms the agent's choice 34 of SPEC-010 (R15.7). It is a named difference from the reference of DEC-185: the reference test of R15.11 compares the recorded calls by this rule, not by the prototype's log.
