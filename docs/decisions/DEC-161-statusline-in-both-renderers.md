---
id: DEC-161
status: accepted # proposed | accepted | superseded by DEC-NNN
kind: decision # architecture exactly when all three adr-test answers are true
adr-test:
  hard-to-reverse: false
  surprising: false
  real-trade-off: true
from: IDEA-022#51 # a row (IDEA-NNN#NN, SPEC-NNN#NN), an idea or spec (IDEA-NNN, SPEC-NNN), or user
evidence: [RES-289, RES-279] # the RES files this decision rests on
decided: 2026-12-01 by Peter
---
# DEC-161: The statusline draws in both renderers, and not in screen reader mode

## Context
Claude Code has two renderers: fullscreen rendering, which Peter uses, and the classic renderer, which prints the transcript into the scrollback of the terminal. Each test before RES-289 ran in fullscreen rendering. A person who used Claude Code before May 6, 2026 and did not change the setting has the classic renderer, and so has the first start of a new config folder (RES-289, part 1). Screen reader mode always uses the classic renderer, and Claude Code makes the statusline flat text there, with no colors and no layout (RES-289, part 3).

## Decision
Peter decided on 2026-12-01, in two answers.

1. The first version supports the two renderers. The statusline draws in the classic renderer by the same rules as in fullscreen rendering.
2. In screen reader mode the mod draws no statusline.

## Reasons
- In 22 test sessions the classic renderer drew the same cells, shapes and 24-bit colors as fullscreen rendering, and a repaint each second wrote only the changed cells (RES-289).
- The mod needs no second rule: DEC-140 chooses the layout from `maxRows`, and that holds in the two renderers.
- Without the classic renderer, a person who has it gets no statusline after the setup.
- The ring, the bar and the icons are special characters that a screen reader cannot read as words, and the pills repaint each second. The statusline is a visual tool that needs the font (DEC-131), and the same figures are in `/usage` and `/context`.

## Considered Options
- Fullscreen rendering only: the mod draws nothing in the classic renderer, and the setup tells the person to turn fullscreen rendering on. Rejected.
- One line of plain words and figures in screen reader mode. Rejected: a second layout to build and test, and a line that a screen reader can read again at each change.
- No special rule in screen reader mode. Rejected: the screen reader gets characters that it cannot read.

## Consequences
- The terminal heights in the table of DEC-140 are true for fullscreen rendering only. The classic renderer permits 5 rows from a terminal height of 12, so the full layout shows from a height of 11, one pill row and the empty row at 9 to 10, one pill row at 8, and nothing at 7 and less. These heights are derived from the measured limits; no run drew the real layout there (RES-289).
- In the classic renderer a notification of Claude Code moves to a row of its own under the hint line, because the pill row is full. In verbose mode the token counter takes that row for the whole session (RES-289).
- The screen test of DEC-155 runs in the two renderers.
- Not verified: the look in a real Ghostty window with the classic renderer, the repaint in a terminal with no synchronized output and in tmux, and the site in the classic renderer while a model turn runs (RES-289, part 4). Peter looks one time at a classic session in Ghostty, at a checkpoint of the plan.
- The mod reads screen reader mode from `isScreenReader` of `$.session.info()`. The type file of 2.1.334 names it; no test read it. The plan has a test for it.
- The session-end note of DEC-143 does not depend on the drawing. It is sent in screen reader mode too, while the statusline option and the switch of the note are on (DEC-145).
