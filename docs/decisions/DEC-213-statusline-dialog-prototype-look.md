---
id: DEC-213
status: accepted # proposed | accepted | superseded by DEC-NNN
kind: decision # architecture exactly when all three adr-test answers are true
adr-test:
  hard-to-reverse: false
  surprising: false
  real-trade-off: false
from: SPEC-010#73 # a row (IDEA-NNN#NN, SPEC-NNN#NN), an idea or spec (IDEA-NNN, SPEC-NNN), or user
evidence: [RES-310] # the RES files this decision rests on
decided: 2026-12-03 by Peter
---
# DEC-213: The last prototype of the new dialog is right, and its values stand

DEC-209 left four things that Peter had not seen in a real window: the wheel by rows, the animation of the focus, EFFORT beside FAST MODE in a low window, and the dialog that overflows in a low window. The throwaway prototype got the last two on 2026-12-03 (`session-8/dialog-scroll-proto/` of the scratch folder; `session-8/P73-result.md`). Peter looked at it the same day in three Ghostty windows, at 44, 30 and 60 rows, with the list of the agent's choices and of what can look wrong in front of him. His answer in the question dialog: "It is right". In the chat: "i've checked all 3 and they all work perfectly".

So the prototype is the base of the spec change, and these values of the agent stand as he saw them:

1. The wheel moves the body 2 rows for each tick.
2. The animation moves the body 1 row each 30 ms.
3. The marks are a dim "↑" and "↓" at the right edge of the first and the last body row.
4. Down on EFFORT moves the focus to the right, to FAST MODE, as the key rule of the build does today. A disabled FAST MODE keeps its place in the pair.
5. The minimum height is the full header, the full footer and the tallest control: 14 rows for the Model dialog and 12 rows for the Directory dialog.
6. In a low window, while the dialog is taller than the band, the wheel moves the window of Claude Code and not the body. Up and Down still move the focus and the body. The dialog opens with its header and the first body rows, as the window of 30 rows showed it.
7. Where the dialog is exactly as tall as the band (a window of 42 or 43 rows for the Model dialog), the wheel does nothing.

## Consequences
- The first acceptance criterion of task 73 is met. The spec change takes these values as decided, not as open choices of the agent.
- Not shown in the prototype, and so not decided here: the Model dialog with no `fast` row, a window below about 68 columns, and a window with an odd count of rows.
