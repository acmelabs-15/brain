---
id: RES-303
status: in-progress # in-progress | resolved
kind: task
from: IDEA-022#89 # a row (IDEA-NNN#NN, SPEC-NNN#NN), an idea or spec (IDEA-NNN, SPEC-NNN), or user
date: 2026-12-02
outcome: partial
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

## Follow-ups
- After Peter's look: do the version 4 shapes meet without a seam or a step in Ghostty, and do the three fit numbers (110, 70, 62 units) need a change? This also decides whether the product's font build takes these shapes.
- Is a full row of padding above and below a box acceptable, or should a box drop its outline to get a half-row edge (Ghostty's `▄` and `▀` with the fill as the text color)?
- Which keys do rows 91 and 92 name? A key of several letters needs a decision on its glyphs (compromise 5 of version 4).
- The product path: are 16 more Runic codes and the plane-16 key codes the right place in `Brain`, and does the setup accept a font change for them?

## Next action
Peter installs the test font, opens the test window and judges look 1 (version 4) against the other looks with `v` in a dialog. The font is one file with its own family name; the launcher prints these lines too:

```text
cp ~/Dev/ACMElabs/brain-statusline-scratch/session-5/row89/font/BrainR89.ttf ~/Library/Fonts/BrainR89.ttf
zsh ~/Dev/ACMElabs/brain-statusline-scratch/session-5/row89/launch.zsh --dry
rm ~/Library/Fonts/BrainR89.ttf
```

The last line removes the font after the check. Add `--classic` for the classic renderer. Then the main session saves his choice and resolves this record.
