---
id: DEC-209
status: accepted # proposed | accepted | superseded by DEC-NNN
kind: decision # architecture exactly when all three adr-test answers are true
adr-test:
  hard-to-reverse: false
  surprising: false
  real-trade-off: true
from: SPEC-010#56 # a row (IDEA-NNN#NN, SPEC-NNN#NN), an idea or spec (IDEA-NNN, SPEC-NNN), or user
evidence: [RES-310] # the RES files this decision rests on
decided: 2026-12-03 by Peter
---
# DEC-209: A dialog in the band always has its full form, with a body that scrolls

A dialog of the statusline takes the first form that fits the band, the roomiest first (SPEC-010 R15.5, DEC-183). In a window of 44 rows only the smallest form fits, one row for each control. At checkpoint 56 Peter called that form wrong for the single select, the multi select and the segment control. The frozen prototype has the same forms, so this is a change of the reference of DEC-185. Peter decided the new dialog on 2026-12-03, in the question dialog and in the chat, after RES-310 and four looks at a throwaway prototype (`session-7/dialog-scroll-proto/` of the scratch folder). His first words: "the dialog overlay always renders full ... I want the dialog overlay to have a fixed header/footer (header is title and description text, footer is hints) and then the body is a virtual scroll window".

What he decided:

1. **The full form always.** A dialog in the band has the panel, the title, the segment controls with their outline and the item boxes at each window height. The small forms go.
2. **A fixed header and a fixed footer.** The header is the title and the description. The footer is the hint row. The body between them is a window over the controls.
3. **The body fills each row.** A control or an item that does not fit whole shows in part, cut at a row edge ("you should be able to see part of the option under this one").
4. **The wheel scrolls by rows.** One tick moves the body by a few rows and does not change the focused control ("Scroll by rows").
5. **Up and Down focus, and the body scrolls to the focus with an animation**, row by row, only as far as needed to show the focused control or the chosen item whole ("scroll wheel by rows, focus by animate"). A second key moves the focus at once. With reduced motion the body jumps.
6. **The wheel works under the pointer.** Claude Code sends the wheel to a mod only while the tree is taller than the band, and it then draws its own row "n more" (RES-310; 16 ways to avoid the row were tested, and none works). So the dialog is taller than the band only while the pointer is over it, and the row shows only then ("Wheel under the pointer").
7. **The marks of the mod at the right edge of the body** say that rows are above or below ("arrows to the right of the body are enough").
8. **The Model dialog has EFFORT beside FAST MODE at each window height**, as in a window of 60 rows. The layout with the three controls one under the other goes.
9. **A minimum height.** The dialog is never smaller than its full header, its full footer and one control, 14 rows. In a lower window the dialog is taller than the band: Claude Code cuts it at the bottom and shows its row "n more" ("Minimum height, then overflow").
10. **The design is for fullscreen rendering only** ("Design for fullscreen only"). The classic renderer and the pane keep what they have (DEC-204).

## Considered Options
- Keep the small forms. Rejected: Peter called the one-row form wrong.
- The body moves by whole controls or items only. Rejected: the rows that are left stay empty, and the Model dialog snaps from control to control.
- The wheel with the row "n more" of Claude Code all the time, or no wheel. Rejected for the wheel under the pointer.
- In a low window: a smaller header and footer, the pane, no dialog, or no focus. Rejected for the minimum height.

## Consequences
- The build comes after checkpoint 56 and before checkpoint 30, with a change of SPEC-010 R15.5 and its neighbors, its own tasks and its own look ("After 56, before your switch").
- This is a named change of the reference of DEC-185. Each golden state that shows a small form, or the Model dialog with its controls one under the other, changes; RES-310 counts 29 states for the one-row form alone.
- Each frame of the animation is a draw. The build measures the cost.
- Not seen in a real window yet: the wheel by rows, the animation, and the dialog that overflows in a low window. The prototype shows them before the build.
