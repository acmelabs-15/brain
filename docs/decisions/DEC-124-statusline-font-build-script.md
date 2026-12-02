---
id: DEC-124
status: accepted # proposed | accepted | superseded by DEC-NNN
kind: architecture # architecture exactly when all three adr-test answers are true
adr-test:
  hard-to-reverse: true
  surprising: true
  real-trade-off: true
from: IDEA-022#07 # a row (IDEA-NNN#NN, SPEC-NNN#NN), an idea or spec (IDEA-NNN, SPEC-NNN), or user
evidence: [RES-269, RES-270] # the RES files this decision rests on
decided: 2026-12-01 by Peter
---
# DEC-124: The plugin ships the font's build script, not the font

## Context
The look of the statusline needs glyphs that no normal font has: the round caps and dividers of a pill, the bar pieces, the progress ring, and icons as high as a capital letter. On Peter's machine a font, "Statusline Bar 18", holds them, and Ghostty maps code ranges to it. A Python script builds that font. The font is a changed copy of Google Sans Code Nerd Font under the Open Font License, with icons from four icon sets and with the GitHub and git logos (RES-269).

## Decision
Peter decided on 2026-12-01: the plugin ships the build script and a setup step that builds the font on the person's machine. The plugin does not ship the font file. His conditions:

- The build uses Google Sans Code Nerd Font as its source.
- The build script itself makes the pill segments with round corners, the horizontal progress bar and the progress ring.
- An icon, when it is drawn, is as high as the capital F of "Fable".
- The space above the icons, the text and each other content of a pill equals the space below it.
- Bun in place of Python where that is possible.

## Reasons
- Brain then distributes no glyph and no trademark logo. It needs no license notice for the font and no legal review (RES-269).
- Peter's own terminal keeps the look that it has today.

## Alternatives
- Ship the font file and the build script. Rejected: seven license notices, a font file that cannot be under Brain's MIT license, two trademark logos distributed by Brain, and one license point that needs a legal review (RES-269).
- Ship nothing. Rejected: no other person can get the look, and a new machine needs the build by hand.

## Consequences
- The person needs Google Sans Code Nerd Font, of a Nerd Fonts release from 3.5.0, on the machine (the worktree icon of DEC-122 is in no older release). Where the setup step gets it is open.
- The script of today starts from a source font that is not in its folder. The new script starts from the Nerd Font (RES-269).
- The script of today is Python with fontTools. IDEA-022#18 finds out if Bun can do the build.
- Only Ghostty, kitty and iTerm2 can map code ranges to a font. Each other terminal, and each terminal with no built font, needs a look without the font (IDEA-022#17).
- Peter is not sure if a skill for the person's agent must explain and do the setup. IDEA-022#19 decides how a person sets the statusline up.
