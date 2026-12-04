---
id: DEC-175
status: accepted # proposed | accepted | superseded by DEC-NNN
kind: decision # architecture exactly when all three adr-test answers are true
adr-test:
  hard-to-reverse: false
  surprising: false
  real-trade-off: true
from: SPEC-010#09 # a row (IDEA-NNN#NN, SPEC-NNN#NN), an idea or spec (IDEA-NNN, SPEC-NNN), or user
evidence: [RES-291] # the RES files this decision rests on
decided: 2026-12-02 by Peter
---
# DEC-175: Checkpoint 09 closes without test A5; the setup asks for a terminal restart after a later build

At checkpoint 09 Peter looked at the font `Brain` in a second Ghostty and confirmed the worktree icon, the center line and the icon copies. SPEC-010 R14 also named test A5 of RES-291 for this checkpoint: does a Ghostty reload or a new window show a font file that a later build replaced under the fixed name of DEC-158? Peter decided on 2026-12-02 that the checkpoint closes without A5, because a restart of the terminal is the sure way (RES-291 A4, way 2) and a later build is rare: only after a Brain update that changes a shape, or a new Nerd Fonts release.

## Consequences
- The setup (task 29) keeps the rule of R11.9 and DEC-158: after the first setup, open a new terminal window; after a later build, restart the terminal, which ends each program in it, a Claude Code session too.
- Whether a reload is enough stays UNVERIFIED. A5 stays ready in the scratch folder for a later run; a pass can then make the restart message softer.
