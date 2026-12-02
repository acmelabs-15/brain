---
id: DEC-136
status: accepted # proposed | accepted | superseded by DEC-NNN
kind: architecture # architecture exactly when all three adr-test answers are true
adr-test:
  hard-to-reverse: true
  surprising: true
  real-trade-off: true
from: IDEA-022#32 # a row (IDEA-NNN#NN, SPEC-NNN#NN), an idea or spec (IDEA-NNN, SPEC-NNN), or user
evidence: [RES-269, RES-274] # the RES files this decision rests on
decided: 2026-12-01 by Peter
---
# DEC-136: A custom icon is a Nerd Font name, built into the statusline font

## Context
A user can set the icon of each pill and of each segment (DEC-135). The icons of today are not drawn from the terminal font. The build script copies them into the statusline font and makes each one as high as a capital letter (DEC-124). A Nerd Font icon that the mod draws direct comes from the terminal font, and Ghostty sizes it by its own rule, so it is smaller (RES-269). A mod cannot change a font.

## Decision
Peter decided on 2026-12-01:

- The value of an icon option is the name of the icon in the Nerd Fonts cheat sheet. His words: "simply allow them to use the name of the icon as they are defined by the nerd font in the cheat sheet like "nf-dev-git_compare"".
- Each custom icon is as high as the capital F, with the exception that the build script of today already has. His words: "they should all be rendered to be the same height as teh capital F - UNLESS they would take up more then a single space in which case use whatever logic the current script does to handle them".
- The repo pill has one icon option for each state of the working tree, so the state stays visible: "One option for each state".

Only the font build can make an icon as high as a capital letter. So the build script reads the icon options and puts each named icon into the statusline font.

## Alternatives
- The mod draws the named icon direct from the terminal font. Rejected by the height rule: the icon is smaller than the built icons.
- A fixed list of built icons. Rejected: Peter wants each name of the cheat sheet.
- No icon option for the repo pill. This was the agent's recommendation, because 9 options are a high cost. Peter chose the 9 options.
- One icon option for the repo pill that takes the place of each state icon. Rejected: a custom icon then hides a rebase or a merge that is not finished.

## Consequences
- DEC-165 changes one point of this record: the repo pill has 8 icon options. The main branch has one option, and its default `host` shows the GitHub logo for a GitHub project and the git logo for a project on another host.
- DEC-159 changes three points of this record: the build puts each icon of the Nerd Font into the statusline font and does not read the icon options; the mod needs the name list; a changed icon needs no setup and no new window.
- A changed icon shows only after the user runs the setup again and opens a new terminal window: the font build, a new line in the terminal config, a new window (the notes of IDEA-022 on Ghostty).
- The build script needs the name list of Nerd Fonts (`glyphnames.json`, MIT) to find the code of a name. Where the setup gets the list is for the spec. The mod needs no name list: it draws the place in the statusline font that the build gave to each pill.
- The rule for a wide icon is the rule of `build-font.py`: one scale for both axes, the smaller of cap height / icon height and 1700 units / icon width (RES-274). Three of the 11 icons of today are lower than the capital F by this rule. Peter accepts that, so this point of DEC-124 is settled.
- The 9 states of the repo pill are: the main branch of a GitHub project, the main branch of another project, a branch, a linked worktree (default `nf-cod-worktree_small`, DEC-122), a detached HEAD, and a merge, a rebase, a bisect and a cherry-pick or revert that is not finished. The default of each is the icon of today.
- For the spec: what the mod shows for an icon name that the font does not hold yet, and for a name that the name list does not have.
