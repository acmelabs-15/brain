---
id: DEC-186
status: accepted # proposed | accepted | superseded by DEC-NNN
kind: decision # architecture exactly when all three adr-test answers are true
adr-test:
  hard-to-reverse: false
  surprising: false
  real-trade-off: true
from: IDEA-022#91 # a row (IDEA-NNN#NN, SPEC-NNN#NN), an idea or spec (IDEA-NNN, SPEC-NNN), or user
evidence: [RES-299, RES-301, RES-302, RES-303] # the RES files this decision rests on
decided: 2026-12-02 by Peter
---
# DEC-186: The directory pill takes the focus and opens the Directory dialog

Peter settled the directory pill in the keyboard focus prototype and approved its final version 5.0 on 2026-12-02 ("everything looks good - go ahead"); DEC-185 makes that version the reference. The exact look, keys and conditions are in RES-303, part "Final reference (version 5.0)".

- Ctrl+X S focuses the statusline (the setup writes the binding); the directory pill is a focus stop, and the other pills go dim.
- Its hints: `enter` open, `c` copy, `t` truncate (only while the name is cut), `esc` close, `ctrl+x s` toggle.
- Enter opens the one dialog of the pill, "Directory": Open in Finder, Open in Cursor, Copy path. Enter applies the choice with no confirmation, closes the dialog and gives the prompt the focus again.
- The actions: `$.process.run` of `open` (macOS) or `xdg-open` (Linux), `open -a Cursor`, `$.ui.copy` (RES-299, RES-302). `t` turns the fixed cut of DEC-178 on and off for this session only.

Rejected: a click on the name (no click reaches the `StatusLine` site, RES-299), a show dialog and other dialogs for this pill (Peter, after version 4.21).

Changed by DEC-194 on 2026-12-02: for a directory whose name has an ending, such as `tool.app` or `example.com`, Open in Finder runs `open -R`. That call shows the directory selected in its parent folder and does not open it.

Changed by DEC-195 on 2026-12-02: the cut that the key `t` sets stays through `/clear` and ends with the process (SPEC-010 R16.5, the agent's choice 83).
