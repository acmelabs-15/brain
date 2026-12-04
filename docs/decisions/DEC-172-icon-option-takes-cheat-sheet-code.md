---
id: DEC-172
status: accepted # proposed | accepted | superseded by DEC-NNN
kind: decision # architecture exactly when all three adr-test answers are true
adr-test:
  hard-to-reverse: false
  surprising: false
  real-trade-off: true
from: IDEA-022#78 # a row (IDEA-NNN#NN, SPEC-NNN#NN), an idea or spec (IDEA-NNN, SPEC-NNN), or user
evidence: [RES-291] # the RES files this decision rests on
decided: 2026-12-01 by Peter
---
# DEC-172: An icon option takes the cheat-sheet name or code; the copies keep their own codes

During the spec work Peter wrote: "the icon codes should be the same ones used by nerd font so users can use the nerd font cheat sheet search". The font build puts a larger copy of each Nerd Font icon into the statusline font (DEC-159), and the terminal config sends a range of codes to that font. That map holds for each program in the terminal, not only for Claude Code. Peter decided on 2026-12-01 that the copies keep codes of their own, from U+100000 up, and that each icon option takes the name or the code from the Nerd Fonts cheat sheet, such as `nf-dev-git_compare` or `e725`. The mod finds the copy for that name or code.

## Considered Options
- The copies sit on the codes of the Nerd Font. Not chosen: each Nerd Font icon in the terminal then comes from the statusline font, also in the shell prompt and in other tools, and a larger copy of a Powerline shape breaks a prompt theme.
- Own codes and names only, as DEC-159 said. Not chosen: a user cannot use the code that the cheat sheet shows.

## Consequences
- The value list of each icon option in DEC-165 gets one more form: a code of the cheat sheet. The definition of each icon option says so.
- The mod needs a table from the cheat-sheet code to the copy, beside the table from the name. The name list of Nerd Fonts (DEC-159) holds the code of each name, so it gives both.
- The spec sets the form of a code value (hex digits, with or without `U+` or `0x`) and what the mod draws for a code that the list does not hold.
