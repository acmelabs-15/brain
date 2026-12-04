---
id: DEC-122
status: accepted # proposed | accepted | superseded by DEC-NNN
kind: decision # architecture exactly when all three adr-test answers are true
adr-test:
  hard-to-reverse: false
  surprising: false
  real-trade-off: true
from: IDEA-022#11 # a row (IDEA-NNN#NN, SPEC-NNN#NN), an idea or spec (IDEA-NNN, SPEC-NNN), or user
evidence: [RES-269] # the RES files this decision rests on
decided: 2026-12-01 by Peter
---
# DEC-122: The worktree icon is nf-cod-worktree_small

The repo pill of the statusline shows an icon for the state of the working tree, and the script uses `nf-custom-folder_git` (U+E5FB) for a linked git worktree. Peter decided on 2026-12-01 that a linked worktree shows `nf-cod-worktree_small` in its place; his words: "the icon I think we should use for when we're in a git worktree is nf-cod-worktree_small". The icon is the Codicons mark for a worktree, at U+EC7D, and the Nerd Font on Peter's machine (release 3.5.1) holds it (RES-269).

## Consequences
- The icon source of the font build must be a Nerd Font of release 3.5.0 or later; an older font has no U+EC7D (RES-269).
- The icon comes from Codicons (CC BY 4.0), the same set as the GitHub logo of the pill.
- Peter has not seen the icon at the height of a capital letter yet. The first font build with it is shown to him; if the look is wrong, a new record supersedes this one.
