---
id: DEC-178
status: accepted # proposed | accepted | superseded by DEC-NNN
kind: decision # architecture exactly when all three adr-test answers are true
adr-test:
  hard-to-reverse: false
  surprising: false
  real-trade-off: true
from: IDEA-022#80 # a row (IDEA-NNN#NN, SPEC-NNN#NN), an idea or spec (IDEA-NNN, SPEC-NNN), or user
evidence: [] # the RES files this decision rests on
decided: 2026-12-02 by Peter
---
# DEC-178: The directory name is cut at 20 cells with an ellipsis, and the width cut stays

## Context
Peter's items 1, 6 and 7 of 2026-12-02 ask for a cut of the directory name at a set length, with "…", an option for the length and a switch for the cut. Until now the mod cut a name only in a row that is too wide (DEC-150), with "...", and the script never cuts a name.

## Decision
Peter decided on 2026-12-02, in four answers in the question dialog:

1. **Both cuts.** The fixed cut always applies at its set length. In a row that is still too wide, the width cut of DEC-150 cuts the name further, down to 8 characters and the mark.
2. **The mark is "…"** (U+2026, one cell) for both cuts. DEC-150 changes its mark from "..." to "…".
3. **The fixed cut is on by default.** Peter chose this against the agent's recommendation of off.
4. **The default length is 20 cells.** The length counts each cell of the shown name, "…" included, so the name never takes more cells than the length.

Agent's choices inside the decision, cheap to change: the keys `statuslineDirectoryCut` (a pick, `on` or `off`, default `on`) and `statuslineDirectoryCutLength` (a number, default 20). Both are detail rows of `/config` (DEC-152).

## Considered Options
- The fixed cut only, with no width cut for the directory name. Rejected: a narrow row loses pills sooner.
- The set length as the shortest form of the width cut. Rejected: a short set length then also limits how far a narrow row can cut.
- "…" for the fixed cut only, or "..." for both. Rejected: a name can show two marks, or the mark takes 3 cells.
- The fixed cut off by default, which keeps the default look of DEC-166. Rejected by Peter.
- 16 or 24 cells as the default length.

## Consequences
- The fixed cut is a new exception to the default look of DEC-166; the default look test (SPEC-010 R13) names it.
- With the mark "…", the width cut of DEC-150 keeps at least 8 characters and "…", 9 cells. A name of 9 cells or fewer is not cut by the width cut (before: 11 characters, from 8 and "...").
- The rule for a length value that makes no sense is the spec's (as R3.5): the agent proposes that a value below 9 takes 9, so the fixed cut never cuts shorter than the width cut.
- Rows 81 and 82 ask the same for the repo name and the branch name. Row 84 adds a click that shows a cut name in full.
- The option count of DEC-165 grows by two.
