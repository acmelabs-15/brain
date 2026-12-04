---
id: DEC-129
status: accepted # proposed | accepted | superseded by DEC-NNN
kind: decision # architecture exactly when all three adr-test answers are true
adr-test:
  hard-to-reverse: false
  surprising: false
  real-trade-off: true
from: IDEA-022#16 # a row (IDEA-NNN#NN, SPEC-NNN#NN), an idea or spec (IDEA-NNN, SPEC-NNN), or user
evidence: [RES-273] # the RES files this decision rests on
decided: 2026-12-01 by Peter
---
# DEC-129: The permission mode stays in the hint line

Peter wanted the permission mode (such as auto mode) in the statusline only if it then shows in one place only. A mod can show the mode, but no supported way removes Claude Code's own mode label from the hint line; only a cover hides it, and the cover depends on behavior that Claude Code does not promise (RES-273). Peter decided on 2026-12-01 that the first version of the statusline has no pill for the permission mode: Claude Code draws the mode in the hint line, as it does today.

## Considered Options
- The pill and the cover as one option that is off by default. Rejected: more build and test work, and one more part to check with each Claude Code version.
- The pill and the cover on for each person in fullscreen rendering. Rejected: each person carries the costs of the cover. It works in fullscreen rendering only, the pill for a background task loses its color and its selection mark, the label shows for 0.1 second at each session start, and a new Claude Code version can break it.

## Consequences
- The mod does not hook the `PromptHint` site for the mode and does not read the engine state key `mode` for a pill.
- The statusline loses nothing against Peter's script, which does not show the mode.
- A later version can add the pill when Claude Code gives a supported way to hide its label, such as an option like `hideVimModeIndicator` or a prop of `PromptHint`. A request to Anthropic for that way is a follow-up of RES-273.
- The comment in `~/.claude/statusline.ts` lines 261-263 is out of date; it does not move into the mod.
