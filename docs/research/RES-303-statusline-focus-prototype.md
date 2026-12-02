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

## Answer
The done condition: each of the four points has an answer with a source (a doc, a type file line, a file of the code, or a headless test run with its output), and the prototype has the best way on. Peter then judges the look in a test window. All four points have an answer. Peter's look check is open, so the outcome is partial.

Words in this record:

- "Chosen value": the value of a segment control that has the pink fill.
- "Container": the dim shape around the values of one segment control.
- "Cap": one cell at the left or right end of a one-row shape. Its glyph has the fill as its text color, and the cell under the shape as its background.
- "Segment ends": the two caps U+E0D7 and U+E0D6 that the real mod puts at the inner edges of the segments of a pill. The font `Brain` draws them.
- "Gap": a strip of the parent's background between a border line and the fill of a Box.
- "Look N": the looks of version 3 of the prototype. In a dialog, `v` steps through them.

### The short answer

- **Recommended: the segment ends, look 1.** The chosen value is U+E0D7, the value with a space on each side, then U+E0D6. Each cap cell has the text color `#ff6b80` and the background of the container (`#393d46`). The value cells have the fill `#ff6b80` and the text color `#ffe8ee`. These are the codes and the pink of the real statusline pills. The shape is one row, with small round corners and no gap. The prototype draws it, and it is on by default.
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

## Follow-ups
- Font shapes for a rounded fill higher than one row: which glyphs (four corners, or top and bottom caps), at which codes, and do they meet the cell edges in Ghostty without a seam?
- Does the dialog keep the container outline with its gap (look 1), or draw the container as one row with no outline (look 2)?
- What does the focus mark of a control look like in look 2, where no outline is possible?

## Next action
Peter opens the test window and judges look 1 against the other looks with `v` in a dialog:

```text
zsh ~/Dev/ACMElabs/brain-statusline-scratch/session-5/row89/launch.zsh --dry
```

Add `--classic` for the classic renderer. Then the main session saves his choice and resolves this record.
