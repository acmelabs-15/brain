---
id: DEC-183
status: accepted # proposed | accepted | superseded by DEC-NNN
kind: decision # architecture exactly when all three adr-test answers are true
adr-test:
  hard-to-reverse: false
  surprising: true
  real-trade-off: true
from: IDEA-022#89 # a row (IDEA-NNN#NN, SPEC-NNN#NN), an idea or spec (IDEA-NNN, SPEC-NNN), or user
evidence: [RES-299, RES-301, RES-303] # the RES files this decision rests on
decided: 2026-12-02 by Peter
---
# DEC-183: The statusline dialogs draw in the band above the prompt, with its collapse mark

## Context
Peter wanted the dialogs of the keyboard focus to float above the prompt with no `[-]` mark. RES-303 (version 4.18) shows that in Claude Code 2.1.334 no mod can remove the mark: the band draws it beside each mod tree, and no prop, setting, tier or `AbovePromptList` hook changes that. The floating box is capped at 8 rows and 40 columns. A pane docks at the right in a wide fullscreen window and has its own frame and ✕ mark. A `Placed` row is part of the transcript and scrolls with it.

## Decision
Peter decided on 2026-12-02 to keep the dialogs in the band right above the prompt, with its `[-]` mark ("No, keep the band", after the agent offered a test of a `Placed` dialog in a long conversation and a pane).

## Consequences
- A click on `[-]` or Ctrl+X Ctrl+A collapses the band; the mod then closes the dialog, as Esc does (prototype version 4.18). While the band stays collapsed, a dialog opens in a pane, whose ✕ closes it. A stray click can only close the dialog.
- The mark goes when Claude Code adds a band prop or a site for it; the spec names this as a known limit.
- Rejected: the floating box (too small), a pane as the default (a side panel at Peter's width, a second frame), a `Placed` dialog (untested in a long conversation; scrolls with the transcript).
- Changed by DEC-192 on 2026-12-02: while the keyboard focus is on and the band is collapsed, the band hook of the mod gives one row, so that a person can expand the band again. With the focus off the mod gives no tree.
- Changed by DEC-204 on 2026-12-03: a dialog in the pane keeps the white frame that Claude Code draws around the pane. Peter saw the two outlines and decided to leave them.
- Changed by DEC-209 on 2026-12-03: a dialog in the band does not take a smaller form in a low band. It keeps its full form, with a fixed header and footer and a body that scrolls, and it has a minimum height of 14 rows.
