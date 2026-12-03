---
id: DEC-196
status: accepted # proposed | accepted | superseded by DEC-NNN
kind: decision # architecture exactly when all three adr-test answers are true
adr-test:
  hard-to-reverse: false
  surprising: false
  real-trade-off: true
from: SPEC-010 # a row (IDEA-NNN#NN, SPEC-NNN#NN), an idea or spec (IDEA-NNN, SPEC-NNN), or user
evidence: [RES-307, RES-308] # the RES files this decision rests on
decided: 2026-12-02 by Peter
---
# DEC-196: The store keeps the account data and the pull request number of each working tree

DEC-195 gives each value of the statusline UI a state atom, and it lets the store fill an atom at a session start for a value that must stay over sessions. Peter decided in the question dialog on 2026-12-02 ("Yes, those two") which values get a copy in the store: the account data, for all projects, and the pull request number, one entry for each working tree. Each other value is an atom with no copy in the store.

## Considered Options
- Only the account data. Not taken: a new session in a working tree then shows the pull request number only after its first read.
- A copy in the store for a value that Claude Code owns, such as the model, the effort level, fast mode and the directory. Not taken: a new session has its own values and fills their atoms from Claude Code at its start, so a copy from an older session is not needed and would be wrong (RES-307).

## Consequences
- The account data moves from the shared file of SPEC-010 R6.5 into the store. The versioned write of the store is the guard when two sessions write at the same time. The rates of the requests do not change (DEC-156).
- The store is one file of the plugin for each project and each working tree (RES-307). So the entry of a pull request number has the root of its working tree as its key.
- The git facts get no copy: a read takes 4 to 13 ms (RES-308).
- Which events write each atom and each store value is not a decision of its own: Peter said on 2026-12-02 that the research answers it ("you should use those research references or any decisions that were made based on them that answer this question"). SPEC-010 R16 takes the events of each value from RES-307 and RES-308, the effort level among them.
