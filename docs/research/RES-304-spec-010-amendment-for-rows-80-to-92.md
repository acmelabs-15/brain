---
id: RES-304
status: resolved # in-progress | resolved
kind: task
from: IDEA-022#87 # a row (IDEA-NNN#NN, SPEC-NNN#NN), an idea or spec (IDEA-NNN, SPEC-NNN), or user
date: 2026-12-02
outcome: answered
---
# RES-304: SPEC-010 and its plan carry IDEA-022 rows 80 to 92

## Question
Row 87: add the answers of IDEA-022 rows 80 to 92 to SPEC-010 (requirements, choices, success criteria) and to its plan as new tasks, so that the build of SPEC-010 builds them.

## Answer
Done. SPEC-010 now cites DEC-178 to DEC-187 and RES-299 to RES-303. It changes R2.3, R3, R4, R5.3, R9 (85 options), R10, R11, R12, R13 and R14, and adds R15 "Keyboard focus and dialogs". The plan has the new tasks 39 to 56, with checkpoint 56 beside the frozen prototype (DEC-185). Peter chose the placement and the multi select in the question dialog on 2026-12-02.

## Findings
- Placement: Peter chose option B: tasks 39 to 41 before checkpoint 25; the focus tasks 42 to 56 after checkpoint 25 and before checkpoint 30. Critical path, 17 rows: 39, 40, 25, 42, 43, 44, 45, 50, 51, 52, 53, 56, 30, 33, 34, 37, 38. Source: Peter's answer "B: focus between 25 and 30"; specs/SPEC-010-statusline/tasks/plan.md, checked 2026-12-02.
- Multi select: Peter reversed the agent's choice 43 ("Build both now"). Task 44 builds `Select` with its single and its multi form; the multi form takes its look and keys from RES-303 version 4.21. Source: Peter's answer; specs/SPEC-010-statusline/spec.md R15.8, checked 2026-12-02.
- The spec names 20 new choices of the agent (25 to 44) for Peter's check, and the conflicts between records that the draft found and settled: the `t` hint rule (choice 31), the golden captures made before the fixed cuts (choice 35), no glyph outlines in the repo (choice 36, DEC-124), the call form of `$.ui.copy`, and the Model calls only for changed values (choice 34). Source: specs/SPEC-010-statusline/spec.md, part "Choices of the agent", checked 2026-12-02.

## Follow-ups
- The golden data of DEC-185 is about 9.5 MB as run-length data; task 42 asks Peter when it is above 5 MB.
- The `ui.key` hook can add a validator warning; task 48 checks it first.

## Next action
None. The build continues from the plan's frontier.
