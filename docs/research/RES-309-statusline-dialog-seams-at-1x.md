---
id: RES-309
status: resolved # in-progress | resolved
kind: task
from: SPEC-010#56 # a row (IDEA-NNN#NN, SPEC-NNN#NN), an idea or spec (IDEA-NNN, SPEC-NNN), or user
date: 2026-12-03
outcome: answered
---
# RES-309: The thin lines in the dialog shapes on a 1x screen

## Question
At checkpoint 56 Peter saw thin lines in the pink fill of a chosen value and of a chosen item, on his external monitor only. What causes them, does the frozen prototype have them, and which change removes them?

## Answer
Ghostty keeps each plane-16 glyph inside the box of the font face. On a screen that draws at 1x that box is smaller than the pixel cell, so each shape leaves a part of a pixel open at its sides and at its bottom, and the color under the glyph shows there. At 2x the box is larger than the cell, and nothing is open. The frozen prototype has the same lines. A shape on a code that Ghostty does not constrain, with an overlap past the cell edges, closes the gap. No real Ghostty window has shown that change yet.

## Findings
- The screens: the built-in screen of Peter's MacBook draws at 2x; his external monitor (5120 by 1440) draws at 1x. The cell is 19 by 40 pixels at 2x and 10 by 20 pixels at 1x. Source: `SEAM-1x-result.md` in `session-7/` of the scratch folder, probe 1, checked 2026-12-03.
- The lines: in the top row of the chip the two pixels at each cell edge hold the pink at 0.75 to 0.82, and the last pixel row holds it at 0.585. Under the bottom row the same parts show as pink on the fill. The text row is clean, because it is cell background and no glyph. The white outline of a segment control has the same dips. Source: the same file, part "The lines", checked 2026-12-03.
- The cause, from the source of Ghostty 1.4.0: the cell width is the rounded face width (9.6 becomes 10 at 1x; 19.2 becomes 19 at 2x); a private-use code with no Nerd Font entry gets the size rule `fit`, which keeps the glyph inside the face box; and the face box starts 0.424 pixel above the cell bottom at 1x and 0.152 pixel below it at 2x. So at 1x a plane-16 glyph covers 0.2 to 9.8 of 10 pixels across. Source: the same file, answer 3 (`Metrics.zig`, `face/coretext.zig`, `renderer/cell.zig`, `Glyph.zig`), checked 2026-12-03.
- A model of these rules agrees with Peter's screenshot at four places, to 0.03 of a pixel. The model is a port of the Ghostty code, not Ghostty. Source: the same file, table "The model against the measure", checked 2026-12-03.
- An overlap inside plane 16 is not possible: Ghostty scales and clamps such a glyph into the face box. A code with no constraint, such as a Runic code or a code of the four script blocks of R15.9, is drawn past its cell and is not cut. Source: the same file, options B and E, checked 2026-12-03.
- The frozen prototype: the 46 glyphs of the four shape sets (chip 10, item box fill and outline 20, segment outline 16) have the same outlines in `BrainR89.ttf` and `BrainCP56.ttf`, and the two configs differ in no key that matters. Peter confirmed the same lines in the prototype window on 2026-12-03, in the question dialog ("Yes, the same lines"). Source: the same file, answer 4, checked 2026-12-03.
- The statusline itself has no like risk: the pill ends U+E0D6 and U+E0D7 have a `stretch` entry in Ghostty and fill exactly the cell, and the progress bar pieces are Runic with an overlap. Source: the same file, answer 5, checked 2026-12-03.
- No config key helps, because one config serves both screens: `adjust-cell-width`, `font-thicken`, `alpha-blending` and another font size each change the 2x look or do not close the gap. Source: the same file, option D, checked 2026-12-03.
- With the 46 shapes on the free codes U+142C to U+14FF, which the terminal map already holds, the model gives the same pixels at 2x for each of the 46 glyphs, and 64 of the 174 golden states hold one of the old codes. Source: the same file, probes 7 and 8, checked 2026-12-03.
- The frame of the font build (`CELL_TOP` 2064, `CELL_BOTTOM` -436) is 64 units higher than the real cell of Ghostty (-500 to 2000). The 2x look does not change by this. Source: the same file, part "One more fact", checked 2026-12-03.

## Follow-ups
- Not verified: the change in a real Ghostty window at 1x; `font-thicken` in Ghostty; kitty, iTerm2 and Apple Terminal at 1x; the corner pictures of the panel at 1x.
- Of 14 setups (12 to 18 pt, 1x and 2x), the plane-16 chip is clean in 5 only. At 13 pt and 2x, the default size of Ghostty, the side seams show.

## Next action
None.
