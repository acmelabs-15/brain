---
id: DEC-148
status: accepted # proposed | accepted | superseded by DEC-NNN
kind: decision # architecture exactly when all three adr-test answers are true
adr-test:
  hard-to-reverse: false
  surprising: false
  real-trade-off: true
from: IDEA-022#44 # a row (IDEA-NNN#NN, SPEC-NNN#NN), an idea or spec (IDEA-NNN, SPEC-NNN), or user
evidence: [RES-269, RES-274] # the RES files this decision rests on
decided: 2026-12-01 by Peter
---
# DEC-148: The statusline setup supports Ghostty, kitty and iTerm2

The statusline needs a terminal that can map a range of character codes to the statusline font, and only Ghostty, kitty and iTerm2 can do that (RES-269, DEC-131). Each look test so far was for Ghostty, which Peter uses. Peter decided on 2026-12-01 that the setup of the first version supports the three terminals; his answer to the question with three options was "option 2", which was "Ghostty, kitty and iTerm2". In the same answer he asked if the standard terminal of macOS can be supported too; IDEA-022#60 decides that.

## Considered Options
- Ghostty only. This was the agent's recommendation: it is the one terminal where the look is tested. Not chosen by Peter.
- Ghostty with the setup, and config lines in the docs for kitty and iTerm2, marked as not tested. Not chosen.

## Consequences
- DEC-160 adds Apple Terminal as a fourth terminal of the first version, with one full font.
- The font build and the config lines need tests in kitty and in iTerm2. How these two terminals size and place a mapped font is not verified (RES-274), and the build of today is fitted to Ghostty: font size 16 and one config line that moves the baseline.
- kitty maps with `symbol_map` in its config file. iTerm2 maps with "Special Exceptions" in the text settings of a profile, which needs the non-ASCII font option; the setup step for iTerm2 is not a line in a config file (RES-269).
- Peter cannot check the look in kitty and iTerm2 from his daily use. The plan has a checkpoint where he looks at the pills in each of the three terminals.
- The first release comes later than a release for Ghostty only.
- In each other terminal the setup does not enable the statusline (DEC-131).
- Changed by DEC-210 on 2026-12-03: kitty is not supported. The supported terminals are Ghostty and iTerm2. DEC-211 removes the kitty lines of the config writer.
