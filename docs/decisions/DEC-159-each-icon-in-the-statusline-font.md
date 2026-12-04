---
id: DEC-159
status: accepted # proposed | accepted | superseded by DEC-NNN
kind: architecture # architecture exactly when all three adr-test answers are true
adr-test:
  hard-to-reverse: true
  surprising: true
  real-trade-off: true
from: IDEA-022#68 # a row (IDEA-NNN#NN, SPEC-NNN#NN), an idea or spec (IDEA-NNN, SPEC-NNN), or user
evidence: [RES-291, RES-274] # the RES files this decision rests on
decided: 2026-12-01 by Peter
---
# DEC-159: Each icon of the Nerd Font is in the statusline font, and Brain ships the name list

## Context
A custom icon is a Nerd Font name, and the font build makes each icon as high as a capital letter (DEC-136). By DEC-136 the build put only the named icons into the statusline font, so a changed icon option needed the setup again and a new terminal window. Peter asked: "why are we not simply building all of the icons into teh font?" A proof on Bun built a font with a scaled copy of each icon: 10616 copies, a file of 2.2 MB, in 0.24 seconds (RES-291, part B2).

## Decision
Peter decided on 2026-12-01, in two answers.

1. The font build puts a scaled copy of each icon of the Nerd Font into the statusline font. A changed icon option shows at the next draw, with no build and no new window.
2. The mod turns an icon name into a code with the name list of Nerd Fonts. Brain ships that list as a file of the plugin, with the copyright and permission notice of Nerd Fonts.

## Reasons
- The user changes an icon in `settings.json` and sees it at once.
- The font changes only at a setup or with a Brain update, which makes one fixed font name possible (DEC-158).
- With a shipped list the setup needs no network for it, each machine has the same table, and the repo tests can check each name.

## Alternatives
- Only the named icons in the font, as DEC-136 said. Rejected: each changed icon needs a build and a new window.
- The setup downloads the name list of the release of the person's font. Not chosen: a network step at setup, and no custom icon when it fails.
- The build reads the names from the Nerd Font file. Not chosen: the file holds one name for each icon, so 378 names of the cheat sheet do not work, and 2 default icons of today use such a name (`fa-check_circle`, `custom-folder_git`).
- The look test of RES-291, part B5, before the decision. Peter did not ask for it.

## Consequences
- This changes DEC-136 in three points: the build does not read the icon options, the mod needs the name list, and a changed icon needs no setup and no new window. The other points of DEC-136 stay: the value is a name of the cheat sheet, the height rule, and the 9 icon options of the repo pill.
- The font file is about 2.2 MB; the font of today has 10 KB.
- 82% of the copies are as high as a capital letter. 18% are lower, because the rule of DEC-136 limits the width; the rule also makes 25 small icons as large as the other icons of their set (RES-291, part B2).
- The table is about 250 KB as a file. A mod can read a file of its plugin up to 4 MiB with `$.fs.read`, and it can import a `.ts` module; that Claude Code loads a module of that size is not verified (RES-291, part B3). The spec chooses the form after one test with `claude plugin validate`.
- Each Brain user gets the file, also a user with no statusline. A name of a newer Nerd Fonts release needs a Brain release.
- The name list is of one Nerd Fonts release, and the font of a person can be of a different one from 3.5.0 (DEC-124). The spec says what the mod draws for a name that the list does not hold, and for a code that the font of the person does not hold.
- The spec sets the rule that gives each copy its code. The rule of the proof, `0x100000 + (C & 0xFFFF)`, puts copies on the codes of the 11 icons of today (U+100010 to U+10001A), and it breaks if the `md` set grows by 2314 icons (RES-291, parts B2 and B3).
- The terminal config maps one range, U+100000 to U+10FFFF, to the statusline font. The size of the range costs nothing in Ghostty, kitty and iTerm2 (RES-291, part B4).
- The look of the copies in a terminal is not verified. Peter looks at the icons at the first font build (DEC-154).
