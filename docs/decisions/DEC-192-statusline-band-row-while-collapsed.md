---
id: DEC-192
status: accepted # proposed | accepted | superseded by DEC-NNN
kind: decision # architecture exactly when all three adr-test answers are true
adr-test:
  hard-to-reverse: false
  surprising: true
  real-trade-off: true
from: SPEC-010 # a row (IDEA-NNN#NN, SPEC-NNN#NN), an idea or spec (IDEA-NNN, SPEC-NNN), or user
evidence: [RES-306] # the RES files this decision rests on
decided: 2026-12-02 by Peter
---
# DEC-192: While the focus is on, the mod gives a collapsed band one row, so that the band can expand

RES-306 shows that after one collapse of the band a person cannot expand it again in that session, because Claude Code lets its key and its row "plugin panel hidden" act only while a mod gives a tree for the band, and the mod gives none after it closes the dialog (DEC-183). Peter decided in the question dialog on 2026-12-02 ("Row while focus is on"): while the keyboard focus is on and the band is collapsed, the band hook of the mod gives one row, so Claude Code shows its row and the key or a click expands the band. With the focus off the mod gives no tree, and no row shows.

## Considered Options
- The row for as long as the band is collapsed, also with the focus off. Rejected: one more row stays on the screen after each collapse.
- As the prototype: each dialog opens in the pane to the end of the session, named as a known limit. Rejected: one key press by accident changes each later dialog of the session.

## Consequences
- The rules of DEC-183 stay: a collapse closes the dialog as Esc does, and while the band is collapsed, Enter opens the dialog in the pane.
- The row of the mod is not on the screen while the band is collapsed. The row that shows is a row of Claude Code, so the golden states of DEC-185 do not change, and the replay keeps its band collapsed as the golden runs do.
- This is a named difference from the prototype of DEC-185 in a real session: after the second Ctrl+X Ctrl+A of the golden key sequence, the dialog opens in the band, not in the pane.
