---
id: DEC-219
status: accepted # proposed | accepted | superseded by DEC-NNN
kind: decision # architecture exactly when all three adr-test answers are true
adr-test:
  hard-to-reverse: false
  surprising: false
  real-trade-off: true
from: SPEC-010#30 # a row (IDEA-NNN#NN, SPEC-NNN#NN), an idea or spec (IDEA-NNN, SPEC-NNN), or user
evidence: [] # the RES files this decision rests on
decided: 2026-12-03 by Peter
---
# DEC-219: The setup installs the Nerd Font file for iTerm2 when the person does not have it

Peter's look at the statusline in iTerm2 showed a box with "?" at each pill end: the round ends U+E0B4 and U+E0B6 come from the font of the profile, and the font Monaco of a new iTerm2 does not have them. Row 84 of SPEC-010 maps the two codes in the iTerm2 profile to Google Sans Code Nerd Font, the font that the setup needs for the font build. iTerm2 finds a font only when macOS has it installed. A person with no such font gets a download for the build, which the setup did not install, so that person still saw the boxes. Peter decided on 2026-12-03, in the question dialog: the setup installs that one font file itself ("Yes, install it").

## Considered Options
- The last message tells the person to open the file and install it by hand. Not chosen: the statusline looks wrong in iTerm2 until the person does a step that the setup can do.

## Consequences
- For a person who picks iTerm2 and has no Google Sans Code Nerd Font, the setup writes one more file into `~/Library/Fonts`: the `terminal` file of the chosen style. The yes to the statusline covers it (DEC-216), and the last message names the file.
- A person who picks only Ghostty gets no such install: Ghostty draws the round ends itself.
