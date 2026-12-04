---
id: RES-303
status: resolved # in-progress | resolved
kind: task
from: IDEA-022#89 # a row (IDEA-NNN#NN, SPEC-NNN#NN), an idea or spec (IDEA-NNN, SPEC-NNN), or user
date: 2026-12-02
outcome: answered
---
# RES-303: What can the statusline mod draw of the keyboard focus design?

## Question
Row IDEA-022#89 asks for a throwaway prototype for rows 91 and 92. It draws Peter's focus design of 2026-12-02 (the Notes part "Rows 84 and 85 — the keyboard focus" of IDEA-022) in Ghostty, in both renderers. Ctrl+X S focuses the first focusable pill. Left and Right move the focus between the directory pill and the model pill. Key hints show under the focused pill. Enter opens a dialog right above the prompt, with a title, a description, a single-select list, a multi-select list and segment controls. Esc closes it, and key hints show at its bottom. What can a mod draw of this at the `StatusLine` site and above the prompt, and what must change (rows, font shapes)?

Peter's feedback on version 1 changed the look (IDEA-022 Notes). Then he did not accept the square corners of the chosen value in version 2. This record also answers his later points of 2026-12-02:

1. Which ways do the mods docs and the 2.1.334 type file give to draw a rounded shape, a fill and an outline?
2. Which of them makes a one-row or low pink rectangle with rounded corners for the chosen value of a segment control, inside the dim round container? What is the row cost and the look of each, and does a gap show between border and fill?
3. How does the mod HeyCubit/effortless draw its rounded shapes and fills, and does its way fit the statusline and the dialog?
4. Do the segment ends of the statusline pills (Peter's screenshot of the segment "brain") give the look, and which codes do they use?
5. Version 4, Peter's three points on version 3: key caps with the outline at the same distance on all four sides; boxes whose fill goes up to the outline; as much pink beside the chosen value's text as above and below it. The research for this comes first, from the mods docs, mod sources and the web, before any build.

## Answer
The done condition: each of the five points has an answer with a source (a doc, a type file line, a file of the code, or a headless test run with its output), and the prototype has the best way on. Peter then judges the look in a test window. All five points have an answer. Peter's look check is open, so the outcome is partial.

The look numbers changed in version 4: version 4 put its own look in front, so the "look 1" of version 3 is now look 2, and each version 3 look moved up by one. The parts on version 3 below keep the version 3 numbers.

Words in this record:

- "Chosen value": the value of a segment control that has the pink fill.
- "Container": the dim shape around the values of one segment control.
- "Cap": one cell at the left or right end of a one-row shape. Its glyph has the fill as its text color, and the cell under the shape as its background.
- "Segment ends": the two caps U+E0D7 and U+E0D6 that the real mod puts at the inner edges of the segments of a pill. The font `Brain` draws them.
- "Gap": a strip of the parent's background between a border line and the fill of a Box.
- "Look N": the looks of version 3 of the prototype. In a dialog, `v` steps through them.

### The short answer

- **Version 4, recommended: look 1 with the prototype font "Brain R89".** The dialog is drawn as cells. Each box has its outline as a glyph at the outer edge of its edge cells, and its fill as the background of all its cells, so the fill meets the outline. The chosen value has new chip ends that leave as much pink at the sides as above and below the letters. Each key is one row: the key between two key cap ends, the outline at the same distance on all four sides. The part "Version 4: what the prototype draws now" gives the codes, the comparison with Peter's mockups and the compromises. Peter sees it only after he installs the test font.
- **Version 3, recommended then: the segment ends, look 1.** The chosen value is U+E0D7, the value with a space on each side, then U+E0D6. Each cap cell has the text color `#ff6b80` and the background of the container (`#393d46`). The value cells have the fill `#ff6b80` and the text color `#ffe8ee`. These are the codes and the pink of the real statusline pills. The shape is one row, with small round corners and no gap. The prototype draws it, and it is on by default.
- **No prop of a Box draws a rounded fill.** A Box border is a line of box-drawing characters. Its cells keep the background of the parent, not the fill of the Box. So a round border around a fill always shows a gap. The engine refuses `borderBackgroundColor`, `borderTop`, `borderTopColor` and a border style object.
- **Effortless draws round-border Boxes with a very dark fill, and primary Buttons.** The fill is near the terminal background, so its gap is hard to see. With the pink fill the gap shows, and the shape costs 3 rows. A primary Button draws `[ label ]` in the accent color, with no fill. Neither way can stand at `StatusLine`, which draws only Box, Text and Link.
- **The container outline still has the gap.** Look 1 keeps the dim round Box around the values (3 rows for each control) and its gap. Look 2 draws the container as one row between the same segment ends, with no outline and no gap.
- **Font shapes.** The font `Brain` already holds the segment ends at U+E0D6 and U+E0D7 (SPEC-010 R10.3). A rounded fill that is higher than one row (a two-row option box, the dialog panel) needs new corner glyphs. No Nerd Font glyph has a small radius.

### The ways to draw a rounded shape, a fill and an outline

From the docs and the 2.1.334 type file, with the probe results of this check:

| Way | Where | Rounded? | Fill | Probe or test result |
|---|---|---|---|---|
| Box `borderStyle` | Everywhere | `'round'` draws `╭╮╰╯` lines | Line only | Ten names. `'rounded'` draws no border (q1 B) |
| Box `borderColor`, `borderDimColor` | Everywhere | | | `borderDimColor` sets the dim attribute on the border cells (q1 C) |
| Box `backgroundColor` | Everywhere | No | Fills the inside | Border cells keep the parent's background: the gap (q1 A, D; g3, h5) |
| `borderBackgroundColor`, `borderTop`, `borderTopColor`, a style object | | | | Refused: "Box prop … is not allowed", "Box prop "borderStyle" is an object" (q2 to q5) |
| Text `backgroundColor` | Everywhere | No | Only as wide as the text | Square ends (look 6, version 2) |
| Text `inverse` | Everywhere | No | The text cells | RES-301 |
| A cap glyph in a Text cell | Everywhere, `StatusLine` too | By the glyph | One row | Looks 1 to 4 and 7 |
| `Raster` | Terminal; not `StatusLine` | By the glyph | One row | Takes U+E0D7 and U+E0D6, but rounds `#ff6b80` to `#ff6688` and `#393d46` to `#334444` (q6) |
| `Image` | kitty, Ghostty, iTerm2 (fullscreen); not `StatusLine` | By the picture | Any | Look 8: one cell for each cap, sent as a kitty picture with Unicode placeholders |
| Button `variant: 'primary'` | Everywhere; not `StatusLine` | No | No | Look 10: `[ Opus 5.5 ]` in `#b1b9f9` |
| `$.theme.set` style `radius` | Desktop Code tab only | Yes | Yes | Not on the terminal |
| `Svg`, `Shader`, Box `blur` | Desktop, VS Code | | | Not on the terminal |

Not found: a shape, chip, badge or tag element, a custom border character, or a border background prop.

### The looks of the chosen value (version 3)

The rows are those of the model dialog with two segment controls in the band. Runs h5 (fullscreen, 160 by 60, band of 21 rows), h6 (classic, 160 by 40, band of 40 rows) and h7 (fullscreen, 160 by 44, band of 13 rows).

| Look | How the chosen value is drawn | Rows for each control | Dialog rows (h5 / h7) | Look in the cells | Gap |
|---|---|---|---|---|---|
| 1 (default) | Segment ends U+E0D7 and U+E0D6 of the font `Brain`, in a dim round Box | 3 | 16 of 21 / 13 of 13, no blank rows | Pink, one row, small round corners | Only at the container outline |
| 2 | Segment ends; the container is one row between the same caps in the dim fill; focus is a white `›` and a lighter fill | 1 | 12 / 12 | Pink, one row, small round corners; no outline | None |
| 3 | Pill caps U+E0B6 and U+E0B4 (half circles), in a dim round Box | 3 | 16 / 13 | Circular ends | At the container |
| 4 | Pill caps; one-row container | 1 | 12 / 12 | Circular ends | None |
| 5 | A Box with `borderStyle: 'round'`, pink border and pink fill | 5 | 20 / one-row form | A pink line, a strip of container color, then the pink fill | Yes |
| 6 | Text `backgroundColor` (version 2) | 3 | 16 / 13 | Square corners | At the container |
| 7 | Half blocks U+2590 and U+258C | 3 | 16 / 13 | Square, half a cell of fill at each end | At the container |
| 8 | `Image` caps: a 24 by 50 pixel picture of each rounded end | 3 | 16 / 13 | Kitty graphics only; elsewhere the alt text, a dim space | At the container |
| 9 | Effortless card: round Box, pink edge, dark fill `#4a2631` | 5 | 20 / one-row form | A pink outline round a dark fill | Yes, but hard to see |
| 10 | Effortless primary Button | 3 | 16 / 13 | `[ Opus 5.5 ]` in the accent color, no fill | At the container |

The show dialog (three options) in look 2 draws each option as one row between the segment ends: pink when selected, the container color when not, a white `›` at the cursor. In the other looks each option is a round Box of 4 rows.

### The recommendation and its reason

Look 1 is on by default. It uses the same codes and the same pink as the segments of the real pills. So the chosen value looks like a segment of the statusline, as Peter asked. It costs one row and shows no gap. It works wherever the statusline works, because it needs the same font. The dim round container keeps Peter's outline and the white focus outline of his design.

Look 2 is the choice when the band is short or when the gap of the container outline looks bad. It saves 2 rows for each control. It has no outline, so the focus is a white mark and a lighter fill.

### Effortless

- It draws each panel and card as a Box with `borderStyle="round"`, `backgroundColor` and `borderColor` on the same Box. The fills are very dark (`#15121f`, `#141416`) and the edges lighter (`#4a3f80`, `#2a2a2f`). So the gap between line and fill is close to the terminal background and hard to see.
- It draws the chosen effort as a `Button` with `variant="primary"`, and the others as `plain dimColor` Buttons.
- It draws its art as a `Raster` of `▀` cells, two pixels for each cell. It does not use `Image`, because Windows Terminal draws only the alt text.
- It uses no font glyph of its own and no escape code. It draws in the band (`AbovePrompt`) and in a `Pane`.
- Fit: in the dialog both ways work (looks 9 and 10), but neither gives a pink rectangle with rounded corners. At `StatusLine` neither fits: a round border costs 3 of at most 5 rows, and a Button is refused there.

### Version 1 and version 2

- Version 1 (kept in `proto-v1-outline.tsx.txt`) marked the focused pill with a white outline and cycled five outline looks and two key cap looks. It drew the dialog in the band, a pane or the engine's question dialog. Peter's feedback: the outline looks bad, and the key hints, the segment control and the dialog need a new look (IDEA-022 Notes).
- Version 2 dimmed each pill without the focus 60 % toward the background. It drew each key of a hint in a 3-row round box, a combination as `[Ctrl]+[X] [S]`, in place of the empty row under the pills. The chosen value had square corners. The dialog had a solid fill, round corners and a dim outline.
- In both versions the focus, the dialog and its keys took the keys and left the prompt text as it was. A 20 s turn ran to its end with no cancel, in both renderers.

### Open compromises

1. The outline of a Box always shows the gap. This applies to the container of look 1, the dialog panel and the option boxes of 4 rows. Only a dark fill near the background (as effortless does) or no fill hides it.
2. A rounded fill higher than one row needs new glyphs in the font `Brain`: four corners, or top and bottom caps. UNVERIFIED: a Runic code without a Ghostty rule (as the progress bar pieces use) draws such a glyph at the cell edges without a seam.
3. Look 1 and look 2 need the font `Brain` mapped for U+E0D6 and U+E0D7. Without it a Nerd Font draws its own notch shape at these codes.
4. The dialog of look 1 needs 16 rows with blank rows. At 160 by 44 the band has 13 rows, so the blank rows go. Under 12 rows the dialog falls back to the short form, with square Text fills.
5. The key hints of the focused pill stay in the statusline while the dialog shows, and take 3 rows there.
6. The headless harness checks cells and colors, not pixels. Peter must judge the look in Ghostty.

### Peter's feedback on version 3, and the research for version 4

Peter looked at version 3 in Ghostty on 2026-12-02. His three points (his words in quotes):

1. Key hints: "the outline above and below the key should be the same distance as the outline is from the left and right side". The 3-row key box puts a full row above and below the key.
2. Containers: "the background color should go all the way to the edge of the container - all the way up to the outline". The gap must go.
3. The chosen value: "there should be the same amount of pink space above and below the text as there is on the right and left sides."

His two mockups (`Options-1.png`, `Options-2.png`) give the direction, not a pixel target: a dark panel filled up to a dim rounded outline; each control a dim rounded container; the chosen value a pink rectangle with small rounded corners and even padding; option boxes with a bold title and a one-line description; the focus a white rounded outline; the selected option a solid pink fill with rounded corners. His written points win where the images differ.

What the research found, before any build:

- **The effortless Handoff look is the Desktop app.** The bar with the Quick and Full switch, the dropdown and the Go button is the Desktop branch of effortless. It draws the switch as an `Svg` with rounded rectangles (`rx`). The terminal branch draws the same bar as a round-border Box with a dark fill and plain or secondary Buttons. The terminal draws no backdrop, and a `Shader` draws only in a Desktop backdrop.
- **No mod source draws a fill up to a rounded border in the terminal.** The sample mods of Anthropic, effortless, the draw-lab demo and a field-tested list of mod limits all draw terminal boxes as a Box with `borderStyle: 'round'`, often with `backgroundColor`. That is the look with the gap. Not found: a mod that draws a gap-free rounded fill, a one-row outlined key cap, or a chip with even padding. Searched: the queries and pages in the Findings.
- **The pixel ways that mod sources use:** a `Raster` of `▀` half blocks, two pixels to a cell (effortless art, draw-lab), and an `Image` with real pixels in Ghostty and kitty (draw-lab).
- **Claude Code's Box is a subset of Ink's Box.** Ink itself has `borderBackgroundColor`, `borderTop` and the other side props. Claude Code refuses them (probes q2 to q4).
- **General terminal ways, named here only to explain what a mod source points to.** A half-block border with the text color and the background color set lets a fill meet its edge (Lip Gloss `InnerHalfBlockBorder`). Ghostty draws block elements, box drawing, Powerline U+E0B0 to U+E0D4, the one-eighth and one-quarter blocks of Legacy Computing, and quarter-circle pieces itself, pixel-exact. Its quarter-circle pieces have the radius of a whole cell, too big for small corners.
- **What follows for the build.** No mods prop gives a rounded fill. A cell holds one glyph in one text color on one background color. So a rounded corner of a fill is a glyph, and a corner with an outline, a fill and an outside needs three colors in one cell. The font `Brain` already draws such shapes (the segment ends), so version 4 adds shapes to a prototype copy of it.

### Version 4: what the prototype draws now

The source of each way:

| Way | Point | Source that supports it |
|---|---|---|
| A box drawn as cells: the outline is a glyph at the outer edge of each edge cell, the fill is the background of every cell | 2 | The half-block way of effortless and draw-lab (a glyph in the text color, the rest in the background color), and Lip Gloss's border that sits inside the frame |
| The shapes as glyphs of the font, mapped by the terminal config | 1, 2, 3 | The segment ends of the real statusline (U+E0D6, U+E0D7 in `Brain`, SPEC-010 R10.3); the progress bar pieces on Runic codes, which run past their cell so that the pieces meet with no seam (build-font.py) |
| The edges as font glyphs, not as Ghostty's block elements | 2 | Ghostty's block elements are one eighth of the cell high on top and one quarter of the cell wide on the side, so the line would not have one thickness (block.zig) |
| Chip ends with even padding | 3 | The metrics of the font: 500 units above a capital letter, 572 below the baseline |

The prototype font "Brain R89" is the font `Brain`, glyph for glyph, plus these shapes. Each code is in a range that the terminal config already maps (SPEC-010 R11.7), is free in `Brain`, and is no R5.3 copy code:

| Code | Shape |
|---|---|
| U+16B5, U+16B6, U+16B7, U+16B8 | Box corner with the outline: top-left, top-right, bottom-left, bottom-right. A band along a round corner of radius 760 (4: 520), line 150 |
| U+16B9, U+16BA, U+16BB, U+16BC | Box corner without an outline: the part outside the round corner, drawn in the outside color |
| U+16BD, U+16BE | 4.1: chip corners of the top row, top-left and top-right (4: the one-row chip ends) |
| U+16A0, U+16BF | 4.1: chip corners of the bottom row, bottom-left and bottom-right |
| U+16DE, U+16DF | 4.1: chip middle of the top row and of the bottom row |
| U+16D4, U+16D5 | Key cap ends: the outline left and right of a key, line 150 (4: 110), corners of radius 380 (4: 260) |
| U+16D6, U+16D7, U+16DC, U+16DD | Box edges with the outline: top, bottom, left, right |
| U+101021 to U+10107E | A printable ASCII key in its outline: U+101000 plus the ASCII code |
| U+101080 to U+101085 | A key symbol in its outline: return, Esc, Ctrl, Space, up-down, left-right (the md icons of Nerd Fonts) |
| U+101090 to U+101097 | 4.2: the outline of a segment control round the chip: corners top-left, top-right, bottom-left, bottom-right; top line; bottom line; left line; right line |
| U+101098 to U+10109F | 4.3: the other cells of the outline's corners: the side cell in the chip's top or bottom row (top-left, top-right, bottom-left, bottom-right), then the next cell of the outline row (the same order) |
| U+1010A0 to U+1010A3 | The dialog panel's corners: top-left, top-right, bottom-left, bottom-right (4.3: one cell; 4.4: the side cell of a corner that crosses two cells) |
| U+1010A4 to U+1010A7 | 4.4: the chip's corners, second cell: top-left, top-right, bottom-left, bottom-right (the first cells stay U+16BD, U+16BE, U+16A0, U+16BF) |
| U+1010A8 to U+1010AB | 4.4: the panel's corners, second cell: top-left, top-right, bottom-left, bottom-right (not used since 4.5) |
| U+1010AC, U+1010AD | 4.5: the chip's top-row middle (pink) and bottom-row middle (the color under the chip, on a pink background) |
| U+1010AE, U+1010AF, U+1010B0, U+1010B1 | 4.5: the chip's first cells: top-left, top-right, bottom-left, bottom-right (the chip's corners are all plane 16 since 4.5; U+1010A4 to U+1010A7 are the second cells) |
| U+1010B2, U+1010B3 | 4.5: the panel's top corners as the fill inside the round corner, first cells (looks 2 and 3) |
| U+16DE, U+16DF, U+16BD, U+16BE, U+16A0, U+16BF | 4.5: the chip's old Runic codes, now the panel's corner fills that must reach the top or bottom of their cell: top second cells (TL, TR), bottom first cells (BL, BR), bottom second cells (BL, BR) |

Since 4.1 no code is free in U+16A0 to U+16DF.

How it compares with Peter's mockups (`Options-1.png`, `Options-2.png`):

| Mockup part | Look 1 (version 4) | Looks 2 to 11 (version 3) |
|---|---|---|
| Panel with a solid fill up to a dim rounded outline | Yes; the outside of each corner shows the panel fill (compromise 2) | No: a gap between the outline and the fill |
| Each control in a dim rounded container | Yes, filled up to its outline; the focused one has a white outline | Gap between outline and fill |
| Chosen value: pink rectangle, small rounded corners, even padding | Yes: one row, about 4 pt of pink on each side | Small corners, but a full space cell plus a cap at the sides |
| Option box with bold title and a one-line description | Yes, 4 rows each, filled up to the outline | Gap between outline and fill |
| Focus as a white rounded outline | Yes | Yes, with the gap |
| Selected option: solid pink with rounded corners | Yes, the corners exact (no outline) | Pink border line, a gap, then the fill |
| Padding inside the panel and the containers | One full row above and below, one to two cells at the sides: more than in the mockups | The same |
| Key hints | One row, each key in its own outline | Three rows for each key |

Rows (headless runs, model dialog / show dialog): 14 / 21 of a 23-row band at 160 by 60 (the statusline gives back 2 rows, because its key hints take one row), 14 / 21 of 40 in classic at 160 by 40. At 160 by 44 (15 rows) the show dialog drops its gaps and blank rows, then shows each option as one row between chip ends (8 rows).

How Peter sees it: Ghostty 1.4.0 loads a font only by name, so the test font must be in `~/Library/Fonts`. The launcher never installs it. With the file there, it opens the window with a config copy that maps the codes to "Brain R89", and the mod starts with look 1. Without it, the window is version 3.

Compromises of version 4:

1. Peter must install one test font file to see it, and remove it after.
2. A corner with an outline needs three colors in one cell (outside, outline, fill). The cell has two, so the small part outside the round corner shows the fill color, not the outside color. A corner with no outline (the pink selected option) is exact.
3. UNVERIFIED: the pixel fit. Ghostty rounds the cell up to whole pixels, and `adjust-font-baseline = -1` moves a glyph one pixel down. The shapes run 110 units past the right edge and 70 units past the top and bottom, and sit 62 units higher. The headless harness reads cells and colors, not pixels. If a seam or a step shows, the three numbers at the top of `font/build-r89.ts` change and the font is built again.
4. A cell has one text color, so the letter of a key and its outline have one color (`#9da5b4`).
5. Each key is one glyph: Esc, Ctrl and Space are symbols. UNVERIFIED: a key of several letters puts several plane-16 glyphs side by side; Ghostty shrinks a plane-16 glyph that is wider than its cell, so these glyphs cannot run past their cell, and a seam can show between them.
6. The padding of a box above and below its content is a full row, because an edge row with the outline in its middle needs three colors in one cell. Peter's mockups have less.
7. The version 4 dialog has more rows than version 3 (21 rows for three options with gaps). A short band falls back to one-row options.

### Version 4.1: Peter's feedback on version 4

Peter looked at version 4 in Ghostty on 2026-12-02, with the test font installed by the main session. His words:

1. Key caps: "can we use lower case letters in the outlined box keys and possibly add just a tiny bit more padding between the key letter and the outline and make the outline a little bit thicker and the corner border radius a little more."
2. Containers: "can the border radius of the container corners be a little bit larger".
3. The chosen value: "the pink spacing around the text should be the same as the right and left pink space in this screenshot" (the chip "high", 2026-12-02 03:54).

The measure of his screenshot: 81 by 43 pixels, a 20-pixel cell, so one pixel is 125 font units. The chip is pink from x 4 to x 77 and from y 9 to y 28. The ink of "high" starts at x 22 and ends at x 59. So the pink at each side is 18 pixels, 2254 units. Above the ascender of "h" it is 3 pixels, and under the baseline 4 pixels.

What changed, old value to new value (font units, 2000 to the em; a cell is 1200 wide and 2504 high):

| Item | Version 4 | Version 4.1 | Why |
|---|---|---|---|
| Key letters | Capital letters at full size | Lower-case letters (c, t, s, f, x, v), scaled to 0.92; a letter with an ascender or a descender smaller, 60 units clear of the line | Point 1 |
| Middle of the key outline | Middle of a capital letter (716) | Middle of the x-height (525) | Lower-case letters sit round the x-height |
| Room from the key to the line | 330 | 382 | Point 1, "a tiny bit more" |
| Key line | 110 | 150 | Point 1, "a little bit thicker" |
| Key corner radius | 260 | 380 | Point 1 |
| Key outline, outer edges | 1872 to -440 | 1540 to -490 | The bottom line keeps 62 units (the baseline shift) and 20 units above the cell bottom; that sets the room |
| Box corner radius (panel, containers, options) | 520 | 760 | Point 2 |
| Chip of the chosen value | One row; 440 units of pink beside the text, corner radius 300 | Three rows; two pink columns at each side (2400 units plus the letter's side bearing, about 2530), the top row pink up to 0.81 of its height and the bottom row down to 0.78, so the pink above a capital letter and below the baseline is also about 2530; corner radius 600 | Point 3 |

Version 4.1 compromises, beside those of version 4:

1. The chip's pink is about 2530 units (20 pixels at 1x) on all four sides, not the 2254 units (18 pixels) of the screenshot. A side pad is whole cells, because a part-cell side needs three more glyphs and the Runic range has no free code.
2. The larger box radius makes the part outside each outlined corner larger, and that part shows the fill color (compromise 2 of version 4).
3. A key is 0.92 of the text size, and a key with an ascender (t, f) is smaller still. The cell bottom limits the room inside the outline, because the key glyphs move down with the text.
4. A segment control now has 5 rows (the outline rows and the chip's three rows), so the model dialog has 18 rows, not 14. At 160 by 44 it drops its gaps and blank rows (15 of 15).
5. The one-row forms of a short band now use the segment ends U+E0D7 and U+E0D6 of the font `Brain`, because version 4.1 took their old codes for the chip.

### Version 4.2: the container of a segment control, and a solid outline

Peter on version 4.1: "this is better", and the chosen value is "perfect", so the chip stays as it is. He asked for the space between the pink chip and the container outline to be the same on top, bottom, left and right, as in his target screenshot. He also saw small breaks, like dashes, along the white outline.

The two screenshots (2026-12-02 04:01 and 04:02):

- The first is 1126 by 252 pixels at 144 dpi, so it is 2x: a cell is 19 by 40 pixels and one pixel is 62.5 units. The pink chip runs from x 576 to 803 and y 74 to 176. The white outline runs from x 24 to 1089 and y 25 to 226.
- The second is 80 by 21 pixels at 72 dpi, so it is 1x: one pixel is 125 units. It shows a 2-pixel gray line at y 4 and 5, 9 pixels of background, and the top of a pink chip from y 15. So the space Peter wants is 9 pixels at 1x: 1125 units, 18 pixels at 2x.

The space round the chip:

| Side | Version 4.1 (measured, 2x) | Target | Version 4.2 |
|---|---|---|---|
| Top | 45.5 px, about 2840 units (the outline row, then the top of the chip's top row) | 18 px, 1125 units | 16.7 px, 1043 units |
| Bottom | 47.8 px, about 2990 units | 18 px, 1125 units | 16.6 px, 1034.5 units |
| Left and right | about 35.7 px, 2231 units (the outline column and one blank column) | 18 px, 1125 units | 16.0 px, 1000 units |

How version 4.2 does it: the chip keeps its cells and colors. The outline no longer has rows and columns of its own: its lines sit inside the row above the chip, the row below and the column at each side, on the panel color. The top line is at y 64 to 251.5 of the row above, the bottom line at y 1314 to 1501.5 of the row below, and the side lines at x 6 to 193.5 (left) and 1006 to 1193.5 (right) of their columns. The corners have a radius of 600 and each fits in one cell. These are the eight plane-16 codes U+101090 to U+101097; a blank cell next to them is U+2800, not a space.

The cause of the dashes: in version 4.1 an outline was 150 units thick and ran 70 units past the cell, so it covered 3.5 pixels at 2x. Each side of the line had a part pixel: on the left line the outer pixel is `0x5c` on the panel `0x30` and the inner pixel `0x75` on the fill `0x39`; on the top line the inner pixel row is `0x9b`. The pieces of two cells overlap by about 2 pixels (110 units to the right, 70 units down), so at each seam the part pixels are drawn twice and show brighter: `0x9b` becomes `0xcc` along the top line every 19 pixels, and `0x75` becomes `0x9e` along the left line every 40 pixels. The fix, from the same measure: a cell spans x 6 to 1193.5 and y -436 to 2064 in glyph units. Each line of a box piece is now three whole pixels (187.5 units) between pixel edges of the cell, and a piece runs one whole pixel past its cell only along the line, where it lies over full pixels of its neighbour. This applies to the panel, the option boxes, the version 4.1 container and the new segment outline.

Rows: a segment control is still 5 rows (the outline row, the chip's three rows, the outline row), and the model dialog is still 18 rows.

Version 4.2 compromises:

1. The space between the outline and the chip is the panel color: the container has no fill of its own. A row would need four colors (outside, line, fill, pink) or three colors (outside, line, fill) in one cell to keep a fill there. The version 4.1 container with its fill stays as look 2.
2. The space is 16.0 to 16.7 pixels at 2x, not 18. A side line must stay inside its column, as a plane-16 glyph that Ghostty does not shrink, so the side space is the column minus the line (1000 units); the top and bottom spaces are the whole-pixel steps nearest to it.
3. The pixel values fit Peter's setup only: 2x, 16 pt, `adjust-font-baseline = -1`. At another scale or size a line can fall on part pixels again. UNVERIFIED for other setups; a product build needs the cell rounding rules of each terminal.
4. UNVERIFIED: that Ghostty keeps each plane-16 outline glyph to one cell when the cell after it is U+2800. The key glyphs at the same plane draw as one cell.

### Version 4.3: larger corner radii

Peter on version 4.2: "that's perfect". He asked for one change: "can we increase the border radius of the dialog overlay container corners, the segment control container border radius corners and the selected value of the segment control border radius". Everything else stays as in 4.2: the spaces, the 3-pixel lines, no container fill.

| Corner | Version 4.2 | Version 4.3 | How |
|---|---|---|---|
| Dialog panel | 760 units (12.2 px at 2x) | 1150 units (18.4 px) | New plane-16 corners U+1010A0 to U+1010A3, one cell each |
| Segment control outline | 600 units (9.6 px) | 2087.5 units (33.4 px) | Each corner crosses three cells (codes U+101090 to U+101093 and U+101098 to U+10109F) |
| Chosen value (chip) | 600 units (9.6 px) | 900 units (14.4 px) | The same codes U+16BD, U+16BE, U+16A0, U+16BF |

How the radii were chosen and where the limit is:

- One cell is 1187.5 units wide at 2x. A corner of radius up to about 1180 fits one glyph; the panel's 1150 does.
- A larger corner does not fit one cell. Version 4.3 draws such a corner once, as one band in a frame of two rows and two columns, and cuts it along the cell edges into one glyph for each cell it crosses. The cuts lie on pixel edges, so no part pixel comes back at a seam, and the straight lines stay three whole pixels.
- The outline's radius is the chip's radius plus the side space (1000) plus the line (187.5), so the two corners share their middle when the first or last value is chosen. The space between the chip and the outline then stays the same round the corner too. Its corner crosses three cells: the side cell of the outline row, the side cell of the chip's top or bottom row, and the next cell of the outline row.
- The panel has corners of its own, so the option boxes and the version 4.1 container keep the corners of 4.2 (760). The panel is one cell narrower, and each panel row ends with U+2800, so the cell after the plane-16 corner is not a space.

Version 4.3 compromises:

1. The larger panel corner makes the part outside the round line larger; that part shows the panel fill, not the outside color (compromise 2 of version 4).
2. The panel corner stays in one cell, so its radius cannot pass about 1180 units without the cut into several cells that the outline uses.
3. The dialog panel is one column narrower than the band.

### Version 4.4: one radius for the outline, the chip and the panel

Peter on version 4.3: "the border radius value of the segment control container is what should be used for the border radius of the selected segment control value and the overlay dialog container border radius". Everything else of 4.3 stays.

| Corner | Version 4.3 | Version 4.4 | Cells of one corner |
|---|---|---|---|
| Segment control outline | 2087.5 units (33.4 px at 2x) | 2087.5 (unchanged) | Three: side cell of the outline row, side cell of the chip's top or bottom row, next cell of the outline row |
| Chosen value (chip) | 900 (14.4 px) | 2087.5 (33.4 px) | Two: the chip's first and second cell of its top or bottom row |
| Dialog panel | 1150 (18.4 px) | 2087.5 (33.4 px) | Two: the side cell and the next cell of the panel's top or bottom row |

The limits:

- One cell is 1187.5 units wide, so each 2087.5 corner reaches into the next cell, and it gets the same cut along the cell edges as the outline of 4.3. The cuts lie on pixel edges, and the straight lines stay three whole pixels.
- The chip is about 6485 units high (its three rows) and at least 7 cells (8312.5 units) wide, so 2087.5 is less than half its height and half its width; the full radius fits.
- The chip's corner reaches 130.5 units (top) and 59.5 units (bottom) into the text row. There the part outside the corner is at most 4 units wide, less than a tenth of a pixel, so the text row keeps its plain pink cells.
- The panel's corner stays in its top or bottom row: its round part ends at y -23.5, above the row bottom at -436.

The space at the corner: the outline and the chip now have the same radius, so they no longer curve round one point. When the first or the last value is chosen, the space between them is 1000 units (16.0 px) at the side and 1043 units (16.7 px) at the top, as in 4.2 and 4.3, and it grows round the corner to about 1522 units (24.4 px) at the middle of the curve. When a value in the middle is chosen, the chip's corners do not face the outline's corners, and the straight spaces are as before.

Version 4.4 compromises:

1. The space round a chosen first or last value is larger at the corner (up to 24.4 px) than at the straight sides (16.0 to 16.7 px).
2. The larger panel corner makes the part outside its round line larger again: that part shows the panel fill, not the outside color (compromise 2 of version 4). At this radius it is about 865 units (13.8 px) deep at the middle of the corner. The fill `#2f3239` is near the outside `#23252a`, but it can show.

### Version 4.5: the panel's corners, and a solid chip

Peter on version 4.4: "not quite right", with two screenshots (2026-12-02 04:21, 458 by 838 pixels, and 04:23, 210 by 28 pixels, both 144 dpi, so 2x):

1. "the overlay dialog container's background color overflows the border radius corners and renders both the border radius corner outline and the sharp corner background color."
2. "I don't think the selected segment control value border radius is exactly the same as its segment control container - and there is a dip you can see in the screenshot on the top and bottom."

**The panel's corners.** The cause: each corner cell had the panel fill as its background. A cell holds two colors, and a corner with an outline needs three: the outside, the line and the fill. So the part outside the round line showed the fill as a square corner. In the screenshot the terminal is `#22252b` (x 0 to 7), the panel fill `#30323a` starts at x 8 on y 66, and the line `#41454e` runs inside it. No two-color glyph can give the look Peter wants, so version 4.5 has three ways, each a look:

| Look | The corner | What it looks like |
|---|---|---|
| 1 (default): pictures | Each corner is an `Image` of its two cells, 38 by 40 pixels at 2x, drawn by the mod: outside `#21252b`, the 3-pixel line, the fill, radius 33.4 pixels | Exactly the round corner with the line, and only the terminal color outside it. Needs kitty graphics: Ghostty, kitty, iTerm2 in fullscreen; elsewhere the alt text, a blank |
| 2: the line stops at the corners | The corner cells hold the fill inside the round corner as the glyph, on the terminal color; no line there | A round fill with no square part, but the panel's line ends where each corner starts |
| 3: no outline | The same corner fills, and no line on the panel at all | A round fill with no outline |

The pictures' lines lie on the same pixels as the panel's edge glyphs: the top three pixel rows and the left three pixel columns of a cell.

**The dips and the chip's corner.** The cause, from the pixels: in the screenshot the chip's top edge is a part pixel (`0x45` in the green channel on the pink `0x6b`, coverage 0.33) at y 273 over its middle cells, with brighter spots (`0x4f`, `0x51`) every 19 pixels, while over its corner cells the same row is full pink. The chip mixed two kinds of glyphs: Runic middle cells and plane-16 corner cells. They are placed differently. Ghostty draws a plane-16 glyph whose box lies in y -509.5 to 1994.5 where it is designed, but moves one whose box passes that range back inside it. The chip's corner cells of 4.4 reached down to -580, so they were drawn 70.6 units (1.13 px) higher than the Runic middle cells: the corners stood one pixel above the middle (the dips), and the curve had a kink where its Runic first cell met its plane-16 second cell. The same rule left a 1-pixel gap in the segment outline at y 265, where its first row meets the next (the outline's side pieces reached the cell top, 2064, so Ghostty moved them 1.1 px down). The range is the line of the font, moved down one pixel by `adjust-font-baseline = -1`.

The fix:

- Every piece of the chip's top and bottom rows is now plane 16 and stays inside y -506 to 1994, so all of them, and the outline round them, are placed the same way. The chip's corner and the outline's corner then have the same radius on screen, 33.4 pixels.
- A plane-16 glyph never reaches the top 70 units of its cell. So the chip's bottom row has the pink as its background, and its glyphs draw the color under the chip below and beside it. The pink then meets the text row with no gap.
- The chip's straight edges lie on pixel edges: top at 1501.5 (4.4: 1521), bottom at 64 (4.4: 36). The middle cells no longer run past their cell, so no part pixel is drawn twice.
- The outline's pieces that go on downward run 70 units into the cell below, and none reaches the top 70 units of a cell, so the gap at the row seam is closed.
- The chip's old Runic codes now hold the panel's corner fills for looks 2 and 3, the pieces that must reach the top of their cell.

Version 4.5 compromises:

1. The pictures need kitty graphics. In another terminal the panel's corners show as blank cells. The mod draws the pictures for a 2x display with 19 by 40 pixel cells; Ghostty scales them to another cell size.
2. Each redraw of the dialog sends the four pictures again (6080 bytes each before base64).
3. The chip's pink is 0.31 px lower at the top and 0.45 px shorter at the bottom than in 4.4, to put its edges on whole pixels.
4. UNVERIFIED: the plane-16 rule comes from two measures in one screenshot (the chip's corners 1.13 px higher, the outline's side 1.1 px lower). It fits both, and the outline's straight lines that stay inside the range sit exactly where designed.

### Final reference (version 5.0)

Peter, 2026-12-02: "everything looks good". He also said: "I want to really make sure that what we just spent all of this time refining gets implemented exactly as it is now functionality and render wise - however it gets implemented I don't care, but it should look and function exactly as it does now."

This part is the reference for the build. The frozen prototype is ~/Dev/ACMElabs/brain-statusline-scratch/session-5/row89/final/. It must not change from 2026-12-02 on.

| What | Where in final/ |
|---|---|
| The mod | `plugin/mod/proto.tsx` (1914 lines) and its statusline copy `plugin/mod/statusline/` |
| The font build | `font/build-r89.ts` (921 lines) |
| The font file | `font/BrainR89.ttf` (11486 glyphs, family "Brain R89") |
| The test window | `ghostty-config-r89font`, `launch.zsh`, `standin.ts` |
| The harness and the golden captures | `harness/` and `golden/` |

All line numbers below are of those final files.

**The units.** At Peter's 2x a cell is 19 by 40 px, and 1 px is 62.5 font units. In the font a cell spans x 6 to 1193.5 and y −436 to 2064 (`CELL_L`, `CELL_R`, `CELL_B`, `CELL_T`). The pitch is 1187.5 across and 2500 down (build-r89.ts lines 189 to 197, 251 to 252). Every new glyph comes from GoogleSansCodeNerdFontMono-SemiBold.ttf, the terminal's own font and weight (4.20). Lines lie on whole pixels.

**Which codes Ghostty draws how.** A plane-16 code is a "symbol" to Ghostty: it is kept inside its cell, and it is placed as designed only inside y −509.5 to 1994.5 (4.5). The Runic, Glagolitic, Coptic, Canadian Syllabics and Cyrillic Extended-B codes have no constraint: they reach the cell edges and past them. The test config maps all of these ranges to "Brain R89": U+16A0-U+16DF, U+E0D6-U+E0D7, U+100000-U+10FFFF, U+2C00-U+2C5F, U+2C80-U+2C85, U+1400-U+167F and U+A640-U+A666 (`ghostty-config-r89font` lines 29 to 39).

**The colors** (proto.tsx lines 45 to 78):

| Use | Color |
|---|---|
| Chosen value, selected option, good pill fill | `#ff6b80` |
| Text on pink in a pill, and an option description on pink | `#ffe8ee` |
| Values, option titles, focused segment outline | `#ffffff` |
| Dialog title | `#e6e6e6` |
| Description, unselected option description | `#abb2bf` |
| Labels, key outline, key text, hint text, mid dot, disabled values | `#7f848e` |
| Panel fill | `#2f3239` |
| Panel line | `#41454e` |
| Segment outline (no focus), option outline (unselected) | `#464a54` |
| Disabled chip fill | `#393d46` |
| Outside the panel's corners (the terminal) | `#21252b` in the corner pictures |
| Pill at the level warning (DEC-182) | fill `#f58130`, text and used progress `#fff1e6`, free progress `#b85f22` |

**Dialog (the band, DEC-183).**

- *Where.* It is drawn in the band (`AbovePrompt`), `bodyColumns − 1` wide, each row ending with U+2800. While the band is collapsed it opens in a pane (`$.ui.open`, `focus`, `closeOnEscape`, `holdToasts`, `rows: 24`). A collapse while a dialog is open closes the dialog, as Esc does. The engine's `[-]` stays.
- *The panel.* Outline 3 px in `#41454e` at the cell edges (glyphs U+16D6, U+16D7, U+16DC, U+16DD), fill `#2f3239`. Its four corners are pictures (`Image`), each 2 cells, 38 by 40 px, radius 2087.5 units (33.4 px) (proto.tsx 1414 to 1487). Inside, 2 cells of padding at each side.
- *The rows, top to bottom.* The title (2 rows). The description (at most 2 lines). A blank row. The items. A blank row. The hint row.
- *Fitting the band.* The forms are tried roomiest first: blank rows with the 1.5x title, then the plain title, then without blank rows, then one row for each item (proto.tsx 1564 to 1680). Rows: the Model dialog takes 20 when effort and fast mode sit side by side, and 26 stacked; the Directory dialog takes 20.
- *Spacing at 2x.*
  - 69 px from the title group to the first item, and from the last item to the hints.
  - 40 px between two options.
  - 58 px from a segment control to the next label.
  - 57 px between effort and fast mode side by side (3 cells).
  - These hold in the forms with blank rows. The one-row form has none of them.
  - Ways it is made (4.19): the label's capitals start 29 px below their row's top; option box edges sit 20 px into their rows. A description over an option box is drawn 9 px higher (U+1500 + code − 0x21), and a hint row under one is drawn 9 px lower (U+1560, U+1561, U+1562 + code − 0x21, U+15C2 + code − 0x21, U+1620, U+1648 + code − 0x2190).

**Title.** "Model" or "Directory" at 1.5 times the text size (capitals 34.4 px), across two rows, centered on the row seam, in `#e6e6e6`.

- Codes: "Model" is 8 cells per row (U+1400 to U+140F: top row, then bottom row). "Directory" is 14 cells per row (U+1410 to U+142B).
- Build: build-r89.ts lines 774 to 807. Each whole title is cut into cells. The cut keeps the direction of the font's contours, so the counters stay open, and it runs 1 px past each cell edge.
- Where a form has no room for the two rows, the title is plain bold text.

**Description.**

- Model: "The model, its effort and fast mode, from the next turn on." Without a `fast` row: "The model and its effort, from the next turn on."
- Directory: "The directory `<name>` of this session: open it or copy its path."
- In `#abb2bf`.

**Labels.** All caps, small capitals at 73 % (capital 16.8 px), `#7f848e` with or without the focus, above each segment control.

- Codes: U+A640 + the index in "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789&-/", capitals 29 px below the row top (build-r89.ts lines 723 to 735). The low set U+1621 + index sits 38 px below (lines 833 to 838).
- A label row lies right above its control. The labels are "MODEL", "EFFORT" and "FAST MODE".

**SegmentControl** (proto.tsx 1139 to 1222; build-r89.ts lines 226 to 343 and 380 to 405).

- *Size.* Five rows: outline row, chip top row, value row, chip bottom row, outline row.
- *The outline.* 3 px, radius 2087.5 units (33.4 px), `#464a54`, or `#ffffff` with the focus.
  - The top line is 29 to 32 px into its row (free 29 px above).
  - The bottom line is 8 to 11 px into its row (free 29 px below; `SEG_BOT_IN` 1564, `SEG_BOT_OUT` 1376.5; the comment on line 243 still says 1314).
  - Codes: U+101090 to U+10109F (corners in three pieces, lines). The side lines U+101096 and U+101097 run 70 units into the next row.
- *The chosen value.* A pink chip, radius 1400 (22.4 px).
  - Top row: pink from 9 px below its top, codes U+1010AE, U+1010A4, U+1010AC …, U+1010A5, U+1010AF, pink on the panel color.
  - Value row: pink, with 2 cells of padding at each side.
  - Bottom row: pink down to 32 px into the row, codes U+1010B0, U+1010A6, U+1010AD …, U+1010A7, U+1010B1, panel color on pink.
  - Space from the chip to the outline: about 16 px (4.2).
- *The values.* Bold white, also when not chosen.
- *Disabled* (fast mode while Haiku is chosen): label, values and outline gray `#7f848e`, and the chosen value a `#393d46` chip.
- *Keys.* ←/→ go round (from the last value to the first, and back). ↑/↓ move between the controls and skip a disabled one.
- *The Model dialog's controls.* Model (Haiku 5.5, Sonnet 5.5, Opus 5.5, Fable 5.2), Effort (low, medium, high, xhigh, max), and Fast mode (on, off). Fast mode shows only where `$.config.list()` has the `fast` row. Effort and fast mode sit side by side, 3 cells apart, when the band has fewer than 25 rows.

**Select (option box)** (proto.tsx 1223 to 1300; build-r89.ts lines 406 to 455 and 666 to 675).

- *Size.* A title row and a description row, each only where it has text. The box edge sits 20 px into its top and bottom rows. Radius 1400 (22.4 px).
- *Selected.* Pink fill, codes U+1010BA to U+1010C3, title bold white, description `#ffe8ee`.
- *Not selected.* A `#464a54` outline and no fill, codes U+1010C4 to U+1010CD, side lines U+101096 and U+101097. Title bold white, description `#abb2bf`.
- *The Directory dialog.* Single-select. Up and Down move the chosen (pink) option and stop at the ends. The options:
  - "Open in Finder": "Shows the directory in a new Finder window."
  - "Open in Cursor": "Opens the directory as a project in Cursor."
  - "Copy path": "Puts the full path of the directory on the clipboard."

**Hints** (proto.tsx 1051 to 1107; build-r89.ts lines 512 to 551 and 701 to 722).

- *A key.* As high as the cell (40 px, like a pill). As wide as its word: one cell for each letter, plus an end cell each side.
  - Line 3 px, radius 630 units (10.1 px). The side line sits at x 568.5 in its end cell.
  - Key text and hint text share one size: 73 %, x-height 12.3 px, centered on y 814 (the cell middle). That leaves 10.8 px above and below the x-height and 10.7 px at the sides.
  - Key ends U+16D4 and U+16D5. Key letters U+2C00 + (code − 0x20). Arrows U+2C82 + (code − 0x2190), drawn `←/→` and `↑/↓` in three cells, in the dialogs only.
- *The text and the separators.* The hint text is small letters, U+101200 + code. A space is U+2800. Between key and text: one blank cell. Between two hints: two blank cells, a mid dot U+1012B7, two blank cells. Between the keys of a chord: a small "+".
- *Color.* Everything in `#7f848e`.
- *In the statusline* (focus mode). The pill row, an empty row, the hint row from the left edge, an empty row: 4 rows of at most 5. With 3 rows the last empty row goes. With 2 rows the hints take the empty row's place. With 0 rows nothing shows. While a dialog is open, the pill hints are hidden.

**Pill focus.** Ctrl+X S starts and ends the focus; the first focus is the directory pill. The focused pill keeps its colors. Every other pill moves 60 % of the way toward the background `#23252a` (`DIM_TOWARD_BG`, proto.tsx 488 to 494). Left and Right move the focus between the directory and the model pill.

**Keys, actions and hint words** (proto.tsx 192 to 230 and 353 to 428):

| Where | Key | Hint | Action | Shows when |
|---|---|---|---|---|
| Directory pill | enter | open | Opens the Directory dialog | Always |
| Directory pill | c | copy | Copies the path | Always |
| Directory pill | t | truncate | Turns the cut of long names on or off for this session | The directory name is longer than 11 characters |
| Directory pill | esc | close | Ends the focus | Always |
| Directory pill | ctrl+x s | toggle | Ends the focus | Always |
| Model pill | enter | open | Opens the Model dialog | Always |
| Model pill | f | fast mode | Turns fast mode on or off | The `fast` row is there and the session model is not Haiku |
| Model pill | esc, ctrl+x s | close, toggle | Ends the focus | Always |
| Model dialog | ↑/↓ | move | Next or previous control (skips a disabled one) | Always |
| Model dialog | ←/→ | change | Next or previous value, going round | Always |
| Both dialogs | enter | apply | Applies, closes the dialog, ends the focus; the prompt has the keys | Always |
| Both dialogs | esc | close | Closes the dialog; the focus stays on the pill | Always |
| Directory dialog | ↑/↓ | move | Moves the chosen option (stops at the ends) | Always |
| Any focus | another key | – | Ends the focus and goes to the prompt | – |

**The calls each action makes, with no confirmation** (RES-302; the prototype logs them):

| Action | Call |
|---|---|
| Model | `$.config.set({ key: "model", value: "<alias>" })` (also the default for new sessions) |
| Effort | `$.command.run({ command: "effort", args: "<level>" })` (saved as the model's default) |
| Fast mode | `$.config.set({ key: "fast", value })` (not called while Haiku is chosen) |
| Open in Finder | `$.process.run(["/usr/bin/open", <dir>])` |
| Open in Cursor | `$.process.run(["/usr/bin/open", "-a", "Cursor", <dir>])` |
| Copy path, and `c` | `$.ui.copy(<dir>)` |

The model pill's effort segment shows `medium` when no source names a level (4.13). That is a departure from DEC-151.

**Every value the font defines** (at 2x; 62.5 units = 1 px; build-r89.ts lines):

| Value | Units | 2x | Lines |
|---|---|---|---|
| Cell frame in the font | x 6 to 1193.5, y −436 to 2064 | 19 by 40 px | 189 to 197 |
| Pitch across, down | 1187.5, 2500 | 19 px, 40 px | 251 to 252 |
| Panel corner radius (pictures; the glyphs U+1010A0-A3 and A8-AB are not drawn) | 2087.5 | 33.4 px | 244 to 250, 344 to 349; proto.tsx 1414 to 1456 |
| Segment outline radius | 2087.5 | 33.4 px | 244 to 250, 298 to 343 |
| Chip radius | 1400 | 22.4 px | 107, 380 to 405 |
| Option box radius (fill and outline) | 1400 | 22.4 px | 406 to 455 |
| Key cap radius | 630 (380 + 4 × 62.5) | 10.1 px | 512 to 513 |
| Every line (panel edge, segment outline, option outline, key cap) | 187.5 | 3 px, on whole pixels | 194, 222 to 223, 351 to 353, 441 to 448, 529 to 551 |
| Segment top line | y 64 to 251.5 in its row | 29 to 32 px below the row top | 238 to 239 |
| Segment bottom line | y 1376.5 to 1564 | 8 to 11 px below the row top (the comment on line 243 still says 1314) | 240 to 243 |
| Chip pink, top row | from y 1501.5 down | 9 px below the row top | 377 |
| Chip pink, bottom row | down to y 64 | 32 px below the row top | 378 |
| Chip to outline (inside the control) | – | about 16 px (4.2), 15.6 px under the chip since 4.19 | – |
| Option box edge in its top and bottom row | y 814 | 20 px into the row; 20 px of padding inside | 410 |
| Key text and hint text scale | 1050 / 1432 = 0.733 | x-height 12.3 px | 521 |
| Key text baseline, center line | 429, 814 | – | 522 to 523 |
| Space inside a key: above and below the x-height, at the sides | 678, 666 | 10.8 px, 10.7 px | 524 to 526 |
| Key side line (outer edge) in its end cell | x 568.5 | 9 px from the cell's left | 526 |
| Label scale; capital top (normal, low) | 0.733; y 251.5 and −311 | capital 16.8 px; 29 px and 38 px below the row top | 723 to 735, 833 to 838 |
| Title scale; capital height | 1.5; 2148 | capital 34.4 px, centered on the seam of its two rows | 781 to 807 |
| Moves of 4.19 | ± 562.5 | 9 px (description up; dialog hint row and low labels down) | 809 to 848 |
| Plane-16 safe range (Ghostty places a symbol as designed only inside y −509.5 to 1994.5, measured in 4.5) | y −506 to 1994 | – | 328 to 329 |
| Side pieces that run on into the next row | 70 | 1.1 px | 329, 353 |
| Overlaps past a cell edge (Runic edges, title cells) | 62.5 (`RUN`) | 1 px | 195, 222 to 223, 784 to 788 |
| Old fit numbers (4.0 to 4.1 glyphs, not drawn in 5.0) | `OVER_X` 110, `OVER_Y` 70, `SHIFT_Y` 62 | 1.8, 1.1, 1 px | 89 to 91 |
| Whole-pixel edges | every edge at `CELL_T` − n × 62.5 or `CELL_L` + n × 62.5 | – | 189 to 197 |

**The codes and why they were chosen:**

- *Plane 16* (U+101090 to U+1012B7): Ghostty treats it as a "symbol" and keeps a glyph inside its cell. These are the outline, chip and option pieces and the small hint text. Rules: a glyph must stay inside x 0..1200 and y −506..1994. A blank cell right after one must be U+2800, not a space.
- *Unconstrained blocks:* Runic (U+16A0-U+16DF), Glagolitic (U+2C00-U+2C5F), Coptic (U+2C80-U+2C85), Canadian Syllabics (U+1400-U+167F) and Cyrillic Extended-B letters (U+A640-U+A666). Ghostty's `isSymbol` does not name them (cell.zig, 4.15), so a glyph there can reach the cell's top, bottom and sides and past them. They are used for full-height keys, labels and titles, and the moved text.
- All of these codes come only from "Brain R89" through `font-codepoint-map` in the test config.

**The font golden** (final/golden/font/, made by `bun final/font-golden.ts`) covers all 823 codes that "Brain R89" adds beyond `Brain` (none of Brain's codes is changed). For each code it holds:

- the outline points with their on-curve flags,
- each contour's direction,
- the advance and the bounds, one JSON file for each set,
- a PNG of the glyph in its 19 by 40 px cell, and a sheet of all of them (`sheet.png`, the order in `index.json`).

It also has the SHA-256 of BrainR89.ttf (`7953fdc5…ccae0c`), of Brain.ttf and of the Google Sans Code file. Glyphs for each set (and how many the golden screens use):

| Set | Glyphs | Used |
|---|---|---|
| canadian-titles-1.5x | 44 | 44 |
| canadian-raised-description | 94 | 23 |
| canadian-low-key-ends | 2 | 2 |
| canadian-low-key-letters | 94 | 7 |
| canadian-low-small-hint-text | 94 | 10 |
| canadian-low-mid-dot | 1 | 1 |
| canadian-low-labels | 39 | 0 |
| canadian-low-arrow-key-letters | 4 | 2 |
| cyrillic-labels | 39 | 10 |
| glagolitic-key-letters | 94 | 10 |
| coptic-arrow-key-letters | 4 | 4 |
| runic-key-ends | 2 | 2 |
| runic-panel-edges | 4 | 4 |
| p16-segment-outline | 16 | 16 |
| p16-chip | 10 | 10 |
| p16-option-box-selected | 10 | 10 |
| p16-option-box-outline | 10 | 10 |
| p16-small-hint-text | 94 | 19 |
| p16-mid-dot | 1 | 1 |
| Not drawn in 5.0 (kept in the font) | 157 | 0 |

The 157 not drawn: 4.1 box corners and wedges 8; 4.5 panel corner fills 6 + 2; v4 outlined keys 94 and key symbols 6; 4.4 panel band 8; 4.14 small capitals 39; old arrow keys 2 + 2. Low labels (39) are drawn only under an option box, and no 5.0 dialog has that.

**The pictures** (final/golden/pictures/, made by `bun final/pictures-golden.ts` from the raw outputs of the golden runs): 4 distinct pictures, the dialog's four corners, each 38 by 40 px RGBA, 2 cells by 1 row. They are sent 27 times each across the runs. `panelCornerPicture` (proto.tsx 1414 to 1456) makes them. `optionRowPicture` (proto.tsx 1302 to 1357) draws an outlined option row with a cursor, which no 5.0 dialog shows, so it sent none.

**The font check.** `bun final/check-font.ts` rebuilds the font from final/font/build-r89.ts (in row89/.fontcheck/) and compares it with the frozen file. On 2026-12-02 it said "EQUAL: the build gives the frozen font byte for byte" (SHA-256 7953fdc5af20e476d051d6e83de11c94e3c9bee5b596a2e0482bcfd199ccae0c). With a path, `bun final/check-font.ts other.ttf` compares another font glyph by glyph (codes, advances, contour points).

**Golden captures.** In final/golden/, one JSON file for each state and the list `states.jsonl`. Each file holds every cell of the screen (character, colors, bold, italic, dim, underline, inverse, width), the screen text, the prompt row, the kitty picture commands since the state before, and the whole key sequence from the start. `harness/golden.ts` makes them. A screen test replays the keys and compares.

There are 174 states: 58 each in the fullscreen layout at 210 by 60, the fullscreen layout at 160 by 44, and the classic layout at 210 by 60. Each size has 4 runs:

| Run | States | What it covers |
|---|---|---|
| `main` | 39 | Opus, the `fast` row, the short name "proj". Idle, the focus on each pill, c and f, the Model dialog at each control with values going round, Haiku with fast mode disabled, the fast mode values, Enter applied and the prompt taking keys, the Directory dialog at each option, Esc, the collapse, the pane fallback, the expand. |
| `nofast` | 7 | No `fast` row: no "fast mode" hint, two controls. |
| `longname` | 5 | The name "a-directory-with-a-long-name": the "truncate" hint and t. |
| `haiku` | 7 | Session model Haiku: no "fast mode" hint; Haiku chosen, so fast mode is disabled. |

No tree was refused in any run (row89/log/golden-*/debug.log). At 160 by 44 the band has 15 rows, so both dialogs take the one-row form there.

**Limits.**

1. The band's `[-]` mark stays (DEC-183; 4.18). A collapse closes the dialog.
2. In the forms without blank rows and in the one-row form (a band of 15 rows, as at 160 by 44), the dialog has no 69, 40 or 58 px spaces and no 1.5x title.
3. Not verified in Ghostty by measure: the moved glyphs reaching into the next row, the seams of the title cells, and the key glyphs at full height. Peter looked at each in the test window and approved 5.0.
4. In the headless terminal a picture row with kitty marks is two cells too wide at 210 columns. No 5.0 dialog draws an option picture, so the golden captures do not have that problem. The panel corners are 2-cell pictures.
5. The font and the codepoint map are needed. Without "Brain R89" the glyphs fall back to other fonts.

### Version 5.0: the final prototype (before Peter's last look)

Peter on 4.21 had three points:

1. Only one dialog for each pill. The Directory dialog opens with Enter, and so does the Model dialog.
2. Only the default look of each part, with no `v` key and no look hint.
3. "Directory", not "Folder".

What version 5.0 changes:

- **Removed:** the "Directory pill" (show) dialog and its key `s`, and the test dialog and its keys `g`, `n` and `p`, with their hints. Also removed: every look but the default one, the `v` key and its hint, and the floating site and the list probe (no hooks on `BesidePrompt` or `AbovePromptList`).
- **Kept:** the pane, for a collapsed band only (DEC-183).
- **Directory pill:** Enter opens the Directory dialog, and the hints are `open`, `copy`, `truncate` (only for a cut name), `close` and `toggle`.
- **Model pill:** Enter opens the Model dialog, and the hints are `open`, `fast mode` (only where it can act), `close` and `toggle`.
- **The Directory dialog:** title "Directory", description "The directory `<name>` of this session: open it or copy its path.", and the options say "directory" in place of "folder".
- **The font:** it now holds the 1.5x titles "Model" and "Directory" only (44 glyphs, U+1400 to U+142B; 11486 glyphs in all). The test config did not change.

Check run (`GOLDEN_DIR=row89/out/check50 bun golden.ts main full 210 60`): 39 states from idle through both dialogs, the wrap-around, Haiku and the disabled fast mode, Enter applied, Esc, the collapse, the pane fallback and the expand. No tree was refused, and the prompt took `Y` and `X`. The rows read:

- Directory pill hints: `[enter] open · [c] copy · [esc] close · [ctrl]+[x] [s] toggle`
- Model pill hints: `[enter] open · [f] fast mode · [esc] close · [ctrl]+[x] [s] toggle`
- Model dialog hints: `[↑/↓] move · [←/→] change · [enter] apply · [esc] close`
- Directory dialog hints: `[↑/↓] move · [enter] apply · [esc] close`

A golden run had started before Peter's look and was stopped at his request. Its 26 files were discarded; after his "go ahead" the freeze and the golden captures were made fresh (see "Final reference (version 5.0)").

### Version 4.21: previous and next, and the folder dialog's words

Peter on 4.20: "everything looks perfect". He made two small changes.

1. **The test dialog's pages.** N goes to the next page and P to the previous one. By the 4.17 rule, each hint shows only where it can act: "[n] next" on the first page, "[p] previous" on the second.
2. **The dialog of the directory pill.** It does not only open the folder: its options are Open in Finder, Open in Cursor and Copy path. The new title is "Folder", and the new description is "The folder `<name>` of this session: open it or copy its path." The `$.ui.ask` form of that dialog uses the same title. The font now holds the 1.5x title "Folder" (9 cells of two rows, U+1410 to U+1421). The title set now has 190 glyphs; "Open the folder" is gone. The test config did not change.

Run h92 (full 210 by 60, `run414.zsh`): the test dialog showed "[n] next" on page 1 and "[p] previous" on page 2, P went back and N went on. Run h93 (full 160 by 60, `looks413.ts`): the folder dialog's title rows hold U+1410 to U+1421, and its description row reads "The folder proj of this session: open it or copy its path." In both runs no tree was refused, and the prompt took `Y` and `X` (source: row89/out/h92-11 to h92-14 and h93-*-open-look1 .cells.json, row89/log/h92 and h93).

### Version 4.20: one font, and one word for each key action

**Point 1: Google Sans Code everywhere. It holds, and no letter set needed a change.**

| Part | Font | Evidence |
|---|---|---|
| The terminal text of the test window | "GoogleSansCode Nerd Font Mono", style "SemiBold", 16 pt, the same as Peter's own config | Test config row89/ghostty-config-r89font lines 9 to 11; Peter's ~/.config/ghostty/config lines 5 to 7. Ghostty's `+list-fonts` lists the face "GoogleSansCode NFM SemiBold" in that family. The file GoogleSansCodeNerdFontMono-SemiBold.ttf has that full name. |
| Every new letter set of "Brain R89" | The same file, GoogleSansCodeNerdFontMono-SemiBold.ttf (`mono` in font/build-r89.ts) | The small capitals (U+101141 to U+10115A, U+A640 to U+A666, U+1621 to U+1647), the small letters (U+101221 to U+10127E, U+15C2 to U+161F), the key letters (U+2C01 to U+2C5E, U+1562 to U+15BF), the mid dot (U+1012B7, U+1620), the 1.5x titles (U+1400 to U+14D9) and the raised description (U+1500 to U+155D) all take `mono.flatOutline`. |
| Not letters | Brain | The arrow keys are md icons of Brain. The pills and the shapes come from Brain or the build. |

- The three files have the same em and metrics: 2000 units, ascent 1932, descent −572, cap height 1432, x-height 1050. So a copied letter keeps the size of the terminal's letter. Example: the raised "e" has the same 36 points and width as the text font's "e", 562 units higher.
- A fallback to another font: none found. Every code the mod draws is either mapped to "Brain R89" in the test config, or is a character of Google Sans Code itself. The mapped ranges are U+16A0-U+16DF, U+E0D6-U+E0D7, plane 16, U+2C00-U+2C5F, U+2C80-U+2C81, U+1400-U+167F and U+A640-U+A666. The characters are ASCII, `·`, `›`, `─`, `↑↓` and the powerline arcs.
- The only characters the text font lacks are `⏎` (no longer used: the keys are words since 4.15) and Claude Code's own `⏵`.
- One note on weight: text the mod draws in bold (option titles, segment values) uses the terminal's bold face, GoogleSansCode NFM Bold. The glyph sets (labels, hints, title) are SemiBold, as the rule says.

**Point 2: one short word for each key action.** Peter: "enter: open, c: copy, esc: close".

| Where | Key | 4.19 | 4.20 |
|---|---|---|---|
| Directory pill | enter | open | open |
| Directory pill | c | copy path | copy |
| Directory pill | t | truncate | truncate (kept, Peter) |
| Directory pill | s | show | show |
| Directory pill | g | test groups | test |
| Directory pill | esc | leave | close |
| Directory pill | ctrl+x s | toggle | toggle |
| Model pill | enter | model & effort | open |
| Model pill | f | fast mode | fast mode (kept, Peter) |
| Model pill | esc | leave | close |
| Model pill | ctrl+x s | toggle | toggle |
| Open the folder | ↑↓ (key ↑/↓) | move | move |
| Open the folder | enter | open | apply |
| Open the folder | esc | close | close |
| Directory pill dialog | ↑↓ (key ↑/↓), space, enter, esc | move, select, apply, close | move, select, apply, close |
| Model dialog | ↑↓ (key ↑/↓) | control | move |
| Model dialog | ←→ (key ←/→) | value | change |
| Model dialog | enter, esc | apply, close | apply, close |
| Test dialog | ↑↓ (key ↑/↓), space | move, select | move, select |
| Test dialog | ←→ (key ←/→) | value | change |
| Test dialog | enter, esc | apply, close | apply, close |
| Test dialog | n | option forms / labeled groups | next |

The choices:

- **enter.** On a pill it opens a dialog: "open". In a dialog it applies the choice and closes (Peter's rule of 4.13): "apply" in every dialog, also in "Open the folder". That is the same action there, and the option titles already say "Open in …".
- **↑↓ and ←→.** ↑↓ moves the cursor in every dialog: "move". ←→ changes a value: "change".
- **The arrow keys (Peter).** In the dialog hint rows only, the keys read `←/→` and `↑/↓`: three cells in one key outline, in place of the one md icon of 4.15. The pill hint rows have no arrow hint. The arrows are Google Sans Code's own: U+2190 to U+2193 are in GoogleSansCodeNerdFontMono-SemiBold.ttf. Their letter part spans y 418 to 1358, like the key "e" (405 to 1224). They are key letters at U+2C82 + (code − 0x2190), and 9 px lower at U+1648 + (code − 0x2190) for the moved hint row. The slash is the key letter "/".
- **t and f.** Peter keeps "truncate" and "fast mode" as they were.
- **ctrl+x s stays "toggle".** In focus mode it does what esc does. If Peter wants no two hints for one action, it can go.

Run h89 (full 210 by 60): no tree was refused, and the prompt took `Y` and `X`. With "fast" (before Peter kept "fast mode") the model pill's hint row read `[enter] open · [f] fast · [esc] close · [ctrl]+[x] [s] toggle`; run h90 reads `[enter] open · [f] fast mode · [esc] close · [ctrl]+[x] [s] toggle` and, in the test dialog, `[↑↓] move · [space] select · [enter] apply · [esc] close · [n] next · [v] look 2/18` (source: row89/out/h90-01-210x60-focus-model.cells.json and h90-07-210x60-groups-look2.cells.json). For the arrow keys the font changed (11660 glyphs), and the test config now maps U+2C80-U+2C85 (4.19: U+2C81). The main session must install the font, and Peter must open the window again. Run h91 (full 210 by 60): the model dialog's hint row reads `[↑/↓] move · [←/→] change · [enter] apply · [esc] close · [v] look 1/18`, and the Directory pill dialog's `[↑/↓] move · [space] select · [enter] apply · [esc] close · [v] look 1/18`; no tree refused (source: row89/out/h91-02-210x60-model-look1.cells.json and h91-15-210x60-show-look1.cells.json row 51).

### Version 4.19: Peter's spacing rule in every dialog

Peter's rule for all dialogs:

- 69 px from the title group to the first item, and from the last item to the key hints.
- 40 px between two options.
- 58 px between control groups and segment controls.

The dialog place is settled: the band with its `[-]` (DEC-183). The pane is used only while the band is collapsed. Look 1 is now "in the band (DEC-183), labels above in small capitals".

**Why the rule needed more than whole rows.** An option box sits 20 px into its top and bottom rows, so its padding inside is even and two boxes are 40 px apart. A row is 40 px. So a dialog that starts or ends with an option box had 40 + 20 = 60 px there (4.17).

**What version 4.19 changes.** Three new sets of glyphs move text 9 px inside its row, at codes Ghostty draws with no constraint (Canadian Syllabics):

1. **The description, 9 px higher.** It applies where the first item is an option box (Open the folder, Directory pill, the second test page). Glyphs U+1500 + (code − 0x21), the text font at its normal size.
2. **The dialog's hint row, 9 px lower.** It applies where the last item is an option box. Glyphs: key ends U+1560 and U+1561, key letters from U+1562, arrow keys U+15C0 and U+15C1, small text from U+15C2, mid dot U+1620.
3. **A label 9 px lower** (capitals 38 px below the row top), for a label under an option box. Glyphs from U+1621.

In addition, the segment control's bottom line moved 1 px up. The free part under it is now 29 px, as over its top line, so 29 + 40 = 69 px to the hints. The space inside the control under the chip is 1 px smaller.

**The spaces now (at 2x, from the glyph geometry):**

| Dialog | Top | Between items | Bottom |
|---|---|---|---|
| Model | 69 px (blank row, label at 29 px) | 58 px from the model control to the effort and fast mode labels (29 + 29); 57 px between effort and fast mode side by side | 69 px (29 + 40) |
| Open the folder, Directory pill, Test page 2 | 69 px (9 + 40 + 20) | 40 px between options (20 + 20) | 69 px (20 + 40 + 9) |
| Test page 1 (labeled groups) | 69 px (blank row, label at 29 px) | 40 px between options; 58 px from the option group to the PATH label (20 + 38) | 69 px (29 + 40) |

The label to its own item is 23 px to a segment control's line and 14 px to an option box. The low label is 14 px to the line under it.

Version 4.19 compromises:

1. **Effort and fast mode side by side are 3 cells apart: 57 px, not 58 px.** A cell is 19 px wide. 58 px would need a segment glyph whose side line sits 1 px into its cell.
2. **The moved glyphs reach into the row above or below.** The raised description reaches into the title row by up to 9 px, and the lowered hints reach into the panel's bottom border row. Ghostty draws all cell backgrounds before the glyphs, so that should show. UNVERIFIED in Ghostty.
3. **Two option groups one after the other are not handled.** No dialog has them. With a low label, the next box's top edge would come within about 5 px of the label.
4. **The one-row form and the forms without blank rows use the plain glyphs.** They have no 69 px spaces.
5. **The font and the config changed.** The font has 11652 glyphs. The test window's config now maps U+1400-U+167F (4.18: U+157F) to "Brain R89". The main session must install the font, and Peter must open the window again.

### Version 4.18: the title fixed and smaller, and the band's `[-]` mark

Peter on 4.17 (screenshots of 06:35:46 and 06:36:25) made two points. The large title looked odd and was too big. The `[-]` mark is still drawn to the right of the dialog, and a click on it hides the dialog.

**Point 1, the title.**

- The cause: 4.17 cut each title letter into parts with the build's `piece`, which makes each part with `contour`. `contour` turns every contour clockwise, as the outline shapes need. The counters of a letter (the hole in o, e, d) must turn the other way, so they were filled: the "o" of "Model" was a dot.
- The fix: the title parts now keep the direction of the font's contours. The `Model` cells hold contours of both directions (check418.ts).
- The size: Peter asked for less than twice. At 1.5 times a letter is 1.5 cells wide, so one cell holds parts of two letters. A set of glyphs for each single letter cannot do that. But the dialog titles are fixed words, so the font now holds each whole title at 1.5 times, cut into cells of two rows.
  - Five titles, 218 glyphs, at U+1400 to U+14D9 (the 4.17 set of 376 glyphs is gone).
  - The capitals are 34 px high, centered on the seam of the two rows.
  - Cost: one more row per dialog, and one glyph set for each title. A title not in the list is drawn plain.
- Twice the size was not required: two rows hold up to about 1.9 times (ascender to descender 1.5 × 2504 = 3756 of 5000 units).

**Point 2, the `[-]` mark: it cannot be removed in Claude Code 2.1.334.** The evidence:

- The mark is not a render site. The 34 render components of the type file (`RenderComponent`) have none for the band's chrome, the mark or a frame. So no `ui.render` hook can answer it.
- In the binary, the band draws the mark as `!sn&&Gn&&e(Uge,{onCollapse:()=>xr(!0)})`:
  - `sn` is the collapse state.
  - `Gn` is "a mod drew something here".
  - `Uge` is a Box with `position:"absolute",top:0,right:1` holding a button `label:"[-]"` whose action collapses the band.
  - The five columns are `Wge=5`. No prop, setting or call is in that condition.
  - It is drawn after the mod's tree, so it paints over it.
- `AbovePrompt` props are read-only: `isCollapsed` is "True while the person has collapsed the band". The docs say "Your mod can't expand it". No `$.ui` call collapses or expands the band; only the person's keys `abovePrompt:toggle` (ctrl+x ctrl+a) or the mark do.
- A collapsed band draws its own row, "▸ plugin panel hidden · ctrl+x ctrl+a or click to show" (component `I3`), so collapsing does not remove the chrome either.
- A tree 5 columns wider than `bodyColumns` (probe `R89_WIDE=1`, run h77wide): the tree is cut at the body's width, and `[-]` is still drawn.
- The other sites:
  - Pane: its frame has the engine's close mark.
  - `BesidePrompt` float: limited by the constants `$7e=8` and `V7e=40` (4.13), not by a prop.
  - `Underlay`: shows only on blank cells, takes no keys.
  - `Placed`: a row at the transcript's end that scrolls with the conversation. In a short transcript it sits under the logo at the top, not above the prompt.
  - The docs' site table lists no other site.

**A suggestion to verify: a Pane with no mark above the prompt.** Peter passed on Gemini's claims. Each, checked:

| Claim | Holds? | Evidence |
|---|---|---|
| `$.ui.open({ id, title, focus: true, closeOnEscape: true, rows: 8 })` gives the pane the keys, hotkeys and Esc | In part | `focus` is "a request, not a grant": the pane gets the keys "only while the prompt has the keys over an empty composer". With text in the prompt (run h83, `hello`) every pane said `isFocused: false`. `closeOnEscape` closes it with Escape. `rows` is "a request, not a grant" for the inline seat, and the dock ignores it. |
| The pane has no `[-]` | True, but it has a mark | The pane has no `[-]`. It has the engine's close mark `✕`: on the top line of its round frame when inline (`╭──…──✕─╮`), and on a row of its own when docked. The type file says "the close mark sits on a row of the frame's own". No open option turns off the frame or the mark. The options are `id`, `title`, `focus`, `closeOnEscape`, `holdToasts`, `backgroundColor`, `rows`, `columns`, `placement` (`widget` or `full`) and `wait`. |
| Under 144 columns (110 after one open) the pane stacks above the prompt; wider, it docks at the right | False | 144 and 110 decide whether a pane the mod opens by itself is placed at all: "Unasked it is placed from 144 terminal columns (110 for an id the person …)". Where it sits is another rule: `dock` "beside the transcript (the terminal in fullscreen from 110 columns), or `inline` above the prompt". Both web sources say the same about 144 and 110 (the skill file: "A pane your mod opens by itself … appears only in a terminal 144 columns wide, 110 after the user has opened it once"). |
| A prop or setting puts the pane above the prompt at any width | False | `placement` takes only `widget` (desktop) and `full` (the whole window). No dock, side or inline option exists. |

Runs h83 (`looks-pane.ts`, `R89_DIALOG=pane`):

| Run | Layout and width | Pane |
|---|---|---|
| h83p1 | Fullscreen, 210 (Peter's) | `placement: "dock"`, 89 columns at the right, ✕ on its first row |
| h83p2 | Fullscreen, 140 | `dock`, 62 columns |
| h83p3 | Fullscreen, 100 | `inline` above the prompt, in a round frame with ✕ |
| h83p4 | Classic, 210 | `inline`, 206 columns, round frame with ✕ |

So at Peter's width in fullscreen a Pane does not give the dialog look: it docks at the right. Above the prompt (below 110 columns, or in the classic layout) it has a frame and a close mark of the engine's. The ✕ is the close action, which Peter accepts for a mark, but the frame is drawn round the dialog's own panel.

**A second claim to verify: `AbovePromptList` in the prepend tier removes the mark.** It does not.

- `AbovePromptList` is a render site (it is in the list of 34; the docs add "Requires Claude Code v2.1.323 or later"). A hook "hides or reorders" the band's rows "and wraps them by answering around it". The type file names no tier that a hook on it needs: "an organization's mod wins by the chain's order".
- The tiers: the chain runs the prepend tier (the built-in guard, the mods in `prependPlugins` and other organization mods), then the mods a person installs, then `appendPlugins`, then the other built-in mods. `prependPlugins` and `appendPlugins` have the scope "User or managed". Claude Code reads them from user settings "only on a machine with no managed settings or `managed-mcp.json` file, in a session whose credential isn't a Team or Enterprise `/login`"; never from project or local settings.
- The binary draws the mark in the band itself, beside whatever the hooks settled to (`!sn&&Gn&&e(Uge,…)`, where `Gn` is "something was drawn"). It is not part of any hook's tree, so no tier can answer it away.
- The test (`R89_LIST=1`: no `AbovePrompt` row; the `AbovePromptList` hook answers the whole dialog):
  - h84l1 (fullscreen 210 by 60) and h84l2 (classic 210 by 60), mod in the user tier: the list hook drew the dialog (`rows: 0`, 205 columns), no tree was refused, and `[-]` was still on the first row.
  - h84l3 (fullscreen 210 by 60) with `prependPlugins: ["brain@inline"]` in the throwaway user settings: the log says "tier prepend", the dialog drew, and `[-]` was still there.
- So nothing is gained, and no look was built for it. A list hook would also take the other plugins' rows out of the band unless it carries them.

**What the prototype now does with the mark.** A click on `[-]` (or ctrl+x ctrl+a) collapses the band. The dialog then was hidden but still took every key. Now:

1. The collapse closes the dialog, as Esc does. The mod sees `isCollapsed` turn true.
2. While the band stays collapsed (it stays so until the person expands it), a dialog opens in a pane. The pane's own mark is its close action, which Peter accepts.
3. When the band is expanded again, dialogs open in the band again.

Run h82 showed each step: `band.collapsed {"isCollapsed":true}`, "band collapsed: the dialog closes", "dialog model (in a pane: the band is collapsed)", `pane.open {"isPlaced":true}`, Esc, `band.collapsed {"isCollapsed":false}`, and "dialog model" in the band. At 160 columns in the fullscreen layout the pane docks beside the transcript.

Version 4.18 compromises:

1. The `[-]` mark stays while a dialog is in the band. A product without it needs Claude Code to add a band prop or a site for it.
2. The title glyphs exist only for the five fixed titles.
3. The font changed (11326 glyphs). The test window's config is unchanged: its map U+1400-U+157F covers the new codes.

### Version 4.17: one hint color, hints that can act, space A, option forms and a larger title

Peter on 4.16: "The hints look great". He gave six changes:

| Point | Peter | Version 4.17 |
|---|---|---|
| 1 | The key outline, the key text and the hint text in one color | Done: all in the hint text gray `#7f848e`. |
| 2 | The key radius 2 px larger | 630 units, 10.1 px (4.16: 8.1 px). The lines stay 3 px on whole pixels. |
| 3 | A hint only when its action can do something now | Done (conditions below). While a dialog is open, the statusline also hides the pill hints, because the dialog takes every key. That gives the band 2 more rows. |
| 4 | Space A restored at the top and the bottom of every dialog | Model dialog and the first test page: restored. Open, Directory pill and the second test page: 60 px each, the limit with whole rows (see below). |
| 5 | An option with a title and a description, a title only or a description only | Done. An option box has a title row and a description row, each only where it has text. The second page of the test dialog (`g`, then `n`) shows all three forms. |
| 6 | A larger dialog title | Done: twice the text size, across two rows (see below). |

**The hint conditions (point 3):**

| Where | Hint | Shows when |
|---|---|---|
| Directory pill | open, copy path, show, test groups, leave, toggle | Always |
| Directory pill | truncate | The folder name is longer than 11 characters, so the cut changes it. In the test project ("proj") it does not show. |
| Model pill | model & effort, leave, toggle | Always |
| Model pill | fast mode | The `fast` row is there and the session model is not Haiku |
| Open the folder, Directory pill, Model | All their hints | Always: each has two or more items, and Enter and Esc always act |
| Test, page 1 | select | The cursor is on an option |
| Test, page 1 | value | The cursor is on the segment control |
| Test, both pages | n (the other page), move, apply, close | Always |

**The spaces (point 4), at 2x, from the glyph geometry:**

| Dialog | Top: text group to first item | Bottom: last item to the key hints |
|---|---|---|
| Model | 69 px (blank row and 29 px to the label's capitals) | 68 px (28 px and the blank row) |
| Test, page 1 (labeled groups) | 69 px (to the label) | 68 px (from the segment control) |
| Open the folder, Directory pill, Test page 2 | 60 px (blank row and 20 px to the option box) | 60 px (20 px and the blank row) |

For the top space, the labels moved to codes that Ghostty draws with no constraint (Cyrillic Extended-B letters, U+A640 to U+A666). Now their capitals can start 29 px below the row top, as a control's outline does. A glyph at a plane-16 code could not go that low.

**Why the option dialogs stay at 60 px.** In 4.15 the keys became as high as the row, so the hint row's content now starts at the row top. With equal boxes and 40 px between them (space B), the free parts of the first and the last box rows add up to 40 px. Top and bottom together are then 2 blank rows plus 40 px: 60 + 60. Other ways:

| Way | Top | Bottom | Cost |
|---|---|---|---|
| Box edges 29 px into their rows | 69 px | 69 px | 58 px between the boxes, about the 57 px between two segment controls; each box 18 px lower |
| First box edge 29 px | 69 px | 51 px | The bottom is lower still |
| One more blank row each | 80 px | 80 px | 2 rows more than the band has |

**The larger title (point 6).** A terminal has one text size: Text `size` is ignored there, as 4.14 found. So the title is the text font's letters at twice the size, across two rows and two cells for each letter.

- Each letter is four glyph pieces: top left, top right, bottom left, bottom right.
- The pieces are cut at the measured cell edges, each 1 px past its edges, so no seam opens.
- They sit at Unified Canadian Aboriginal Syllabics, U+1400 + (ASCII code − 0x21) × 4 + piece. Ghostty draws these codes with no constraint.
- The capitals are 46 px high, in the middle of the two rows.
- Cost: 376 glyphs (94 characters × 4), one more row for each dialog, and two cells for each letter. Each form of a dialog first tries the large title, then the plain one; the one-row form keeps the plain title.
- The first test page has no description, so that it fits 20 rows.

The test window's config now also maps U+1400-U+157F and U+A640-U+A666 to "Brain R89".

**Rows.** 210 by 60: the band has 23 rows. Model 20, Directory pill 20, test page 1 20, test page 2 18, all with the large title and both blank rows. Peter's band of 20 rows fits them too. 160 by 44: the band has 15 rows, so the dialogs take the one-row form (7 or 8 rows) with the plain title.

Version 4.17 compromises:

1. The option dialogs keep 60 px at the top and the bottom (table above).
2. UNVERIFIED in Ghostty: the four title pieces meet with no seam, and the label and title codes show at the designed place.
3. The font changed (821 new glyphs in all; 11484 glyphs) and the test window's config changed. The main session must install the font, and Peter must open the window again.
4. At 210 columns the headless terminal still draws a dialog with an outlined option box two cells too wide (the 4.11 kitty marks). At 160 columns it is clean.

### Version 4.16: the key hints on one center line

Peter on 4.15 (image 26) gave four points:

1. An empty row after the hint row.
2. Smaller key text, with the space above and below it the same as the space at its sides.
3. The hint text the same size as the key text.
4. The key, the hint text and the mid dot on one center line.

**The measures in image 26.** A row is 32.5 image pixels (the pill row starts at y 12 and the hint row at y 77, two rows lower), so the image is 0.81 of the 2x size.

- The `enter` key's outline spans y 77 to 109 and x 25 to 135.
- Its letters span x 42 to 118 and y 90 to 99 (x-height).
- Space at the sides: 15 and 14 image px, about 18 and 17 px at 2x.
- Space above the letters: 10 image px (12 px). Below them: 8 image px (10 px).
- The hint text "open" sits at y 94 to 107, and the mid dot at y 91 to 95. So the text and the dot sat lower than the key's letters.

**Points 2 and 3 cannot both hold at today's side space.** A key is 40 px high, as Peter asked in 4.15. Without its two 3 px lines that leaves 34 px. A side space of 16 to 18 px above and below the text would leave 0 to 2 px for the text. So version 4.16 makes the space the same on all four sides at the size Peter asked for (point 3):

- The key text and the hint text share one size, the labels' 73 %. The x-height is 770 units (12.3 px); a capital would be 16.8 px.
- Space above and below the x-height: 678 units (10.8 px) to each line.
- Space at the sides: 666 units (10.7 px) from the side line to the ink of an "e". The side line moved into the end cell (outer edge at x 568.5, on a whole pixel).
- The key outline is unchanged: 40 px high, 3 px lines, radius 8.1 px.

**Point 4.** The center line is the middle of the cell (y 814). The key letters, the hint text (baseline 429) and a new mid dot glyph (U+1012B7) all center on it. The arrow keys are as high as the x-height and center on it too.

**Point 1.** In focus mode the statusline is the pill row, an empty row, the hint row and an empty row: 4 of its at most 5 rows. With fewer rows:

| Rows | What shows |
|---|---|
| 3 | The pill row, an empty row, the hints |
| 2 | The pill row and the hints |
| 0 | Nothing |

A terminal of 20 rows gives the statusline 3 rows, and one of 18 rows gives it 2.

**Letters closer together: researched, not built.** A terminal draws one character per cell, and a cell is 19 px wide at 2x. A Text `size` is ignored on the terminal. The `StatusLine` site draws only `Box`, `Text` and `Link`, so a picture of the text is not possible there. Ghostty lets a symbol glyph spread to a second cell only when a blank follows it, so it cannot narrow text. The ways that remain:

| Way | Result |
|---|---|
| Two letters in one glyph (one per pair of letters) | Two letters fit in 19 px only at half width. At the 73 % height they become condensed letters (68 % of their width); at a uniform 50 % the x-height is 8.4 px. |
| Three letters in two cells | Each cell holds one and a half letters, so a letter is cut at the cell edge. That can show a seam on partial pixels, and it needs about 3400 glyphs. |

Neither is clean, so the hint text keeps one letter per cell. It reads letter-spaced, as in image 26.

Version 4.16 compromises:

1. The space inside a key is 10.8 px on all sides, not the 16 to 18 px of 4.15's sides. See the reason above.
2. The font changed (4.16: 406 new glyphs), so the main session must install it again. The test window's config did not change.
3. The letters of the hint text stay one per cell.

### Version 4.15: the key hints

Peter gave six points on the key hints under the pills and in the dialogs.

| Point | Peter | Version 4.15 |
|---|---|---|
| 1 | An empty row between the pills and the hints; the hints at the left edge | Done. In focus mode the statusline is the pill row, an empty row, then the hint row: 3 of its at most 5 rows (R4.6). With two pill rows it is 5. The hints start at the left edge of the statusline, not under their pill. |
| 2 | The key outline as high as a pill, as wide as its text; key names as words | Done. A key is the whole cell high (40 px at 2x, as a pill's fill). It is one cell for each letter plus an end cell on each side: `esc` is 5 cells (95 px), `enter` 7 cells. Its letters are at the normal text size (x-height 16.8 px). The keys are `enter`, `esc`, `ctrl` and `space`, the words of Claude Code's own hints ("Enter to confirm · Esc to cancel"), in lower case as Peter asked in 4.1. The arrow keys stay one cell (↑↓, ←→). The dialogs' hint row uses the same keys. |
| 3 | More space between the text and the outline | Across: 16 px from the side line to the edge of the end cell, plus the letter's own space. Up and down: the letters move up 4.6 px so that the x-height is in the middle, 8.6 px from each line. Before, the gap was about 380 units (6 px) round a smaller letter. |
| 4 | The corner radius 2 px larger | 505 units, 8.1 px (4.14: 380 units, 6.1 px). The line is 3 px, on whole pixels. |
| 5 | The hint text at the label size, not capitals | Done: small letters at the label's scale (73 %, x-height 12.3 px), on the text baseline. They are glyphs at U+101200 + the ASCII code. |
| 6 | A mid dot between the hints | Done: `·` in the hint color, with two blank cells on each side. |

**How the full-height key is drawn.** A glyph at a plane-16 code cannot reach the top 70 units of its cell, so a line at the cell top is impossible there. Ghostty puts its symbol constraint on "anything in a private use area, and anything in several unicode blocks" (arrows, dingbats, emoticons and other symbol blocks). So the key letters are at Glagolitic codes, U+2C00 + (the ASCII code − 0x20), and the arrow keys at Coptic U+2C80 and U+2C81. Ghostty draws those blocks with no constraint. The test window's config (row89/ghostty-config-r89font) now maps U+2C00-U+2C5F and U+2C80-U+2C81 to "Brain R89". The key ends at U+16D4 and U+16D5 (Runic) are redrawn at the full height.

**A low terminal.** The forms, roomiest first:

1. The pill row, an empty row, the hints.
2. The hints in the empty row's place, with no empty row.
3. No hints.

In a terminal of 18 rows the statusline has 2 rows, so the hints take form 2. In 14 rows the statusline has 0 rows and nothing draws. While a dialog leaves the band short of rows, the statusline gives its hint rows back, as before.

Version 4.15 compromises:

1. In form 2 (2 statusline rows) the hints have no empty row above them. The other way is no hints at all. Say if Peter wants that.
2. The font changed (405 new glyphs), and the test window's config changed. Peter's window must be opened again after the main session installs the font.
3. UNVERIFIED in Ghostty: the Glagolitic and Coptic glyphs drawn from "Brain R89" at full height with no seam. The letters with an ascender (t, f, l) come within about 0.6 px of the top line.

### Version 4.14: the space above and below the controls, and labels in small capitals

Peter on 4.13 gave three points:

1. The space between the title group and the first segment control, and between the last control and the key hints, was wrong.
2. The labels go above each control: all caps, smaller if possible, and dim gray, also when the control has the focus.
3. Groups of options use the same label when a dialog has more than one group, or a group mixed with segment controls.

**The cause of point 1.** In 4.13 the model dialog with three controls and labels to the left took 22 rows. Peter's window gives the band 20 rows, so the dialog took the form without blank rows. Space A then shrank from 69 px to 29 px at the top and from 68 px to 28 px at the bottom.

**The fix.** With labels above, three stacked controls take 25 rows. So a new form sets the effort control and the fast mode control side by side, 3 cells apart. That is 57 px, the same as space B between two controls. The dialog then takes 19 rows with both blank rows, which fits Peter's 20. The forms, roomiest first:

1. Stacked with blank rows (25 rows).
2. Side by side with blank rows (19 rows).
3. The same two without blank rows.
4. One row for each control.

Up and Down still go model, effort, fast mode.

**The label.** The terminal has one text size: the type file says of Text `size`, "The terminal has one size and ignores it". The mods API has no other size, and a Text cannot hold escape sequences. So the smaller letters are glyphs of the prototype font, at their own codes, as the key letters are.

- Small capitals A–Z, 0–9, `&`, `-` and `/` sit at U+101100 + the code of the capital (U+101141 is A).
- Each is the capital of the text font scaled to the x-height: 1432 to 1050 units, 73 %, 16.8 px high at 2x.
- They sit low in the cell (baseline at y −480) and inside the plane-16 range (union of the boxes: x 178 to 1041, y −500 to 872).
- The color is the dim gray `#7f848e` of the key hints, the same with or without the focus.
- A space in a label is U+2800.

**The spaces now (at 2x, from the glyph geometry):**

| Space | 4.11 target | 4.14 |
|---|---|---|
| Description to the first control group (the label's top) | A: 69 px | 64 px: the blank row and 24 px of the label row. The label cannot sit lower: a plane-16 glyph cannot reach below y −506. |
| Description to the first control's outline | 69 px | 109 px (the label row is between them) |
| The label to its control's outline | – | 28 px (segment control); 19 px (option box) |
| The last control to the key hints | A: 68 px | 68 px |
| Between two stacked controls | B: 57 px | 52 px to the next label; 97 px outline to outline |
| Between effort and fast mode, side by side | B: 57 px | 57 px (3 cells) |

**Point 3, the test dialog.** Press `g` on the directory pill to open "Test: labeled groups". It has a single-select group "OPEN IN" with two options without a description (3 rows each), and a segment control "PATH" (name, home, full). Each has its label above it. Up and Down move over the two options and the control. Space chooses an option, Left and Right change the value, and Enter applies and closes. It takes 20 rows. An option with no description has no description row.

**The looks:**

1. Default: labels above in small capitals. It floats where the dialog fits, else it uses the band.
2. Labels to the left.
3. Floating at the limit of 40 by 8, cut.
4. The band with labels above.

Rows: the model dialog takes 19 (210 by 60: 19 of 23; Peter's window: 19 of 20), and 25 where the band has room, as in the classic layout. In 160 by 44 the band has 15 rows, so the model dialog takes the one-row form (8 rows). The test dialog takes 20 and the "Directory pill" dialog 19.

Version 4.14 compromises:

1. Space A to the label is 64 px, not 69 px. Smaller letters would sit lower: 55 % gives 68 px, but at 12.6 px high.
2. Effort and fast mode sit side by side in a band of fewer than 25 rows. Up and Down still treat them as a list.
3. The font changed (215 new glyphs), so the main session must install it again.
4. At 210 columns the headless terminal draws a picture row two cells too wide (the kitty marks of 4.11). So a dialog with an outlined option box breaks into old rows there. At 160 columns the same dialog is clean (run h56). Ghostty counts those marks as marks, so the dialog is not broken in a real window.

### Version 4.13: Peter's ten points on 4.12

Peter gave ten points on version 4.12 (image 25, the model dialog with the `[-]` mark), and three more while the work ran. What changed, point by point:

| Point | Peter | Version 4.13 |
|---|---|---|
| 1 | A pill at the level warning has the fill `#f58130` | Done in the prototype's pill colors (DEC-182). The agent's choice: text and used progress `#fff1e6`, a warm white as the pink level has; free progress `#b85f22`, the fill at about 75 %, as the old track was. The harness made no pill reach the warning level, so it is not checked on screen. |
| 2 | Option titles white, selected or not | Done: `#ffffff` |
| 3 | Segment values white, chosen or not | Done: `#ffffff` |
| 4 | No `[-]` mark next to the dialog | Not possible at full size. See "The `[-]` mark and the floating dialog" below. |
| 5 | The model pill shows its effort | Done. The cause: no source named the level. There was no turn yet, the `Welcome` text was only "Opus 5.5", and the throwaway settings held no saved level. DEC-151 then shows no effort segment. The prototype now falls back to `medium`, the default level of each model (RES-302). This changes DEC-151 and needs a decision. |
| 6 | Fast mode as a segment control, if it can be used | Done: "on" and "off", the words of Claude Code's own `/fast on` and "Fast mode ON". It shows only when `$.config.list()` has the `fast` row. The launcher and the harness now set `CLAUDE_CODE_SKIP_FAST_MODE_ORG_CHECK=1`, so the throwaway window has that row (RES-302 run f2). |
| 6a | While Haiku is chosen, fast mode is disabled | Done: the label, the values and the chosen value are dim gray (`#7f848e`), and the chosen value is a chip of the container gray `#393d46`, not pink. Up and Down skip the control. Enter makes no fast mode call. This also prevents the side effect in RES-302: fast mode on from Haiku moves the session to Opus 5.5. |
| 7 | Labels above or to the left of the segment controls | Both are looks. Look 1 (the default) has the labels to the left. Look 2 has them above. Left is the default because it adds no rows. The model dialog with three controls takes 22 rows; labels above make 25. Peter's window gives the band 20 rows, so with labels above the dialog falls back to the one-row form. |
| 8 | A title and a description that do not repeat the key hints | Model: "Model" / "The model, its effort and fast mode, from the next turn on." (with no `fast` row: "The model and its effort, from the next turn on."). Directory: "Open the folder" / "Where the folder `<name>` of this session opens."; "Directory pill" / "What the pill shows in this session." |
| 9 | Enter applies, closes the dialog and gives the prompt its input | Done. Enter ends the focus mode. The next typed key goes into the prompt (`hello` then `helloY`). Esc still closes to the pill focus. |
| 9a | No confirmation for anything chosen in a dialog | Each action logs the exact call that applies it with no question or dialog of Claude Code (table below). The prototype does not make the call. |
| 10 | Left and Right go round | Done in each segment control: from the last value to the first, and back. |

The calls that apply each choice with no confirmation (RES-302), as the prototype logs them:

| Choice | Call | Side effect |
|---|---|---|
| Model | `$.config.set({ key: "model", value: "<alias>" })` | Also saves the model as the default for new sessions. Applies to the next request, also in a running turn. |
| Effort | `$.command.run({ command: "effort", args: "<level>" })` | Saves the level as the default for that model (`max`: this session only). In a turn it waits for the turn end. |
| Fast mode | `$.config.set({ key: "fast", value: true \| false })` | Writes `fastMode`. Not called while Haiku is chosen. |
| Open in Finder, Cursor | `$.process.run(["/usr/bin/open", …])` (RES-299) | None |
| Copy path | `$.ui.copy(path)` | None |
| What the directory pill shows | `$.state.set` for this session | None |

`/model` and a bare `/fast` are not used: they open Claude Code's dialogs (RES-302).

**The `[-]` mark and the floating dialog.**

- The band always has the mark. The docs say: "while the band is expanded, Claude Code draws this mark at the right end of its first row", and the type file says "of its own the engine draws a `[-]` beside the tree". No prop of `AbovePrompt` turns it off. Its props are `hasSurvey`, `isCollapsed`, `isWorking`, `maxRows`, `bodyColumns`, `scroll` and `view`. The mark appears only while a mod draws in the band.
- A `Pane` also has a mark of the engine's: its close mark on the frame. The `Underlay` shows only where the interface is blank, so the transcript's text covers it. It takes no `Image` and hears no key. A `Placed` row is a row in the transcript and scrolls with it.
- Peter chose the floating box. Only one site has it: a `BesidePrompt` cell whose outermost Box is `position: "absolute"` with `anchor: "above"`. That Box "moves nothing" and "paints over its own cell, the transcript and blank space", so the transcript is covered, not moved. The relation is kept "as its layout moves, with no hook run", so a scroll of the transcript does not move it. The site "never has the keys", so the keys still come through `ui.key` at the prompt, as before.
- The limits: the site is raised only in the fullscreen layout. A cell holds only `Box`, `Text` and `Client`, with no `Image` and no `hover`. The floating Box reaches at most `floatRows` rows above the prompt and `floatColumns` columns in from the right edge. In Claude Code 2.1.334 these are `min(8, rows / 3)` and `min(40, columns)`. Peter's window of 210 by 60 gets 8 rows and 40 columns. The model dialog needs about 65 columns and 20 rows.
- So the full dialog cannot float. Looks 1 and 2 float the dialog where it fits, and otherwise draw it in the band, with the mark. At the sizes tested, it never fits, so they draw in the band. Look 3 floats at the limit and is cut, so Peter can see the form. Look 4 is the band. In the classic layout every look draws in the band.
- Mods in the wild: no mod found that hides the mark or floats a dialog. The band mods found draw rows in the band (hamzafer/claude-code-mods, the band-order spec).

Version 4.13 compromises:

1. The `[-]` mark stays in the default look. A dialog without it needs Claude Code to raise the float limits of 8 rows and 40 columns, or to add a band prop that hides the mark.
2. The effort fallback `medium` departs from DEC-151.
3. The test window now skips the fast mode org check. Only with that check skipped does it list the `fast` row.
4. While checking the launcher, I ran `launch.zsh --dry`. That flag stands in for the API; it does not stop the window. So one test Ghostty window opened (run 20261202-054258-fullscreen-band, stand-in API, throwaway home, no model request). Closing it was refused by the session's permissions, so it is still open for Peter to close.

### Version 4.12: the directory dialog did not open in a wide window

Peter on version 4.11, in Ghostty: Enter on the selected project pill (the directory pill) no longer opened its dialog.

**The cause.** Claude Code refuses a whole tree that has more than 2097152 bytes of `Image` source. When it refuses the tree, the mod draws nothing, so no dialog shows. In version 4.11, an option box with an outline had its top and bottom rows as pictures as wide as the box. Each row was 3040 bytes per cell (19 by 40 pixels, 4 bytes each). Peter's window has 210 columns, so a box is 203 cells wide. One outlined box was 2 × 203 × 3040 = 1234240 bytes. "Open the folder" has two outlined boxes (the two options that are not chosen), so the tree had 2468480 bytes, plus 24320 for the panel's corners. At 160 columns (the harness size of 4.11) the tree had 1824000 bytes and passed. The limit is passed at about 180 columns.

**The evidence.**

- Peter's run log has the refusal at the moment of the key: `ui.render (AbovePrompt): a hook returned a tree that does not validate (more than 2097152 bytes of Image source in one tree)`. The events log shows `"columns":210`.
- The harness shows the same failure at 210 by 60 with 4.11 (run h41): the refusal 11 times, and no "Open the folder" on screen after Enter. With 4.12 the same steps show the dialog (run h42).

**The fix.**

- An option box that is not selected has its outline and no fill, as the segment control's outline has. Each cell then has two colors (the panel and the line), so the box is all font glyphs. The corners keep the chip's radius, 22.4 px. The box edge stays 20 px into its edge rows, so the spaces of 4.11 do not change.
- Ten new plane-16 glyphs, U+1010C4 to U+1010CD, draw this outline. The side lines between them are the segment outline's side glyphs (U+101096, U+101097). These run 70 units into the row below, so the side line has no gap.
- Only one box still uses pictures: the chosen box with the cursor in "Show in the directory pill". It has a pink fill and a white line, so it has three colors. Its pictures are drawn only if they take 1500000 bytes or less: a box up to 246 cells wide, in a window of up to about 253 columns. In a wider window, that box is pink glyphs with the white line on its sides only.

Version 4.12 compromises:

1. The boxes that are not selected lose the dim fill `#393d46` of 4.10 and 4.11. They now show the panel color inside their outline.
2. In a window wider than about 250 columns, the chosen box with the cursor has no white line at its top and bottom.


Peter on version 4.10, with two images: the model dialog (image 23) and the directory dialog "Open the folder" (image 24). He sees the title and the description as one group. He likes the space between that group and the first segment control, and between the last segment control and the key hints (space A). The directory dialog must use space A in the same places. The space between the group and the first option of the directory dialog (space B) must go between the two segment controls and between the options. The option boxes must get the chip's corner radius.

The images are at half the 2x size: a row is 20 image pixels, 40 pixels at 2x. Measured at 2x:

| Space | Where | Before | Rows |
|---|---|---|---|
| A, top | Model dialog: description row to the first outline | 69 px (a blank row and 29 px of the outline's row) | 1.7 |
| A, bottom | Model dialog: last outline to the key hint row | 68 px (28 px of the outline's row and a blank row) | 1.7 |
| B | Directory dialog: description row to the first option box | 40 px (a blank row) | 1.0 |
| Between controls | Model dialog | 97 px (28 px, a blank row, 29 px) | 2.4 |
| Between options | Directory dialog | 0 px (the boxes touch) | 0 |

What version 4.11 draws (look 1, and looks 2, 3 and 5 to 14; look 4 keeps the 4.1 boxes):

- An option box is drawn as the chip is. Its top row is the panel color above y 814 units (20 px below the row top) and the fill below it. Its bottom row is the fill above y 814 and the panel color below it. The middle rows are the title and the description. The box is 120 px high (4.10: 160 px).
- The corners have the chip's radius, 1400 units (22.4 px), and use two cells each side. All pieces are plane 16 inside y -506 to 1994, and the straight edges lie on pixel edges.
- The selected box without the cursor (pink fill, no outline) is ten new font glyphs, U+1010BA to U+1010C3. A box with an outline has three colors in a corner cell: the panel, the line and the fill. So the top and bottom rows of an unselected box (dim line `#464a54` on `#393d46`) and of the box with the cursor (white line on its fill) are pictures, as the panel corners are. Their 3-pixel lines lie on the pixels of the side glyphs.
- No blank row goes between two segment controls or between two options. A blank row stays after the description and before the key hints.

The spaces now:

| Space | Model dialog | Directory dialog | Target |
|---|---|---|---|
| Group to first item | 69 px (kept) | 60 px (a blank row and 20 px) | A: 69 px |
| Last item to key hints | 68 px (kept) | 60 px (20 px and a blank row) | A: 68 px |
| Between two items | 57 px (28 px and 29 px; 4.10: 97 px) | 40 px (20 px and 20 px) | B: 40 px |

Rows: the model dialog has 17 rows (4.10: 18). The directory dialogs ("Open the folder" and "Show in the directory pill") have 19 rows (4.10 in the harness: 21, with a blank row between the options). In a 160 by 44 window the dialogs keep 15 and 8 rows.

Version 4.11 compromises:

1. The cells are 40 px high. A space can only be whole rows plus the free part of an item's own edge rows. Between two segment controls the space is 57 px, not 40 px: 40 px needs the control's outline to move 17 px in its row, and that changes the chip's even spacing inside the control. The directory dialog's ends are 60 px, not 69 px: 69 px at the top with 40 px between the boxes leaves 51 px at the bottom, or makes the first box 9 px shorter.
2. The option box is 40 px lower than in 4.10, because its edge rows are half free space.
3. The outlined boxes need kitty graphics. In another terminal their top and bottom rows are blank. Each redraw sends the pictures again: at 160 columns a box sends 900 KB (two rows of 1900 by 40 and 912 by 40 pixels) before base64. UNVERIFIED: that this is fast enough in Ghostty. In the harness a slow picture first let the Space key reach the prompt; a faster drawing fixed it.
4. The headless terminal counts three of kitty's column marks (U+0487, U+0616, U+0617) as their own cells, so its text shows the picture rows two cells too wide. The cells round them are correct. Ghostty is not checked.

### Version 4.10: the chip's radius four more pixels smaller

Peter on version 4.9: four pixels smaller again. The chip's corner radius is now 1400 units (22.4 px at 2x), down from 1650 (26.4 px); the outline and the panel keep 2087.5. Everything else of 4.5 stays. The radius is still wider than one cell (1187.5), so each corner still uses the chip's first and second cells, and it stays inside the chip's top and bottom rows. Source: `bun font/build-r89.ts` output (CHIP_RADIUS 1400; U+1010AE from y -506 to 1485), row89/font/check43.ts output, and run h32 (`R89_FONT=1 bun looks.ts h32 full 160 60`: 18 and 21 of 23 rows, no tree refused, the prompt kept `hello` until X), checked 2026-12-02.

### Version 4.9: the chip's radius four more pixels smaller (replaced by 4.10)

Peter on version 4.8: four pixels smaller again. The chip's corner radius is now 1650 units (26.4 px at 2x), down from 1900 (30.4 px); the outline and the panel keep 2087.5. Everything else of 4.5 stays, and the round corner stays inside the chip's top and bottom rows. Source: `bun font/build-r89.ts` output (CHIP_RADIUS 1650; U+1010AE from y -506 to 1435), row89/font/check43.ts output, and run h31 (`R89_FONT=1 bun looks.ts h31 full 160 60`: 18 and 21 of 23 rows, no tree refused, the prompt kept `hello` until X), checked 2026-12-02.

### Version 4.8: the chip's radius two more pixels smaller (replaced by 4.9)

Peter on version 4.7: two pixels smaller again. The chip's corner radius is now 1900 units (30.4 px at 2x), down from 2025 (32.4 px); the outline and the panel keep 2087.5. Everything else of 4.5 stays. The round corner now stays inside the chip's top and bottom rows (its middle is at y -398.5 in the top row and y 1964 in the bottom row, both inside y -506 to 1994). Source: `bun font/build-r89.ts` output (CHIP_RADIUS 1900; U+1010AE from y -506 to 1363), row89/font/check43.ts output, and run h30 (`R89_FONT=1 bun looks.ts h30 full 160 60`: 18 and 21 of 23 rows, no tree refused, the prompt kept `hello` until X), checked 2026-12-02.

### Version 4.7: the chip's radius two pixels smaller (replaced by 4.8)

Peter corrected 4.6: he meant a smaller radius. The chip's corner radius is now 2025 units (32.4 px at 2x), down from 2150 (34.4 px) in 4.6; the outline and the panel keep 2087.5. Everything else of 4.5 stays. The round corner reaches 17.5 units past the chip's top row and 95 units past its bottom row; the part outside the corner there is at most 2.2 units wide. Source: `bun font/build-r89.ts` output (CHIP_RADIUS 2025; U+1010AE from y -506 to 1320), row89/font/check43.ts output, and run h29 (`R89_FONT=1 bun looks.ts h29 full 160 60`: 18 and 21 of 23 rows, no tree refused, the prompt kept `hello` until X), checked 2026-12-02.

### Version 4.6: the chip's radius one pixel larger (replaced by 4.7)

Peter on version 4.5: "increase the border radius of the selected segment control option by 1", read as one pixel at 2x. The chip's corner radius is now 2150 units (34.4 px), up from 2087.5 (33.4 px); the outline and the panel keep 2087.5. Everything else of 4.5 stays: the chip's edges at 1501.5 and 64, and every plane-16 piece inside y -506 to 1994. The round corner now reaches 142.5 units past the chip's top row and 220 units past its bottom row; there the part outside the corner is at most 11 units wide (0.18 px), so the text row and the clipped strip stay as they were. Source: `bun font/build-r89.ts` output (CHIP_RADIUS 2150; U+1010AE from y -506 to 1274, U+1010B0 from y -506 to 1994), row89/font/check43.ts output, and run h28 (`R89_FONT=1 bun looks.ts h28 full 160 60`: 18 and 21 of 23 rows, no tree refused, the prompt kept `hello` until X), checked 2026-12-02.

## Findings

The docs and the type file:

- The ten `borderStyle` names are `single`, `double`, `round` ("Thin lines with rounded corners", `╭──╮`), `bold`, `singleDouble`, `doubleSingle`, `classic`, `arrow`, `dashed` and `quote`. "A `Box` whose `borderStyle` names anything else, such as `'rounded'`, draws with no border". Source: https://code.claude.com/docs/en/plugins/mods/reference.md#box-border-styles and its copy /Users/peterkloss/Dev/ACMElabs/brain-statusline-scratch/session-5/row89/docs/mods-reference.md:160-177, checked 2026-12-02, last-modified: Wed, 02 Dec 2026 05:07:16 GMT.
- "`backgroundColor` fills only as wide as the text" (of `Text`). Source: https://code.claude.com/docs/en/plugins/mods/gallery.md (last-modified Wed, 02 Dec 2026 05:22:08 GMT; copy at row89/docs/mods-gallery.md:128), checked 2026-12-02.
- "A `Raster` rounds each color to a smaller palette". An `Image` draws as a picture in kitty 0.28 or later, Ghostty and iTerm2 3.5 or later (iTerm2 only under fullscreen rendering); elsewhere the user sees its alt text. Source: row89/docs/mods-gallery.md:346, 368-380, checked 2026-12-02.
- `Svg` draws in Desktop and VS Code, `Shader` in Desktop, `Raster` and `Image` in the terminal. Source: https://code.claude.com/docs/en/plugins/mods/interface.md (last-modified Wed, 02 Dec 2026 05:07:59 GMT; copy at row89/docs/mods-interface.md:930-933), checked 2026-12-02.
- The `style` of `$.theme.set` takes `radius`, `borderColor` and `backgroundColor`, for messages in the Desktop app's Code tab; "The terminal, the VS Code extension, and the mobile app show messages without the style". Source: row89/docs/mods-interface.md:662, 723, checked 2026-12-02.
- `BoxProps` has `borderStyle?: string`, `borderColor`, `borderDimColor` and `backgroundColor`, and no other border prop. Source: /Users/peterkloss/Dev/ACMElabs/brain-statusline-mod/.claude-plugin/types/claude-code/index.d.ts:1315-1318, 1432-1435, checked 2026-12-02.
- A `hover` "Restyles a border the Box has; it adds none". Source: index.d.ts:1289-1294, checked 2026-12-02.
- `TextProps` has `color`, `backgroundColor`, `dimColor` and `inverse`. Source: index.d.ts:19348-19403, checked 2026-12-02.
- A `Button` with `variant: 'primary'`: "The terminal draws a primary `[ label ]` in the accent color". Source: index.d.ts:1626-1637, checked 2026-12-02.
- A `Raster` cell's code point is "one printable width-1 BMP character". Source: index.d.ts:14084-14110, checked 2026-12-02.
- `ImageProps` takes `source` (`png` or `rgba` bytes, or a file), `columns`, `rows` and `alt`. Source: index.d.ts:8007-8030, checked 2026-12-02.
- `StatusLine`: a hook "draws its own Box, Text and Link; it never takes the keys". Source: index.d.ts:15370-15372, checked 2026-12-02.
- Not found: a shape, chip, badge, tag or segment element, a border background prop, a custom border character set. Searched the type file for `border`, `chip`, `badge`, `segment`, `rounded`; the four doc pages for `border`, `round`, `chip`, `badge`, `pill`, `fill`. Source: index.d.ts and row89/docs/*.md, checked 2026-12-02.

The real statusline and its font:

- A pill is `LEFT_END` U+E0B6, a space, the parts, and `RIGHT_END` U+E0B4. Between two segments it puts a space, `DIVIDER_CLOSE` U+E0D6, `DIVIDER_OPEN` U+E0D7 and a space. Each cap cell has the fill as its text color and no background. Source: /Users/peterkloss/Dev/ACMElabs/brain-statusline-mod/mod/statusline/layout.ts:38-41, 272-293, checked 2026-12-02.
- The font `Brain` holds the dividers at U+E0D6 and U+E0D7. `Brain Mono` adds the pill caps U+E0B4 and U+E0B6, "which Ghostty draws itself but Apple Terminal does not". Source: /Users/peterkloss/Dev/ACMElabs/brain-statusline-mod/specs/SPEC-010-statusline/spec.md:168-171, checked 2026-12-02.
- The divider fill ends at x 900 of a 1200-unit cell, with a corner radius of 600. U+E0D6 closes a segment (round corners on the right); U+E0D7 is its mirror. Source: /Users/peterkloss/Dev/ACMElabs/brain-statusline-mod/scripts/statusline/font/shapes.ts:36-38, 129-173, checked 2026-12-02.
- Ghostty stretches U+E0D6 and U+E0D7 to the exact cell; it draws U+E0B4 and U+E0B6 itself. Source: /Users/peterkloss/Dev/ACMElabs/brain-statusline-mod/docs/research/RES-269-statusline-font-shipping.md:153, 159, checked 2026-12-02.
- The Nerd Font Powerline codes are the half circles (U+E0B4 to U+E0B7), triangles, flames, pixel squares, ice, honeycomb, lego, trapezoids (U+E0D2, U+E0D4) and the inverse hard dividers (U+E0D6, U+E0D7). None has a small corner radius. `nf-md-square_rounded` (U+F14FB) is an icon, not a cap. Source: /Users/peterkloss/Dev/ACMElabs/brain-statusline-mod/mod/statusline/data/nerd-font-names.txt (lines with `nf-pl-`, `nf-ple-`, `round`), checked 2026-12-02.
- The real statusline in the harness draws a pink pill with the fill `#ff6b80` and the text `#ffe8ee`, and caps with the text color `#ff6b80` on the default background. Source: /Users/peterkloss/Dev/ACMElabs/brain-statusline-scratch/session-5/row89/out/q1-01-160x30-probe-styles.cells.json row27, checked 2026-12-02.
- The Ghostty config of the test window maps U+16A0-U+16DF, U+E0D6-U+E0D7 and U+100000-U+10FFFF to `Brain`, the same maps as the checkpoint 9 copy that checkpoint 20 opens. Source: /Users/peterkloss/Dev/ACMElabs/brain-statusline-scratch/session-5/row89/ghostty-config:29-31, /Users/peterkloss/Dev/ACMElabs/brain-statusline-scratch/session-5/checkpoint-09/ghostty-config.copy, /Users/peterkloss/Dev/ACMElabs/brain-statusline-scratch/session-5/checkpoint-20/launch.zsh:28, checked 2026-12-02.

Effortless (commit e5c590dfd9402244ea66a8bf795d1cb86d1df7b9 of https://github.com/HeyCubit/effortless, files read as data into /Users/peterkloss/Dev/ACMElabs/brain-statusline-scratch/session-5/row89/ref/effortless/; nothing of it was run):

- A band and a card are a Box with `backgroundColor`, `borderStyle="round"` and `borderColor`. Source: ref/effortless/hooks/register.tsx:2378, 2402; hooks/agents.tsx:309, 457; hooks/progress.tsx:529, checked 2026-12-02.
- The fills and edges: `BRAND_BG` `#15121f` with `BRAND_EDGE` `#4a3f80`, `DASH_BG` `#141416` with `DASH_EDGE` `#2a2a2f`. Source: ref/effortless/hooks/register.tsx:66-67, 251-252, checked 2026-12-02.
- The chosen effort is a `Button` with `variant="primary"`; the others are `plain dimColor` Buttons. Source: ref/effortless/hooks/register.tsx:3576-3582, checked 2026-12-02.
- The art is a `Raster` of `▀` cells; "`Image` is out: Windows Terminal draws only its alt text". Source: ref/effortless/hooks/art.ts:3, 113; hooks/register.tsx:2337-2368; docs/superpowers/specs/2026-10-06-terminal-art-design.md:8-9, checked 2026-12-02.
- It draws at `AbovePrompt` and in a `Pane`. Source: ref/effortless/hooks/register.tsx:4443, 4488, checked 2026-12-02.

The probes (Claude Code 2.1.334, harness `bun probe.ts <label> <probe>`, fullscreen, 160 by 30, one tree in the band):

- q1 `styles`: a round Box with a pink border and a pink fill drew the border cells on the default background and the fill inside. Inside a parent with the fill `#393d46`, the border cells took `#393d46`. `'rounded'` drew the fill with no border. `borderDimColor` set the dim attribute on the border cells. `'bold'` and `'quote'` behaved as `'round'`. Source: /Users/peterkloss/Dev/ACMElabs/brain-statusline-scratch/session-5/row89/out/q1-01-160x30-probe-styles.cells.json rows 18-21, checked 2026-12-02.
- q2 to q4: the band drew nothing; the debug log: "Box prop "borderBackgroundColor" is not allowed", "Box prop "borderTop" is not allowed", "Box prop "borderTopColor" is not allowed". Source: row89/out/q2-refusals.txt, q3-refusals.txt, q4-refusals.txt, checked 2026-12-02.
- q5: "a tree AbovePrompt refuses: Box prop "borderStyle" is an object". Source: row89/out/q5-refusals.txt, checked 2026-12-02.
- q6: a `Raster` with U+E0D7, " Opus 5.5 " and U+E0D6 drew; the colors became `#ff6688` and `#334444`. Source: row89/out/q6-01-160x30-probe-raster.cells.json row22, checked 2026-12-02.

The looks of version 3 (harness `bun looks.ts <label> full|classic <cols> <rows>`):

- Look 1: the cells of the chosen value are U+E0D7 (text `#ff6b80`, background `#393d46`), " Opus 5.5 " (text `#ffe8ee`, background `#ff6b80`) and U+E0D6 (text `#ff6b80`, background `#393d46`). Source: row89/out/h5-02-160x60-model-look1.cells.json row40, checked 2026-12-02.
- Look 3 has U+E0B6 and U+E0B4 at the same cells. Source: row89/out/h5-04-160x60-model-look3.cells.json row40, checked 2026-12-02.
- The dialog rows for each look (from the prototype's log line `band … form`) are those of the table above: h5 fullscreen 160 by 60, h6 classic 160 by 40, h7 fullscreen 160 by 44. Source: row89/log/h5/r89-events.log, log/h6/r89-events.log, log/h7/r89-events.log, checked 2026-12-02.
- No tree was refused in h5, h6 or h7. Source: row89/log/h5/debug.log, log/h6/debug.log, log/h7/debug.log (no "not allowed", "refuses" or "skipped: returned"), checked 2026-12-02.
- In all three runs the keys of the focus and the dialog did not reach the prompt: the prompt was `hello` until Esc, and `helloX` after X. Source: row89/out/h5-actions.txt, h6-actions.txt, h7-actions.txt, checked 2026-12-02.
- Look 2 of the show dialog: each option is one row from U+E0D7 to U+E0D6, pink when selected. Source: row89/out/h1-13-160x60-show-look2-down-space.cells.json rows 43-45, checked 2026-12-02.
- Look 5: the border cells of the pink chip took the container color `#393d46`, the fill only the inside. Source: row89/out/g3-13-160x60-enter-model-dialog.cells.json rows 36-38, checked 2026-12-02.
- Look 8 without forced images: the headless terminal answered no query ("kittyGraphics=no"), and the alt text drew in `#999999`. With `CLAUDE_CODE_FORCE_TERMINAL_IMAGES=1` Claude Code sent each cap as `\e_Ga=T,U=1,q=2,f=32,s=24,v=50,…,c=1,r=1` and drew U+10EEEE placeholder cells. It sent each picture again at each redraw (6 sends for 3 steps). Source: row89/log/h1/debug.log, row89/out/h1-08-160x60-model-look7.cells.json row40, row89/out/i1-all.raw.txt, row89/out/i1-01-160x60-model-look7.cells.json row40, row89/out/i2-all.raw.txt, checked 2026-12-02.
- Look 10: `[ Opus 5.5 ]` in `#b1b9f9`, the other values in `#999999`. Look 9: a pink border on `#393d46`, the fill `#4a2631` inside. Source: row89/out/h5-11-160x60-model-look10.cells.json row40, h5-10-160x60-model-look9.cells.json row37, checked 2026-12-02.
- `claude plugin validate` passed the prototype plugin with one warning (no icon). The TypeScript check passed. Source: local runs of `claude plugin validate plugin` (throwaway home) and `tsc -p plugin --noEmit` in row89, checked 2026-12-02.

Version 1 and version 2 (the earlier agent's runs, same harness):

- Band rows: 11 at fullscreen 160 by 40, 13 at 160 by 44, 21 at 160 by 60, 2 at 80 by 22, 40 at classic 160 by 40. The `StatusLine` gave 5 rows at 160 columns and 4 at 80 by 22. Source: row89/log/f1, f3, f4, f5, g1, g2/r89-events.log (`band` and `draw` lines), checked 2026-12-02.
- With the 3-row round chip, the model dialog needed 20 of 21 rows (g3); with the one-row Text fill, 16 (g2). Source: row89/log/g2/r89-events.log, log/g3/r89-events.log, checked 2026-12-02.
- A turn of 20 s ran to its end in fullscreen (t1, t1b) and classic (t2): 20 deltas, 0 cancels; the draft `DRAFT` kept, and X after the focus Esc arrived (`DRAFTX`). Source: row89/out/t1-actions.txt, t1b-actions.txt, t2-actions.txt, checked 2026-12-02.
- The pane (p1, p2) and the engine's question dialog (a1, a2) both worked; the ask answered "Copy path". Source: row89/out/p1-actions.txt, a1-actions.txt, row89/log/a1/r89-events.log, checked 2026-12-02.
- The launcher's dry run sent 0 requests to `/v1/messages`. Source: row89/out/v1-actions.txt, checked 2026-12-02.

Side effects: every run had a throwaway `HOME` and `CLAUDE_CONFIG_DIR`, a dummy key and a closed port or the local stand-in. No run used Peter's login, sent a model request, opened a window or took a screenshot. Source: /Users/peterkloss/Dev/ACMElabs/brain-statusline-scratch/session-5/row89/harness/lib.ts:45-61, checked 2026-12-02.

Version 4 research (Peter's points of 2026-12-02 on version 3):

- "The terminal draws no backdrop." `$.theme.set` with a `backdrop` serves the Desktop app and the mobile app. Source: https://code.claude.com/docs/en/plugins/mods/interface.md#put-a-backdrop-behind-the-conversation (copy at row89/docs/mods-interface.md:399-404), checked 2026-12-02.
- A `Shader` wraps an `Svg` to make a backdrop "in the Desktop app's Code tab". Source: https://code.claude.com/docs/en/plugins/mods/interface.md#animate-a-backdrop-with-a-shader (copy at row89/docs/mods-interface.md:446-448), checked 2026-12-02.
- The elements table of the reference marks `Svg` for Desktop and VS Code, `Shader` for Desktop in a `Backdrop` only, and `Raster` and `Image` for the terminal only. Source: https://code.claude.com/docs/en/plugins/mods/reference#elements, checked 2026-12-02.
- Effortless draws the Quick and Full switch of its Handoff bar as an `Svg` when the surface is not the terminal: a track `rect` with `rx="5.5"` and a knob `rect` with `rx="4"`. Source: ref/effortless/hooks/register.tsx:4953-4977, 3110-3124, checked 2026-12-02.
- On the terminal the same bar is `terminalPanel`: a Box with `backgroundColor`, `borderStyle="round"` and `borderColor`, with Buttons `variant="secondary"` or `plain dimColor`. Source: ref/effortless/hooks/register.tsx:5003, 2375-2391, 4978-4987, checked 2026-12-02.
- The Desktop branch draws the bar as a round-border Box with an `Svg` of the brand art placed `absolute` inside it. Source: ref/effortless/hooks/register.tsx:5005-5031, checked 2026-12-02.
- The three sample mods of Anthropic draw boxes with `borderStyle: "round"` (blast-radius, replay-theater) and bars with `▁▂▃▄▅▆▇█` (token-weather), and use no fill shape. Source: https://github.com/anthropics/claude-code-playground at commit 569c5283d9a0a7ee7938df85bb32e4f48cbb8c86, files saved to row89/ref/playground/ (blast-radius.mjs:507, replay-theater.mjs:159, token-weather.mjs:17), checked 2026-12-02.
- The draw-lab demo mod: "Boxes take five border styles in any hex colour"; a `Raster` cell is "one character with a 24-bit foreground and a 24-bit background. Using the upper half block `▀` turns each cell into two pixels"; an `Image` "shows real pixels" in Ghostty. Source: https://www.ormus.ai/drawing/, checked 2026-12-02.
- A field-tested list of mod limits: borders are the ten styles "plus borderColor"; "One unknown prop refuses the whole tree"; "Box and Text have no fonts, no font sizes, no shadows and no gradients". Source: https://gist.github.com/gfsaaser24/2f7ed6bfcd1b3a5848fe9aef4c79c7da (section 3.3 Styling), checked 2026-12-02.
- Ink's own Box has `borderTop`, `borderBottom`, `borderLeft`, `borderRight`, the side colors and `borderBackgroundColor`. Source: https://github.com/vadimdemedes/ink/blob/011b1d1eea07ef16cfd0c2c8e1e8ef45ef03f098/src/styles.ts, checked 2026-12-02.
- Claude Code's `BoxProps` are "the layout, position, margin, padding and border props of Ink's Box a tree may set". Source: /Users/peterkloss/Dev/ACMElabs/brain-statusline-mod/.claude-plugin/types/claude-code/index.d.ts:1314-1318, checked 2026-12-02.
- Not found: a Claude Code mod, a mod example, a blog post or an issue that draws a fill up to a rounded border, a one-row outlined key cap, or a chip with even padding in the terminal. Searched: web search for Claude Code mods with `borderStyle`, `backgroundColor`, `AbovePrompt`, `$.ui.resolve`, pills, chips, Powerline and Raster; the sample mods of claude-code-playground; effortless; draw-lab (ormus.ai); the mod gists of gfsaaser24 and nevyn; cskwork/claude-code-mods (README only). Source: Firecrawl searches of 2026-12-02 and the pages named above, checked 2026-12-02.
- General terminal way, named because effortless and draw-lab draw with half blocks: Lip Gloss's `InnerHalfBlockBorder` is `▄` top, `▀` bottom, `▐` left, `▌` right and `▗ ▖ ▝ ▘` corners, "a half-block border that sits inside the frame". Source: https://github.com/charmbracelet/lipgloss/blob/main/borders.go and https://pkg.go.dev/github.com/charmbracelet/lipgloss/v2 (InnerHalfBlockBorder), checked 2026-12-02.
- Ghostty 1.4.0 draws these itself: block elements U+2580-U+259F, box drawing U+2500-U+257F (the round corners `╭╮╯╰` as arcs in the middle of the cell), Powerline U+E0B0-U+E0BF, U+E0D2 and U+E0D4, Legacy Computing U+1FB00-U+1FBEF (one-eighth blocks U+1FB70-U+1FB7B, U+1FB7C-U+1FB97), and the quarter-circle pieces U+1CC30-U+1CC3F, "actually ellipses, sized to touch the edge of their enclosing set of cells". Source: https://github.com/ghostty-org/ghostty/tree/v1.4.0/src/font/sprite/draw (block.zig:30, box.zig:48 and 356-363, powerline.zig, symbols_for_legacy_computing.zig:550-595, symbols_for_legacy_computing_supplement.zig:200-252), checked 2026-12-02.
- The font `Brain` holds no glyph at U+16A0, U+16B5-U+16BF, U+16D4-U+16D7 and U+16DC-U+16DF, and none in U+101000-U+101FFF. Source: local read of /Users/peterkloss/Library/Fonts/Brain.ttf with row89/font/inspect.ts, checked 2026-12-02.
- The metrics of `Brain` and of Google Sans Code Nerd Font Mono SemiBold: 2000 units per em, ascent 1932, descent -572, cap height 1432, cell width 1200. The Mono font has no glyph for ⏎, ⎋, ⌃ and ␣. Source: row89/font/inspect.ts output, checked 2026-12-02.
- The name list holds `nf-md-keyboard_return` F0311, `nf-md-keyboard_esc` F12B7, `nf-md-apple_keyboard_control` F0634, `nf-md-keyboard_space` F1050, `nf-md-arrow_up_down` F0E79 and `nf-md-arrow_left_right` F0E73. Source: /Users/peterkloss/Dev/ACMElabs/brain-statusline-mod/mod/statusline/data/nerd-font-names.txt, checked 2026-12-02.
- Ghostty 1.4.0 has no config key that loads a font from a file path; `font-family` and `font-codepoint-map` take a font name. Checkpoint 9 installed its test font into `~/Library/Fonts`. Source: row88/docs/ghostty-1.4.0-default-config-docs.txt:69-204; /Users/peterkloss/Dev/ACMElabs/brain-statusline-scratch/session-5/checkpoint-09/A5-steps.md:44-53, checked 2026-12-02.

The version 4 build and its checks:

- `bun font/build-r89.ts` wrote `font/BrainR89.ttf`: 10779 glyphs, 116 new. A read back with the repo's reader found the family "Brain R89", the metrics of `Brain`, each new code, and no code of `Brain` lost. Source: row89/font/build-r89.ts, row89/font/verify-r89.ts output, row89/font/BrainR89-shapes.txt (a text drawing of each shape), checked 2026-12-02.
- Run h8 (`R89_FONT=1 bun looks.ts h8 full 160 60`): the model dialog of look 1 drew its panel edges U+16DC and U+16DD in `#41454e` on the panel fill `#2f3239`, the container of the focused control in `#ffffff` on `#393d46`, and the chosen value as U+16BD (text `#ff6b80` on `#393d46`), "Opus 5.5" (text `#ffe8ee` on `#ff6b80`) and U+16BE. Each key of the hint row is U+16D4, a key glyph such as U+101084, and U+16D5, each one cell wide. Source: row89/out/h8-02-160x60-model-look1.cells.json rows 39, 43, 44, 51, checked 2026-12-02.
- In the show dialog of look 1 the selected options have the fill `#ff6b80` with the corners U+16B9 to U+16BC in the panel color `#2f3239`; the option with the cursor has the outline glyphs in `#ffffff` on the pink fill. Source: row89/out/h8-18-160x60-show-look1.cells.json rows 36-42, checked 2026-12-02.
- The key hints of the focused pill took one row of the statusline, not three. Source: row89/out/h8-01-160x60-focus-model.txt rows 57-58, checked 2026-12-02.
- Rows: look 1 used 14 and 21 of 23 band rows (h8), 14 and 21 of 40 in classic (h10, `R89_FONT=1 bun looks.ts h10 classic 160 40`), and at 160 by 44 (h9) 14 of 15 for the model dialog and 8 of 15 with one-row options for the show dialog. Source: row89/log/h8, h9, h10/r89-events.log (`band … form`), checked 2026-12-02.
- Without `R89_FONT` (h11) the dialog started in look 2 (the version 3 default) and the key hints kept their 3-row boxes. Source: row89/log/h11/r89-events.log (first `band` line), row89/out/h11-01-160x60-focus-model.txt rows 56-58, checked 2026-12-02.
- No tree was refused in h8 to h11, and the prompt kept `hello` until X was typed (`helloX`). Source: row89/log/h8 to h11/debug.log; row89/out/h8 to h11-actions.txt, checked 2026-12-02.
- The prototype passes `tsc` with the 2.1.334 types. Source: local run of `tsc -p plugin --noEmit` in row89, checked 2026-12-02.

The version 4.1 build and its checks:

- Peter's screenshot of the chip "high" is 81 by 43 pixels at 72 dpi; its map of pink and text pixels gives the pink from x 4 to 77 and y 9 to 28, the ink from x 22 to 59, the ascender top at y 12 and the baseline at y 24. Source: /Users/peterkloss/Screenshots/CleanShot 2026-12-02 at 3.54.29 AM.png, read with `sips` and row89/font/measure-png.ts, checked 2026-12-02.
- `bun font/build-r89.ts` wrote `font/BrainR89.ttf` with 10783 glyphs, 120 new, and printed RADIUS 760, LINE 150, CHIP_PAD 2530, CHIP_TOP 0.811, CHIP_BOTTOM 0.782, CHIP_RADIUS 600, KEY_LINE 150, KEY_RADIUS 380, KEY_SCALE 0.92, KEY_GAP 382, keyTop 1540, keyBot -490. A read back found the family "Brain R89", every new code and no code of `Brain` lost. Source: row89/font/build-r89.ts, row89/font/verify-r89.ts output, row89/font/BrainR89-shapes.txt, checked 2026-12-02.
- Run h12 (`R89_FONT=1 bun looks.ts h12 full 160 60`): the chosen value "Opus 5.5" is three rows at x 32 to 43: U+16BD, ten U+16DE and U+16BE above; two pink cells, the text and two pink cells (`#ff6b80`); U+16A0, ten U+16DF and U+16BF below, each piece in `#ff6b80` on `#393d46`. The key hints show U+101066 (f) and U+101076 (v). Source: row89/out/h12-02-160x60-model-look1.cells.json rows 40-42 and 51, row89/out/h12-02-160x60-model-look1.txt rows 51 and 58, checked 2026-12-02.
- Rows: 18 of 23 (model) and 21 of 23 (show) in h12; 18 and 21 of 40 in classic (h14); 15 of 15 and 8 of 15 at 160 by 44 (h13). No tree was refused in h12 to h14, and the prompt kept `hello` until X. Source: row89/log/h12 to h14/r89-events.log and debug.log, row89/out/h12 to h14-actions.txt, checked 2026-12-02.

The version 4.2 build and its checks:

- Peter's screenshot of 04:01 is 1126 by 252 pixels at 144 dpi. The white outline spans x 24 to 1089 and y 25 to 226, the pink chip x 576 to 803 and y 74 to 176. The top line is full white at y 25 to 27 with `0x9b` at y 28, and `0xcc` or `0xc6` at y 28 at x 63, 64, 83 and every 19 pixels. The left line is `0x5c` at x 23, full white at x 24 to 26 and `0x75` at x 27, with `0x81` and `0x9e` at the row seams y 65, 66, 105, 106. The bottom line is `0x69` at y 223, full white at y 224 to 226 and `0x6a` at y 227. Source: /Users/peterkloss/Screenshots/CleanShot 2026-12-02 at 4.01.35 AM.png, read with `sips`, row89/font/measure-container.ts and row89/font/measure-edges.ts, checked 2026-12-02.
- Peter's screenshot of 04:02 is 80 by 21 pixels at 72 dpi: background `#21252b`, a `#888888` line at y 4 and 5, and pink `#ff6a80` from y 15. Source: /Users/peterkloss/Screenshots/CleanShot 2026-12-02 at 4.02.30 AM.png, read with `sips` and row89/font/dump-target.ts, checked 2026-12-02.
- `bun font/build-r89.ts` wrote `font/BrainR89.ttf` with 10791 glyphs, 128 new; a read back found every new code and no code of `Brain` lost; the corner U+16B5 now spans x 6 to 1256 and y -498 to 2064. Source: row89/font/build-r89.ts, row89/font/verify-r89.ts output, row89/font/BrainR89-shapes.txt, checked 2026-12-02.
- Run h18 (`R89_FONT=1 bun looks.ts h18 full 160 60`): the focused segment control is U+101090, U+101094 and U+101091 in `#ffffff` on `#2f3239` above; U+101096, the chip of 4.1 unchanged (U+16BD, U+16DE, U+16BE; the pink text row; U+16A0, U+16DF, U+16BF) and U+101097 in the three middle rows; U+101092, U+101095 and U+101093 below. No tree was refused. Source: row89/out/h18-02-160x60-model-look1.txt rows 39-43, row89/log/h18/debug.log, checked 2026-12-02.
- Rows: 18 and 21 of 23 band rows (h15, full 160 by 60), 15 and 8 of 15 (h16, full 160 by 44), 18 and 21 of 40 (h17, classic 160 by 40), for look 1 and look 2 alike; the prompt kept `hello` until X in each run. Source: row89/log/h15 to h17/r89-events.log, row89/out/h15 to h18-actions.txt, checked 2026-12-02.

The version 4.3 build and its checks:

- `bun font/build-r89.ts` wrote `font/BrainR89.ttf` with 10803 glyphs, 140 new, and printed RADIUS 760, PANEL_RADIUS 1150, SEG_RADIUS 2087.5, CHIP_RADIUS 900. A read back found every new code and no code of `Brain` lost. Each plane-16 outline glyph U+101090 to U+1010A3 stays inside x 0 to 1200 and is at most 2500 units high (the line of the font is 2504). Source: row89/font/build-r89.ts, row89/font/verify-r89.ts and row89/font/check43.ts output, row89/font/BrainR89-shapes.txt, checked 2026-12-02.
- Run h19 (`R89_FONT=1 bun looks.ts h19 full 160 60`): the focused control is U+101090, U+10109C, U+101094 …, U+10109D, U+101091 in the outline row above; U+101098 and U+101099 at the sides of the chip's top row; U+101096 and U+101097 beside the text row; U+10109A and U+10109B beside the chip's bottom row; U+101092, U+10109E, U+101095 …, U+10109F, U+101093 in the outline row below; each followed by U+2800. The panel's bottom row is U+1010A2, U+16D7 …, U+1010A3, then U+2800. Source: row89/out/h19-02-160x60-model-look1.cells.json rows 39, 40, 43 and 52, row89/out/h19-02-160x60-model-look1.txt rows 39-49, checked 2026-12-02.
- Rows: 18 and 21 of 23 (h19), 15 and 8 of 15 (h20, full 160 by 44), 18 and 21 of 40 (h21, classic 160 by 40); no tree was refused and the prompt kept `hello` until X in each run. Source: row89/log/h19 to h21/r89-events.log and debug.log, row89/out/h19 to h21-actions.txt, checked 2026-12-02.

The version 4.4 build and its checks:

- `bun font/build-r89.ts` wrote `font/BrainR89.ttf` with 10811 glyphs, 148 new, and printed PANEL_RADIUS 2087.5, SEG_RADIUS 2087.5, CHIP_RADIUS 2087.5; the option boxes keep RADIUS 760. A read back found every new code and no code of `Brain` lost. Each plane-16 glyph U+1010A0 to U+1010AB stays inside x 0 to 1200 and is at most 2296 units high. Source: row89/font/build-r89.ts, row89/font/verify-r89.ts and row89/font/check43.ts output, row89/font/BrainR89-shapes.txt, checked 2026-12-02.
- Run h22 (`R89_FONT=1 bun looks.ts h22 full 160 60`): the panel's top row starts U+1010A0, U+1010A8, U+16D6 and ends U+1010A9, U+1010A1, U+2800; its bottom row starts U+1010A2, U+1010AA and ends U+1010AB, U+1010A3. The chosen value "Opus 5.5" has U+16BD, U+1010A4, U+16DE …, U+1010A5, U+16BE in its top row and U+16A0, U+1010A6, U+16DF …, U+1010A7, U+16BF in its bottom row, in `#ff6b80` on `#2f3239`. Source: row89/out/h22-02-160x60-model-look1.cells.json rows 35, 40, 42 and 52, checked 2026-12-02.
- Rows: 18 and 21 of 23 (h22), 15 and 8 of 15 (h23, full 160 by 44), 18 and 21 of 40 (h24, classic 160 by 40); no tree was refused and the prompt kept `hello` until X in each run. Source: row89/log/h22 to h24/r89-events.log and debug.log, row89/out/h22 to h24-actions.txt, checked 2026-12-02.

The version 4.5 measures, build and checks:

- In the screenshot of 04:21 the terminal at (0, 60) is `#22252b`, the panel fill at (30, 120) `#30323a` and its line at (9, 100) `#41454e`. Along the panel's top-left corner the fill starts at x 8 on y 66 while the line turns inside it at x 26 to 40 on y 66 to 70. Source: /Users/peterkloss/Screenshots/CleanShot 2026-12-02 at 4.21.00 AM.png, read with row89/font/measure-44.ts and measure-44b.ts, checked 2026-12-02.
- The chip "Haiku 5.5" spans x 84 to 330 and y 273 to 377. Its top edge row y 273 is full pink (`0x6b` green) over x 108 to 121 and `0x45` from x 123, with `0x4f` and `0x51` every 19 pixels; y 272 is `0x4c` over x 116 to 121 (the corner) and `0x35` from x 122. Its bottom row y 377 is `0x4b` with `0x57` and `0x58` every 19 pixels. Source: the same screenshot, measure-44b.ts, checked 2026-12-02.
- The outline's straight lines (plane 16): the top line is white on y 254 to 256 with part pixels `0x36` at y 253 and `0xfa` at y 256, the bottom line on y 394 to 396, the left line on x 65 to 67; designed with the cell top at 2064, they sit where designed. The outline's left edge has no white pixel at y 265, the seam between its first and second row. Source: the same screenshot, measure-44.ts and measure-44c.ts, checked 2026-12-02.
- The screenshot of 04:23 is the chip's bottom row: pink `0x6b` over y 0 to 15, and at y 17 `0x4b` with `0x57` and `0x58` every 19 pixels. Source: /Users/peterkloss/Screenshots/CleanShot 2026-12-02 at 4.23.50 AM.png, measure-44b.ts, checked 2026-12-02.
- `bun font/build-r89.ts` wrote `font/BrainR89.ttf` with 10819 glyphs, 156 new; a read back found every code and no code of `Brain` lost; every plane-16 chip piece lies inside y -506 to 1994 (U+1010AC: -506 to 1502, U+1010B0: -506 to 1994). Source: row89/font/build-r89.ts, verify-r89.ts, check43.ts and dump-glyph.ts output, checked 2026-12-02.
- Run h25 (`R89_FONT=1 R89_IMAGES=1 bun looks.ts h25 full 160 60`, with images forced on): the dialog sent four pictures `\e_Ga=T,…,s=38,v=40,…,c=2,r=1` and drew their placeholder cells U+10EEEE at x 0, 1, 152 and 153 of the panel's top and bottom rows; the chip's top row is U+1010AE, U+1010A4, U+1010AC …, U+1010A5, U+1010AF in `#ff6b80` on `#2f3239`, and its bottom row U+1010B0, U+1010A6, U+1010AD …, U+1010A7, U+1010B1 in `#2f3239` on `#ff6b80`. Look 2 drew the corners U+1010B2, U+16DE … U+16DF, U+1010B3 and U+16BD, U+16A0 … U+16BF, U+16BE in `#2f3239` on the terminal color. Source: row89/out/h25-all.raw.txt, h25-02-160x60-model-look1.cells.json rows 35, 40, 42, 52, h25-03-160x60-model-look2.cells.json rows 35, 52, checked 2026-12-02.
- Rows: 18 and 21 of 23 (h25), 15 and 8 of 15 (h26, full 160 by 44), 18 and 21 of 40 (h27, classic 160 by 40), for looks 1 to 3; no tree was refused and the prompt kept `hello` until X in each run. Source: row89/log/h25 to h27/r89-events.log and debug.log, row89/out/h25 to h27-actions.txt, checked 2026-12-02.

The version 4.11 measures, build and checks:

- Image 23 (model dialog, 2000 by 384 pixels): the description's last text row is y 73, the first outline's top line is at y 108, its bottom line at y 178, the second outline's top line at y 228 to 229, and the key hints' first text row is y 338. Image 24 (directory dialog, 2000 by 397 pixels): the description's last text row is y 69, the first option box starts at y 89 to 90, and the boxes span y 90 to 169, 171 to 249 and 251 to 329 (80 image pixels, four rows each). Source: images 23.png and 24.png of this session, read with row89/font/measure-411.ts, checked 2026-12-02.
- The scale: a segment control is 70 image pixels from line to line, and its design is 143 px at 2x (11 px, three rows and 12 px). An option box of four rows is 80 image pixels. So a row is 20 image pixels. Source: the same measures and row89/font/build-r89.ts (SEG_TOP_OUT 251.5, SEG_BOT_OUT 1314), checked 2026-12-02.
- `bun font/build-r89.ts` wrote `font/BrainR89.ttf` with 10829 glyphs, 166 new; a read back found every code. U+1010BA (top-left, first cell) spans y -506 to 798 and U+1010BF (bottom-left, first cell) y -506 to 1994; the middle pieces end at y 814. Source: row89/font/build-r89.ts, verify-r89.ts and check43.ts output, checked 2026-12-02.
- Run h38 (`R89_FONT=1 R89_IMAGES=1 bun looks.ts h38 full 160 60`): the selected option's top row is U+1010BA, U+1010BC, U+1010BE … U+1010BD, U+1010BB in `#ff6b80` on `#2f3239`, its bottom row U+1010BF, U+1010C1, U+1010C3 … U+1010C2, U+1010C0 in `#2f3239` on `#ff6b80`. The outlined boxes sent pictures `s=1900,v=40,c=100` and `s=912,v=40,c=48`; decoded, their top rows are the panel color on y 0 to 19, the line on y 20 to 22 and the fill below, with a round corner of 22.4 px. The model dialog has no blank row between its controls. Source: row89/out/h38-21-160x60-show-look1.cells.json rows 38 and 41, h38-all.raw.txt read with row89/font/decode-411.ts, h38-02-160x60-model-look1.txt, checked 2026-12-02.
- Rows: 17 and 19 of 23 (h38, with the new steps `show-unmark`, `open-look1` and `open-down`), 17 and 19 of 40 (h39, classic 160 by 40), 15 and 8 of 15 (h40, full 160 by 44); no tree was refused and the prompt kept `hello` until X in each run. Run h33, with the slow pictures, let the Space key reach the prompt (`hello X`); run h37 had one tree refused, two pictures with one key; both are fixed. Source: row89/log/h33 and h37 to h40/r89-events.log and debug.log, row89/out/h33 and h37 to h40-actions.txt, checked 2026-12-02.

The version 4.12 cause, build and checks:

- Peter's window refused the dialog's tree when he pressed Enter: `[WARN] ui.render (AbovePrompt): a hook returned a tree that does not validate (more than 2097152 bytes of Image source in one tree)`, then `ui.render hook skipped`. Its events log has `"columns":210`. Source: row89/runs/20261202-050719-fullscreen-band/debug.log line 8391 and r89-events.log, checked 2026-12-02.
- Claude Code 2.1.334 counts the `Image` source bytes of a tree, and refuses the tree when the sum is more than 2097152. It also limits a tree to 262144 `Raster` cells. Source: the text `var mcs=2097152;var hcs=262144;` and `more than ${mcs} bytes of Image source in one tree` in ~/.local/share/claude/versions/2.1.334, read with `strings`, checked 2026-12-02.
- Run h41 (4.11, `R89_FONT=1 R89_IMAGES=1 bun looks.ts h41 full 210 60`): the same refusal 11 times; after Enter, the screen of step `open-look1` has no "Open the folder". Source: row89/log/h41/debug.log and row89/out/h41-23-210x60-open-look1.txt, checked 2026-12-02.
- `bun font/build-r89.ts` wrote `font/BrainR89.ttf` with 10839 glyphs, 176 new; a read back found every code. U+1010C4 (top-left, first cell) spans y -506 to 798 and U+1010C9 (bottom-left, first cell) y 830 to 1994; the middle line U+1010C8 spans y 627 to 814 and U+1010CD y 814 to 1002. Source: row89/font/build-r89.ts, verify-r89.ts and check43.ts output, checked 2026-12-02.
- Run h42 (4.12, 210 by 60): "Open the folder" shows after Enter, and no tree is refused. Its unchosen boxes are glyphs: the top row is U+1010C4, U+1010C6, U+1010C8 …, the middle rows start with U+101096, and the bottom row is U+1010C9, U+1010CB, U+1010CD …, all in `#464a54` on `#2f3239`. The only option pictures are those of the chosen box with the cursor (`s=1900` and `s=1862`, `v=40`). Source: row89/out/h42-23-210x60-open-look1.txt and .cells.json rows 42 to 45, h42-all.raw.txt, checked 2026-12-02.
- Rows and refusals: 17 and 19 of 23 (h42, full 210 by 60; h43, full 400 by 60), 17 and 19 of 40 (h44, classic 210 by 40), 15 and 8 of 15 (h45, full 160 by 44). No tree was refused, and the prompt kept `hello` until X in each run. Run h43 sent no option picture: the box with the cursor used the glyphs. Source: row89/log/h42 to h45/debug.log and r89-events.log, row89/out/h42 to h45-actions.txt and h43-all.raw.txt, made with row89/harness/run412.zsh, checked 2026-12-02.

The version 4.13 sources and checks:

- The band's mark: "**Click `[-]`**: while the band is expanded, Claude Code draws this mark at the right end of its first row. In fullscreen rendering, the user clicks it to collapse the band". The page was saved as row89/docs/interface.md (HTTP 200 on 2026-12-02 13:34 GMT). Source: https://code.claude.com/docs/en/plugins/mods/interface.md#when-the-user-collapses-the-band, checked 2026-12-02.
- "The band directly above the prompt input, where the surveys draw; of its own the engine draws a `[-]` beside the tree, an `n more` row under it." `bodyColumns` is "its column's width less the engine's five at the right end … the five hold the `[-]`". Source: row89/plugin/.claude-plugin/types/claude-code/index.d.ts:15450-15451 and 15500-15505 (Claude Code 2.1.334), checked 2026-12-02.
- The render sites and their props: `AbovePrompt` has `hasSurvey`, `isCollapsed`, `isWorking`, `maxRows`, `bodyColumns`, `scroll`, `view`; `BesidePrompt`, "a cell to the right of the prompt", has `maxColumns`, `floatRows`, `floatColumns`, `isWorking`, `view` and is rendered in the "Terminal in fullscreen rendering, Desktop". Source: https://code.claude.com/docs/en/plugins/mods/reference#render-sites, checked 2026-12-02.
- The float: "A Box of it drawn `position: \"absolute\"` floats instead (see `floatRows`), and `anchor` keeps it above the prompt"; "The Box moves nothing … It paints over its own cell, the transcript and blank space, and is cut at the rest of the interface and at other plugins' cells"; `anchor: "above"` is "a relation the surface keeps as its layout moves, with no hook run"; a cell "never has the keys"; "A cell holds `Box`, `Text` and `Client` … with no `hover`; anything else refuses it". Source: index.d.ts:15586-15600, 15620-15640 and 1379-1397, checked 2026-12-02.
- The float limits in the binary: `Wt=Math.min($7e,Math.floor(We.rows/3)),qt=Math.min(V7e,We.columns)` gives `{maxColumns:Vt,floatRows:Wt,floatColumns:qt,…}`, with `$7e=8` and `V7e=40`. Source: ~/.local/share/claude/versions/2.1.334, read with `grep -ao`, checked 2026-12-02.
- Run h46 (full 210 by 60): the `BesidePrompt` hook got `"maxColumns":70,"floatRows":8,"floatColumns":40`. The floating model dialog showed 8 rows and 40 columns at the right end, cut. Source: row89/log/h46/r89-events.log and row89/out/h46-02-210x60-model-look1.txt, checked 2026-12-02.
- Pane: "Placed by the surface (docked in fullscreen, else above the prompt) … who closes it from the engine's mark or ctrl+x x". Underlay: "one shows only where the interface left a blank with no background, never on text"; it holds `Box`, `Text`, `Raster` and `Client`. Source: index.d.ts:15848-15856 and 16018-16035, checked 2026-12-02.
- Mods in the wild: a search for mods that use `AbovePrompt` or `BesidePrompt` found band mods and a band-order spec. None hides the mark or floats a dialog. Source: Firecrawl developer search on 2026-12-02 (github.com/hamzafer/claude-code-mods, docs/superpowers/specs/2026-10-15-band-order-design.md; github.com/anthropics/claude-code/issues/102480), checked 2026-12-02.
- The effort source: the `Welcome` text was `"Opus 5.5"` with no "with … effort", and the type file says the text holds the effort only "where the logo names one". Source: row89/log/h47/r89-events.log (`welcome {"model":"Opus 5.5","isLive":true}`) and RES-272 (T:15242), checked 2026-12-02.
- Runs h48 (full 210 by 60), h49 (full 160 by 44), h50 (classic 210 by 60), h51 (classic 160 by 44), with `R89_FAST=1`. Every run refused no tree. After Enter the prompt was `hello`, then `helloY` after Y, so the key went into the prompt. In the classic runs every look drew in the band. Values went round: model 2, 3, 0, 1 with Right and 0, 3 with Left. On Haiku, Down from the effort control kept the cursor on it. The pill showed `Opus 5.5  medium`. Enter logged `would call $.config.set({ key: "model", value: "sonnet" }); $.command.run({ command: "effort", args: "medium" }); $.config.set({ key: "fast", value: false })`. The model dialog took 22 of 23 rows (labels left) and 23 of 23 rows (labels above, without blank rows); at 160 by 44 it took the one-row form, 8 of 15 rows. Source: row89/log/h47 to h51/r89-events.log and debug.log, row89/out/h47 to h51-actions.txt, h47-07-210x60-model-down2-haiku.cells.json rows 46 and 47 (`#7f848e` on `#393d46`), h48-14-210x60-type-y.txt, made with row89/harness/run413.zsh, checked 2026-12-02.

The version 4.14 sources and checks:

- Text `size` is "a step on a scale each surface maps to its own type sizes … The terminal has one size and ignores it" (Claude Code 2.1.334). Source: row89/plugin/.claude-plugin/types/claude-code/index.d.ts:19367-19373, checked 2026-12-02.
- `bun font/build-r89.ts` wrote `font/BrainR89.ttf` with 10878 glyphs, 215 new; a read back found every code. The 39 small capitals have a union box of x 178 to 1041 and y −500 to 872, inside the plane-16 range; E spans y −480 to 570. Source: row89/font/build-r89.ts, verify-r89.ts and check414.ts output, checked 2026-12-02.
- Runs h52 (full 210 by 60), h53 (full 160 by 44), h54 (classic 210 by 60), h55 (classic 160 by 44) and h56 (full 160 by 60), with `R89_FAST=1`. No tree was refused. After Enter in the test dialog the prompt took `Y` (`helloY`). The model dialog took 19 of 23 rows with "effort and fast mode side by side" (full, 210 by 60), 25 of 60 and 25 of 44 rows stacked (classic), and 8 of 15 rows in the one-row form (full, 160 by 44). The test dialog took 20 rows and the "Directory pill" dialog 19. The test dialog logged `test dialog: would open in Cursor with the path as home`. Source: row89/log/h52 to h56/r89-events.log and debug.log, row89/out/h52-02-210x60-model-look1.txt rows 38 and 44, h56-08-160x60-groups-look1.txt, made with row89/harness/run414.zsh, checked 2026-12-02.

The version 4.15 sources and checks:

- Ghostty's `isSymbol` is true for "anything in a private use area, and anything in several unicode blocks: Arrows, Dingbats, Emoticons, Miscellaneous Symbols, Enclosed Alphanumerics, Enclosed Alphanumeric Supplement, Miscellaneous Symbols and Pictographs, Transport and Map Symbols". Glagolitic and Coptic are not among them. Source: https://raw.githubusercontent.com/ghostty-org/ghostty/v1.4.0/src/renderer/cell.zig lines 230-246, checked 2026-12-02.
- Claude Code's own fast mode dialog names its keys as words: "Space to toggle · Enter to confirm · Esc to cancel". Source: RES-302, point 4 table (run f2), checked 2026-12-02.
- `bun font/build-r89.ts` wrote `font/BrainR89.ttf` with 11068 glyphs, 405 new; a read back found every code. The key ends U+16D4 and U+16D5 and the key letter `e` (U+2C45) span y −436 to 2064, the whole cell. The 94 small hint letters have a union box of x 170 to 1041 and y −419 to 1304, inside the plane-16 range. Source: row89/font/build-r89.ts, verify-r89.ts and check415.ts output, checked 2026-12-02.
- Runs h57 (full 210 by 60), h58 (full 160 by 44), h59 (classic 210 by 60) and h60 (classic 160 by 44): no tree was refused, and the prompt took `Y` and `X` after the dialogs. In focus mode each statusline draw had 3 rows of `maxRows` 5. Row 58 of h57 starts at the left with the key `enter` (U+16D4, U+2C45 U+2C4E U+2C54 U+2C45 U+2C52, U+16D5), then small text, then ` · `. Source: row89/log/h57 to h60/r89-events.log (`draw {"maxRows":5,…,"rows":3,"note":""}`) and debug.log, row89/out/h57-01-210x60-focus-model.txt rows 56 to 58, made with row89/harness/run414.zsh, checked 2026-12-02.
- Low terminals (full, 160 columns): with 18 rows the statusline had `maxRows` 2 and drew the hints with no empty row above (`hints in 3 rows, no empty row above (maxRows 2)`). With 14 rows it had `maxRows` 0 and drew nothing. Source: row89/log/h62r18, h62r24 and h61/r89-events.log, checked 2026-12-02.

The version 4.16 measures, build and checks:

- Image 26 (2000 by 171): the pink pill spans y 12 to 44 at x 120. The key `enter` has bright rows at y 77 to 79 (top line), 90 to 99 (letters) and 108 to 109 (bottom line) at x 70, and bright columns at x 25 to 26 (left line), 42 to 118 (letters) and 133 to 135 (right line) at y 92. The text "open" spans y 94 to 107 and the mid dot y 91 to 95. Source: images/26.png of this session, read with row89/font/measure-416.ts, checked 2026-12-02.
- Ghostty lets "symbol-like" glyphs "extend to 2 cells wide if there's space, and if the previous glyph wasn't also a symbol". Source: https://raw.githubusercontent.com/ghostty-org/ghostty/v1.4.0/src/renderer/cell.zig lines 264-270, checked 2026-12-02.
- `bun font/build-r89.ts` wrote `font/BrainR89.ttf` with 11069 glyphs, 406 new, and printed `{"HK_BASE":429,"HK_SPACE":678,"HK_E_INK":235,"HK_SIDE":568.5,"sideSpace":666}`. A read back found every code. The key open end U+16D4 spans x 569 to 1263. The small "e" spans y 405 to 1224, and the 94 small letters stay inside the plane-16 range (y 10 to 1733). Source: row89/font/build-r89.ts, verify-r89.ts and check415.ts output, checked 2026-12-02.
- Runs h63 (full 210 by 60), h64 (full 160 by 44), h65 (classic 210 by 60) and h66 (classic 160 by 44): no tree was refused, and the prompt took `Y` and `X`. In focus mode each statusline draw had 4 rows of `maxRows` 5: the pills, `⠀`, the hints and `⠀`, with Claude Code's "auto mode on" line after them. Low terminals: 20 rows gave `maxRows` 3 and 3 rows, and 18 rows gave `maxRows` 2 and the hints with no empty row above. Source: row89/log/h63 to h66, h67r18 and h67r20/r89-events.log and debug.log, row89/out/h63-01-210x60-focus-model.txt rows 55 to 59, made with row89/harness/run414.zsh, checked 2026-12-02.

The version 4.17 build and checks:

- `bun font/build-r89.ts` wrote `font/BrainR89.ttf` with 11484 glyphs, 821 new; a read back found every code. Every printable character has title pieces. The title "M" spans y −498 to 996 in its top pieces and 632 to 2127 in its bottom pieces, with its capitals from y 632 in the lower row to 996 in the upper row. The label "E" (U+A644) spans y −798 to 252, so its capitals start 29 px below the row top. Source: row89/font/build-r89.ts, verify-r89.ts and check417.ts output, checked 2026-12-02.
- Runs h72 (full 210 by 60), h73 (full 160 by 44), h74 (classic 210 by 60), h75 (classic 160 by 44) and h76 (full 160 by 60): no tree was refused, and the prompt took `Y` and `X`. At 210 by 60 the forms were "blank rows, effort and fast mode side by side, title at twice the size (20 of 23 rows)" for the model dialog, "(20 of 23 rows)" for the Directory pill and test page 1, and "(18 of 23 rows)" for test page 2. At 160 by 44 they were "one-row items (7 or 8 of 15 rows)". While a dialog was open the statusline drew 2 rows (`hints in 0 rows`); in focus mode it drew 4. The dialog hint row starts with the key ↑↓ (U+2C80) in `#7f848e`. Source: row89/log/h72 to h76/r89-events.log and debug.log, row89/out/h72-02-210x60-model-look1.txt rows 34 to 51, h76-08-160x60-groups-look1.txt and h76-12-160x60-groups-page2-down2-space.txt, made with row89/harness/run414.zsh, checked 2026-12-02.

The version 4.18 sources and checks:

- The build's `contour` reverses every contour whose signed area is positive, so all its contours turn one way; `piece` returns `contour(...)`. Source: row89/font/build-r89.ts, functions `contour` and `piece` (4.17), checked 2026-12-02.
- The 4.18 title of "Model" has 8 cells of two rows. Its cells 1 to 5 hold contours of both directions (top row `1:--+ 2:-+ 3:-+ 4:-+-+ 5:-+`). `bun font/build-r89.ts` printed `{"titleCodes":218}` and wrote 11326 glyphs; a read back found every code. Source: row89/font/build-r89.ts, verify-r89.ts and check418.ts output, checked 2026-12-02.
- The band draws its mark with `!sn&&Gn&&e(Uge,{onCollapse:()=>xr(!0)})`. Here `Uge` is `e(g,{position:"absolute",top:0,right:CV,children:e(c0,{label:"[-]",onAction:h.onCollapse})})` with `CV=1`, `Wge=5`, and the collapsed row is `▸ plugin panel hidden · ${h.shortcut} or click to show`. The toggle is `Kn("abovePrompt:toggle",()=>{if(!Us)return!1;xr(!sn)},{context:"Chat"})`. Source: ~/.local/share/claude/versions/2.1.334 at bytes 358916369 and 358931027, read with a Python `mmap` search, checked 2026-12-02.
- `RenderComponent` lists 34 sites: AskUserQuestion, Ask, UserMessage, AssistantMessage, CodeBlock, ToolUse, ToolResult, ToolGroup, ToolProgress, CommandOutput, Spinner, TurnDuration, InfoNotice, Welcome, SessionMode, PromptHint, StatusLine, Placeholder, AbovePrompt, AbovePromptList, BesidePrompt, BesidePromptList, AgentRow, CommandRow, ContextMenu, Pane, Placed, Backdrop, Underlay and UnderlayList. None is the band's mark or frame. Source: row89/plugin/.claude-plugin/types/claude-code/index.d.ts:14212, checked 2026-12-02.
- The docs say: "The band stays collapsed until the user expands it … Your mod can't expand it" (saved as row89/docs/interface.md). Source: https://code.claude.com/docs/en/plugins/mods/interface.md#when-the-user-collapses-the-band, checked 2026-12-02.
- `$.ui.place` "Places one row at the transcript's end, which scrolls with the conversation". Source: index.d.ts:3326-3337, checked 2026-12-02.
- Run h77wide (`R89_WIDE=1`, full 160 by 60, `bodyColumns` 155): the first row of the band still ends with `[-]`, and the panel's right edge is cut off. Run h82 (`looks418.ts`, full 160 by 60): the collapse, the pane and the expand as described above; no tree refused; the prompt took `X` at the end. Runs h78 to h81 (210 by 60 and 160 by 44, both renderers): no tree refused, the prompt took `Y` and `X`, and the forms say "title at 1.5 times the size" (20 of 23 rows at 210 by 60). Source: row89/log/h77wide, h78 to h82/r89-events.log and debug.log, row89/out/h77wide-02-160x60-model-look1.txt rows 30 to 36, h82-03-160x60-collapse.txt row 50, h78-02-210x60-model-look1.txt row 34, checked 2026-12-02.
- A pane is placed "docked beside a fullscreen transcript from 110 columns, else inline above the prompt. Unasked it is placed from 144 terminal columns (110 for an id the person opened from this plugin before …)". Source: row89/plugin/.claude-plugin/types/claude-code/index.d.ts:22396-22399, checked 2026-12-02.
- `Pane.placement` is "`dock` beside the transcript (the terminal in fullscreen from 110 columns), or `inline` above the prompt", and `bodyColumns` counts "none under a mark of the engine's: the close mark sits on a row of the frame's own". Source: index.d.ts:15869-15876, checked 2026-12-02.
- `PaneOpenArgs` has `id`, `title`, `focus` ("A request, not a grant: the surface focuses (and raises) the pane only while the prompt has the keys over an empty composer"), `closeOnEscape`, `holdToasts`, `backgroundColor`, `rows` ("A request, not a grant … the dock ignores it"), `columns`, `placement` (`'widget' | 'full'`) and `wait`. None turns off the frame or the mark. Source: index.d.ts:10685-10821, checked 2026-12-02.
- The docs: "Opened by your mod acting by itself … the pane appears only in a terminal at least 144 columns wide. After the user has opened that pane once themselves, 110 columns is enough". Source: https://code.claude.com/docs/en/plugins/mods/interface.md#when-a-pane-waits-for-a-wider-terminal (saved as row89/docs/interface.md), checked 2026-12-02.
- The two web sources Gemini named say the same of 144 and 110: "a pane opened without the user asking is placed from 144 terminal columns, or 110 after the user has opened it once" (aicatchup), and "A pane your mod opens by itself (timer, `turn.start`) appears only in a terminal 144 columns wide, 110 after the user has opened it once" (the skill file). Neither says a pane has no mark. Source: https://aicatchup.com/skills/how-to-build-a-claude-code-mod and https://github.com/pooriaarab/skills/blob/main/claude-code-mods/SKILL.md (read as data), checked 2026-12-02.
- Runs h83p1 (full 210 by 60), h83p2 (full 140), h83p3 (full 100) and h83p4 (classic 210), with `R89_DIALOG=pane` and `$.ui.open({ id, title, rows: 24, focus: true, closeOnEscape: true, holdToasts: true })`. The Pane props were `{"bodyColumns":89,"placement":"dock","isFocused":false}`, `{"bodyColumns":62,"placement":"dock",…}`, `{"bodyColumns":96,"placement":"inline",…}` and `{"bodyColumns":206,"placement":"inline",…}`. `pane.open` gave `{"isPlaced":true}` in each. The inline frame's top line is `╭──…──✕─╮`, and the docked pane has `✕` on its first row. No tree was refused, and the prompt took `X`. Source: row89/log/h83p1 to h83p4/r89-events.log and debug.log, row89/out/h83p1-02-210x60-pane-model.txt rows 1 to 6, h83p3-02-100x60-pane-model.txt row 33, h83p4-02-210x60-pane-model.txt row 9, checked 2026-12-02.
- `prependPlugins` and `appendPlugins` have the scope "User or managed": "Claude Code reads the key from managed settings. It reads the key from user settings only on a machine with no managed settings or `managed-mcp.json` file, in a session whose credential isn't a Team or Enterprise `/login`. It ignores the key in project and local settings and in a `--settings` file". Source: https://code.claude.com/docs/en/settings-reference.md#prependplugins (saved as row90/docs/settings-reference.md lines 4410-4436), checked 2026-12-02.
- The chain order: "1. The built-in guard … mods your organization lists in `prependPlugins` … 2. Mods you install 3. Mods your organization lists in `appendPlugins` 4. Other mods built into Claude Code". Source: https://code.claude.com/docs/en/plugins/mods/events.md (saved as row90/docs/plugins_mods_events.md lines 440-446), checked 2026-12-02.
- Runs h84l1 (full 210 by 60), h84l2 (classic 210 by 60) and h84l3 (full 210 by 60, `prependPlugins: ["brain@inline"]` in user settings; debug log: "prependPlugins from user settings: brain@inline" and "hooks module brain@inline loaded (worker, environment 1, tier prepend)"). In each the `AbovePromptList` hook drew the dialog (`list {"rows":0,"bodyColumns":205,…}`), and no tree was refused. The first row of the band still ends with `[-]`. Source: row89/log/h84l1 to h84l3/r89-events.log and debug.log, row89/out/h84l1-02-210x60-pane-model.txt row 33, h84l2-02-210x60-pane-model.txt row 9 and h84l3-02-210x60-pane-model.txt row 33, made with row89/harness/looks-pane.ts, checked 2026-12-02.

The version 4.19 build and checks:

- `bun font/build-r89.ts` wrote `font/BrainR89.ttf` with 11652 glyphs, 989 new; a read back found every code. The low key end U+1560 spans y −998 to 1502, and the usual one U+16D4 spans −436 to 2064 (9 px, 562 units). The low small "e" U+1606 spans −157 to 662 (usual: 405 to 1224). The low label "E" U+1625 spans −1361 to −311 (usual: −798 to 252). The raised description "e" U+1544 spans 530 to 1647. The segment's bottom line U+101095 now spans y 1377 to 1564. Source: row89/font/build-r89.ts, verify-r89.ts and check419.ts output, checked 2026-12-02.
- Runs h85 (full 210 by 60), h86 (full 160 by 44), h87 (classic 210 by 60) and h88 (classic 160 by 44): no tree was refused, and the prompt took `Y` and `X`. At 210 by 60 the forms were "cells, blank rows, title at 1.5 times the size" with 20 of 23 rows for the model (effort and fast mode side by side), the Directory pill and test page 1 dialogs, and 18 rows for test page 2. In the Directory pill dialog the description row holds U+1536 U+1547 U+1540 U+1553 ("What"), and the hint row starts with U+1560 U+15C0 U+1561. At 160 by 44 the full layout took the one-row form (7 or 8 of 15 rows). Source: row89/log/h85 to h88/r89-events.log and debug.log, row89/out/h85-15-210x60-show-look1.cells.json rows 36 and 51, made with row89/harness/run414.zsh, checked 2026-12-02.

## Follow-ups
- The spec carries the final reference (version 5.0) and its golden captures into SPEC-010: which codes and which codepoint maps the product's font and setup take for these glyph sets (the test font uses Runic, Glagolitic, Coptic, Canadian Syllabics and Cyrillic Extended-B codes, and plane 16).
- DEC-151 and the effort fallback `medium` (4.13): a decision for the spec.
- The band's `[-]` mark (DEC-183): only a change in Claude Code can remove it.

## Next action
The main session writes the spec from the part "Final reference (version 5.0)" and the frozen prototype in ~/Dev/ACMElabs/brain-statusline-scratch/session-5/row89/final/. The build's screen test replays the key sequences of final/golden/states.jsonl and compares the cells with the golden files.
