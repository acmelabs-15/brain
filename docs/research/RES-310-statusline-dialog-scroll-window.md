---
id: RES-310
status: resolved # in-progress | resolved
kind: research
from: SPEC-010#56 # a row (IDEA-NNN#NN, SPEC-NNN#NN), an idea or spec (IDEA-NNN, SPEC-NNN), or user
date: 2026-12-03
outcome: answered
---
# RES-310: A dialog in its full form with a scroll window

## Question
At checkpoint 56 Peter saw the one-row form of the dialogs in a window of 44 rows and called it wrong. He wants this: a dialog in the band always draws its full form, with a fixed header (the title and the description) and a fixed footer (the hint row). The body between them is a window that scrolls, by the mouse wheel, or when Up and Down move the focus to a control outside the window. His words are in `~/Dev/ACMElabs/brain-statusline-scratch/session-7/DIALOG-SCROLL-input.md`, with ten claims of a text from another AI tool.

Can the mod build this with the mods API of Claude Code 2.1.334, in fullscreen rendering, in the classic renderer and in the pane? What does it cost?

## Answer
Yes, with limits. The record gives facts and options. Each choice is Peter's.

Words in this record: the **engine window** is the window that Claude Code moves over a tree that is taller than the band. The **own window** is a window that the mod makes: the mod draws the header, some rows of the body and the footer, and the tree is not scrolled by Claude Code. The **engine row** is the row "↓ n more" that Claude Code draws under a tree that is taller than the band.

### What holds
- **The rows of the band.** In fullscreen rendering the band gets half of the terminal rows less 7: 5, 8, 15 and 23 rows at 24, 30, 44 and 60 terminal rows. In the classic renderer the band gets the terminal rows, and it shows the terminal rows less 9.
- **The rows of the full form.** The header is 5 rows and the footer is 3 rows. A segment control with its label is 6 rows, and an item box is 4 rows.
- **A fixed header and footer: yes.** The mod can draw an own window. The types name this pattern for `ui.scroll`, and probe 5 shows it.
- **Up and Down: yes.** The mod gets each key first through `ui.key`, in both renderers and in the pane. Nothing of Claude Code takes Up, Down or Page Down away while the dialog of the mod is open and no question or menu of Claude Code is open.
- **The mouse wheel: yes, with a cost, and only in fullscreen rendering.** Claude Code raises `ui.scroll` for a wheel tick over the band only while the tree is taller than `maxRows`. So an own window with the wheel must make its tree 2 rows too tall, and the engine row then shows under the dialog all the time. In the classic renderer Claude Code turns on no mouse mode, so no wheel reaches it.
- **The pane scrolls by itself**, by the keys and by the wheel, as one unit with no fixed header. A docked pane has the terminal rows less 8.

### From which terminal height a dialog fits

| Dialog | Rows | Fullscreen rendering, no scroll | Classic renderer, no scroll |
|---|---|---|---|
| Model, three controls one under the other | 26 | 66 rows | 35 rows |
| Model, EFFORT and FAST MODE side by side | 20 | 54 rows | 29 rows |
| Model with no `fast` row | 20 | 54 rows | 29 rows |
| Directory | 20 | 54 rows | 29 rows |
| Test dialog of the multi select | 19 | 52 rows | 28 rows |

These heights are computed from the two rules of probe 2 and probe 13. No session ran at them.

### The own window in fullscreen rendering, with the full header and footer (8 rows)

| Terminal rows | `maxRows` | Window, keys only | Window with the wheel | What the window holds |
|---|---|---|---|---|
| 24 | 5 | none | none | The header and the footer do not fit |
| 30 | 8 | 0 rows | none | The header and the footer only |
| 38 | 12 | 4 rows | 3 rows | One item box, with keys only |
| 42 | 14 | 6 rows | 5 rows | One segment control, with keys only |
| 44 | 15 | 7 rows | 6 rows | One segment control or one item box |
| 60 | 23 | 15 rows | 14 rows | Two segment controls; the Directory dialog fits whole |
| 66 | 26 | all | all | The Model dialog fits whole |

Probe 2 measured `maxRows` at 24, 30, 44 and 60 rows. The rows 38, 42 and 66 are computed from its rule.

A header with the plain title and no blank rows is 3 rows, and its footer is 2 rows. Then the window at 44 terminal rows is 10 rows: one segment control, or two item boxes.

### What the mod does today

| Terminal rows | Fullscreen rendering | Classic renderer |
|---|---|---|
| 24 | The one-row form (8 rows) in a band of 5 rows: the engine window, by the types | The form of 20 rows; 15 rows show, so its top leaves the screen, by probe 6 |
| 30 | The one-row form | The roomiest form; the Model dialog of 26 rows is taller than the 21 rows that show |
| 44 | The one-row form | The roomiest form |
| 60 | 20 rows: Model side by side, Directory in its full form | The roomiest form |

The one-row form shows while `maxRows` is under 17: in fullscreen rendering under 48 terminal rows.

### The cut at the edge of a window
A cut between two rows of one control breaks its shape. A segment control without its top outline row shows its two side lines with no line above them, because the side lines run into the next row. An item box without its top edge row is an open box. The fill of a chosen item is cut in the same way. A cut between two controls is clean: each control starts and ends in its own rows, and the spaces of 58 px and 40 px lie inside those rows. So a scroll by whole controls keeps each shape whole. Its cost: the units are 6 rows and 4 rows, so a window can have empty rows at its end. This comes from the glyph measures; no probe drew it, because the look needs a Ghostty window.

### The ten claims

| # | Claim | Result | Evidence |
|---|---|---|---|
| 1 | The band has no scroll container; Claude Code scrolls the site as one unit, so a header scrolls away | True for the engine window. False as a limit | `Box` has `overflow` `visible` or `hidden` and `overflowX` only (types 1436, 1444). A `ui.scroll` hook can keep the engine window and move its own rows (types 5842 to 5853, probe 5). The wheel moves the engine window too, not only the keys |
| 2 | The band takes the rows of its content, up to half of the terminal rows | Not exact | The half is the cap of the bottom slot "the prompt's included" (types 15527 to 15533). Probe 2: `maxRows` is half less 7. In the classic renderer `maxRows` is the terminal rows |
| 3 | `Box` takes `height`, and `flexGrow: 1` on the middle `Box` fills the rest | True | Types 1399 and 1415. Probe 12: with `height` 10 the footer is on row 10 |
| 4 | `Box` has `overflowX` (from 2.1.326) and no vertical scroll | True for 2.1.334. The version is not decided | Types 1436 to 1444. No source for 2.1.326 was read |
| 5 | The mod keeps its own offset, cuts its rows and draws them between a header and a footer | True, and not complete | Probe 5. The claim does not say that the wheel raises `ui.scroll` only for a tree taller than `maxRows` (probe 4) |
| 6 | `e.viewport.rows`, `e.props.bodyColumns` and `e.props.isCollapsed` exist | True | Types 16160 to 16166, 15547, 15522. Probe 2: `viewport.rows` is the terminal rows. A change of height alone draws nothing again (types 16163) |
| 7 | `Button` takes `hotkey`, `plain`, `dimColor`, `label`, `key`, `onPress`; `$.ui.invalidate('ui.render')` draws again | True | Types 1580, 1591, 1603, 1621, 1626, 1679, 14632, 5839. Each probe mod used the call |
| 8 | Claude Code keeps Up and Down, so a mod binds `j` and `k` | False | `ui.key` fires "before anything on screen handles it" (types 5866 to 5872). Probe 3: Down reaches the hook at the prompt and in the focused band. The dialogs use Up and Down today. Only a `hotkey` of a `Button` cannot be an arrow (types 1593 to 1595) |
| 9 | A text needs `wrap: 'truncate-end'` so that it takes one row | True for a text wider than the band | Types 15544 to 15545 and 19474. The dialog of the mod cuts each row to the columns itself and sets no `wrap` |
| 10 | 45 % of the terminal rows is "just under the cap of 50 %" | False | Probe 2: `maxRows` is 21 % of 24 rows, 34 % of 44 rows and 38 % of 60 rows. A tree of 45 % is taller than the band at each height |

### Options

| Option | What it is | Wheel | Fixed header and footer | Limits |
|---|---|---|---|---|
| A. Own window, keys only | The tree always fits `maxRows`. Up and Down move the focus and bring its control into the window | No | Yes | No wheel. In the classic renderer the mod must take a cap of its own, the terminal rows less 9, which is a measure of the probe sessions and not a prop |
| B. Own window with the wheel | As A. The tree is 2 rows taller than `maxRows`, and a `ui.scroll` hook takes each tick and moves the own window | Yes, in fullscreen rendering | Yes | The engine row "↓ n more" shows under the dialog while the body does not fit, and the window is 1 row less. The count is the count of the 2 or more extra rows, never an "↑" count. In the probes the first tick in the other direction raised no event. In the classic renderer it is option A |
| C. Engine window | The mod always draws the full dialog. Claude Code scrolls it. On Up and Down the mod calls `$.ui.scroll` with the key of the control | Yes, in fullscreen rendering | No | The title, the description and the hint row scroll away. The cut is by rows, so shapes break at both edges. The engine row shows. In the classic renderer the top of the dialog leaves the screen |

A fourth way, for a band that is too low for any window: the dialog opens in the docked pane, which has the terminal rows less 8. DEC-204 has Peter's words that the dialog "isn't meant to be displayed in the pane", so this is a question, not an option of the agent.

### Recommendation
Build the own window: a fixed header and footer, a body that moves by whole controls, and Up and Down that bring the control with the focus into the window. Add the wheel (option B) only if Peter accepts the engine row under the dialog; else it is option A. Option C does not give the fixed header and footer that Peter asked for.

### The cost
- **Spec.** R15.5 (the first form that fits the band), R15.8 (`Dialog` owns "the forms that fit the band"), R15.11 (one more named exception of the replay), R15.13 (the limit of the one-row form goes; the engine row is a new limit with option B) and the Testing Strategy (a stand-in for `ui.scroll`). DEC-185 gets a line for the change of the reference, from a new decision.
- **Golden states.** 29 of the 174 states show the one-row form, all at 160 by 44: these change in each option. 19 more, at 210 by 60 in fullscreen rendering, show the Model dialog side by side in 20 rows: these change only if "full" means the three controls one under the other. The 29 states of the classic renderer and the 6 states of the pane do not change. The golden files stay; the changed states become a named exception.
- **Code.** `mod/ui/dialog.ts` (the forms; the header, the body and the footer as parts; the window), `mod/ui/segment-control.ts` and `mod/ui/select.ts` (the prop `oneRow` goes with the one-row form), `mod/statusline/dialogs.ts` (the first control of the window in the dialog state, and its move at Up and Down), the focus state value, and for option B a `ui.scroll` hook in `mod/register.ts` with its function. Tests: `dialog.test.ts`, `dialogs.test.ts`, `segment-control.test.ts`, `select.test.ts`, `focus-golden.test.ts`, the stand-in, and the screen plan of the focus at a low window. `docs/statusline.md` gets the new keys and limits.

### Where this record reads Peter's words in another way than the task text
- **"The small forms go."** Peter called the one-row form wrong. He did not name the other steps: the plain title, no blank rows, and EFFORT beside FAST MODE. Each of them draws each control in full. Question 1 and question 2 ask.
- **"We just always assume fullscreen rendering."** The wheel and a cap of the band exist only in fullscreen rendering. So the sentence can mean: the design is made for fullscreen rendering. Question 5 asks what the classic renderer then gets.

### Questions for Peter
1. Is the Model dialog with EFFORT beside FAST MODE (20 rows) a full form? At 60 terminal rows it shows all three controls. The form with the three controls one under the other (26 rows) shows two of them there and needs a scroll.
2. Do the plain title and the form with no blank rows stay as steps before the scroll starts? At 44 terminal rows they make the window 10 rows; with the full header and footer it is 7 rows.
3. The wheel costs the engine row "↓ n more" under the dialog. Does Peter accept it, or is the scroll by Up and Down only?
4. What shows when the window is smaller than one control: in fullscreen rendering under about 42 terminal rows for the Model dialog and 38 for the Directory dialog, with the full header and footer? The ways: the one-row form stays as the last step, the dialog opens in the docked pane, or the header gets smaller first.
5. In the classic renderer: the same own window by keys, with a cap that the mod estimates, or the dialog as it is today?
6. Does the window move by whole controls (each shape stays whole), or by rows (shapes break at the edges)?
7. Does the dialog in the pane stay as it is? The pane scrolls by itself.

## Findings
- The mods API types of Claude Code 2.1.334 have each name that this record uses: `ui.scroll`, `ui.key`, `SiteScroll`, `UiScrollInput`, `$.ui.scroll`, `overflowX`, `height`, `flexGrow`, `hotkey`, `plain`, `isCollapsed`, `bodyColumns`; the line numbers in the other findings are those of the 2.1.335 file. Source: `~/Dev/ACMElabs/brain-statusline-scratch/res-mode/mod/.claude-plugin/types/claude-code/index.d.ts` lines 1399 to 1444, 1603, 1621, 5849, 5884, 15482, 15507, 15514, 18373, 22662 and 22708, checked 2026-12-03.
- `maxRows` of `AbovePrompt` is "Rows the band may take: in fullscreen, what the bottom slot has left above the prompt; otherwise the terminal's height", the slot "is capped at half the terminal's rows, the prompt's included", and "a tree of at most `maxRows` rows shows whole; a taller one scrolls in a window of `scroll.bodyRows`". Source: `.claude-plugin/types/claude-code/index.d.ts:15527`, checked 2026-12-03.
- The band's `scroll` is "engine-owned, moved by the wheel, and by the person's keys while the band is focused", and `bodyRows` is "`maxRows` less the `n more` row". Source: `.claude-plugin/types/claude-code/index.d.ts:15548`, checked 2026-12-03.
- `ui.scroll` "fires before a site's window moves: the person's wheel or scroll keys on a `Pane` body or the `AbovePrompt` band, at its edges too", and a hook with no `next` "leaves it undrawn, so a hook drawing its own rows under a header moves them by `e.by` and invalidates". Source: `.claude-plugin/types/claude-code/index.d.ts:5842`, checked 2026-12-03.
- `UiScrollInput` has `component`, `requestId`, `offset`, `by` ("a wheel tick `-1` or `1` at rest", "a page key `bodyRows`"), `bodyRows`, `contentRows`, `origin` and `pointer`, the body cell under the wheel. Source: `.claude-plugin/types/claude-code/index.d.ts:22761`, checked 2026-12-03.
- A search of the types for wheel, scroll, pointer and mouse finds three ways to hear the mouse: `ui.scroll` (the wheel over a pane or the band), `ui.pointer` (a click on the bare backdrop only) and `onPointer` of a `Client`, whose event types are `down`, `move`, `up`, `enter` and `leave`, with no wheel. Source: `.claude-plugin/types/claude-code/index.d.ts:2025`, checked 2026-12-03.
- `Box` has `flexGrow`, `height`, `overflow` (`visible` or `hidden`) and `overflowX` (`visible` or `scroll`), and no prop for a vertical scroll. Source: `.claude-plugin/types/claude-code/index.d.ts:1399`, checked 2026-12-03.
- `ui.key` fires "for a key pressed at the prompt, in a `Pane` or in the band, before anything on screen handles it"; it is never raised under the engine's own question, dialog, menu or search, in an agent's view, in a full pane, or for a chord, a paste or keys read at once; unanswered in 50 ms, the key goes on. Source: `.claude-plugin/types/claude-code/index.d.ts:5866`, checked 2026-12-03.
- The `action` of a `ui.key` event names what the key is bound to: `scroll:lineUp`, `:lineDown`, `:pageUp`, `:pageDown` at the prompt, and `pane:scrollUp`, `:scrollDown`, `:pageUp`, `:pageDown` in a pane or the band. Source: `.claude-plugin/types/claude-code/index.d.ts:22274`, checked 2026-12-03.
- `$.ui.scroll` takes `to` (a `requestId`, a `key` of an element of the plugin, `start` or `end`), `in` (the site) and `block` (`start`, `center`, `end`, `nearest`). Source: `.claude-plugin/types/claude-code/index.d.ts:22715`, checked 2026-12-03.
- The scroll of a `Pane` is "engine-owned, moved by the person's keys while the pane is focused", its `bodyRows` is "the room's rows, never the rows showing", and a pane docks "in fullscreen from 110 columns". Source: `.claude-plugin/types/claude-code/index.d.ts:15914`, checked 2026-12-03.
- `viewport.rows` is "cells down the whole surface, not the room left for this component", and "a change of height alone re-draws nothing". Source: `.claude-plugin/types/claude-code/index.d.ts:16160`, checked 2026-12-03.
- Probe 1, the rows of each dialog from `dialogLayout`: Model with the `fast` row 26 rows, or 20 rows with EFFORT beside FAST MODE; Model with no `fast` row 20; Directory 20; the test dialog 19; the one-row form 8 rows, or 7 with no `fast` row, taken while `maxRows` is under 17; the width from 75 to 205 columns changes no count. Source: `~/Dev/ACMElabs/brain-statusline-scratch/session-7/dialog-scroll/probe-rows.out`, checked 2026-12-03.
- Probe 1, the rows of the full Model dialog: the top edge, 2 title rows, the description and a blank row (5 rows); three controls of 6 rows each, a label row and 5 rows; a blank row, the hint row and the bottom edge (3 rows). An item box of the Directory dialog is 4 rows. Source: `~/Dev/ACMElabs/brain-statusline-scratch/session-7/dialog-scroll/probe-rows-full.out`, checked 2026-12-03.
- Probe 2, eight dry sessions of Claude Code 2.1.335 at 160 columns with the Brain statusline on: in fullscreen rendering `maxRows` is 5, 8, 15 and 23 at 24, 30, 44 and 60 terminal rows, and `bodyRows` is 1 less; in the classic renderer `maxRows` is 24, 30, 44 and 60; `viewport.rows` is the terminal rows in each session. Source: `~/Dev/ACMElabs/brain-statusline-scratch/session-7/dialog-scroll/p2-rows.out`, checked 2026-12-03.
- With no Brain statusline, `maxRows` at 44 terminal rows in fullscreen rendering is 17, so the 2 rows of the statusline come off the band. Source: `~/Dev/ACMElabs/brain-statusline-scratch/session-7/dialog-scroll/out/p2-smoke/fullscreen-160x44-0-start.txt`, checked 2026-12-03.
- Probe 3, a tree of 40 rows in a band of `maxRows` 15 in fullscreen rendering: Claude Code shows 14 rows and the row "↓ 26 more"; a wheel tick down over the band raises `ui.scroll` (`by` 1, origin `person`, the pointer row) and moves the window, and the row reads "↑ 1 more · ↓ 25 more". Source: `~/Dev/ACMElabs/brain-statusline-scratch/session-7/dialog-scroll/p3-tall-full.out`, checked 2026-12-03.
- Probe 3, the keys: at the prompt Down raises `ui.key` with the action `history:next` and Page Down with `scroll:pageDown`, and neither moves the band; after Ctrl+X Tab, Down raises `ui.key` at `AbovePrompt` with `pane:scrollDown` and moves the window by 1, and Page Down moves it by 14. Source: `~/Dev/ACMElabs/brain-statusline-scratch/session-7/dialog-scroll/p3-tall-full.out`, checked 2026-12-03.
- Probe 4, a tree of 6 rows in a band of `maxRows` 15: four wheel ticks over the band raise no `ui.scroll`. Source: `~/Dev/ACMElabs/brain-statusline-scratch/session-7/dialog-scroll/p4-fits-full.out`, checked 2026-12-03.
- Probe 5, an own window: a tree of a header row, 12 body rows, a footer row and 2 more rows (16 rows, `maxRows` 15); the hook takes each `ui.scroll` and moves its own offset; the header and the footer stay, the body rows change, the engine window stays at 0, and the row "↓ 2 more" shows under the footer in each frame. Source: `~/Dev/ACMElabs/brain-statusline-scratch/session-7/dialog-scroll/p5-own-full.out`, checked 2026-12-03.
- In probe 3 and in probe 5 the first wheel tick up after two ticks down raised no `ui.scroll`; the second tick up did. Source: `~/Dev/ACMElabs/brain-statusline-scratch/session-7/dialog-scroll/p5-own-full.out`, checked 2026-12-03.
- Probe 6, the classic renderer at 24 terminal rows: a tree of 20 rows, which is under `maxRows` 24, shows its rows 6 to 20 in the screen rows 1 to 15, and its first 5 rows leave the top of the screen; no engine row shows. Source: `~/Dev/ACMElabs/brain-statusline-scratch/session-7/dialog-scroll/out/p6-classic-20/classic-160x24-0-start.txt`, checked 2026-12-03.
- Probe 13, the classic renderer with a tree of 58 rows: 21, 35 and 51 lines of the band show at 30, 44 and 60 terminal rows, the terminal rows less 9; at 30 and 44 rows one of these lines is the engine row. Source: `~/Dev/ACMElabs/brain-statusline-scratch/session-7/dialog-scroll/p13-classic-visible.out`, checked 2026-12-03.
- In the classic renderer Claude Code turns on no mouse mode, so the terminal keeps the mouse and no wheel reaches Claude Code; a click on an element in the band works in fullscreen rendering only. Source: `docs/research/RES-299-statusline-click-and-open-folder.md:31`, checked 2026-12-03.
- Probe 7, a tree of 60 rows in a pane: the docked pane at 160 by 44 shows 36 rows and the inline pane with `rows: 10` shows 10; with the pane focused, Down raises `ui.key` at `Pane` with `pane:scrollDown` and moves the window by 1, and Page Down moves it by `bodyRows`; no engine row shows in the docked pane. The probe wrote a wheel sequence into the classic session, and the inline pane moved; a real terminal sends none there (RES-299). Source: `~/Dev/ACMElabs/brain-statusline-scratch/session-7/dialog-scroll/p7-pane.out`, checked 2026-12-03.
- Probe 7b, the docked pane in fullscreen rendering: `bodyRows` is 36, 22 and 16 at 44, 30 and 24 terminal rows, and a wheel tick over the pane moves its window and raises `ui.scroll` with the component `Pane`. Source: `~/Dev/ACMElabs/brain-statusline-scratch/session-7/dialog-scroll/p7b-pane-wheel.out`, checked 2026-12-03.
- Probe 8 and probe 9, the 174 golden states: 87 show a dialog in the band, 29 on each screen; at 160 by 44 all 29 are in the one-row form (8 or 7 rows); at 210 by 60 in fullscreen rendering 19 show the Model dialog with the `fast` row in 20 rows and 10 show a dialog in its full form of 20 rows; in the classic renderer 19 show the Model dialog in 26 rows; 6 states show the Model dialog in the pane; no state shows the test dialog. Source: `~/Dev/ACMElabs/brain-statusline-scratch/session-7/dialog-scroll/probe-golden-titles.out`, checked 2026-12-03.
- Probe 11, `$.ui.scroll({ to: { key }, in, block: "nearest" })` from a `ui.key` hook at the prompt: with the key on a `Text` the answer is `{"deny":"no element of its own is drawn under that key"}`; with the key on a `Box` the engine window moves so that the row shows (offset 17 for row 30 of 40), and `ui.scroll` is raised with the origin `plugin`. Source: `~/Dev/ACMElabs/brain-statusline-scratch/session-7/dialog-scroll/p11b-scroll-to-key-box.out`, checked 2026-12-03.
- Probe 12, a column `Box` with `height` 10, a header text, a middle `Box` with `flexGrow: 1` and a footer text: the header is on screen row 27 and the footer on row 36. Source: `~/Dev/ACMElabs/brain-statusline-scratch/session-7/dialog-scroll/p12-flex.out`, checked 2026-12-03.
- The dialog takes the first form that fits `maxRows`, of nine forms, and the one-row form when none fits; a pane gives the dialog 40 rows; an open dialog takes each key, also a key that does nothing there. Source: `mod/ui/dialog.ts:104`, `mod/statusline/dialogs.ts:369` and `mod/statusline/dialogs.ts:393`, checked 2026-12-03.
- The side lines of a segment control (U+101096, U+101097) "run 70 units into the next row"; its top line is 29 to 32 px into its row and its bottom line 8 to 11 px; an item box has its edge 20 px into its row. Source: `docs/research/RES-303-statusline-focus-prototype.md:387` and `docs/research/RES-303-statusline-focus-prototype.md:412`, checked 2026-12-03.
- Each probe session was dry: a throwaway home and config folder, a dummy key and a local stand-in for the API, with no window; each run ended with 0 model requests. Source: `~/Dev/ACMElabs/brain-statusline-scratch/session-7/dialog-scroll/run-probe.ts`, checked 2026-12-03.

## Follow-ups
- Not probed: the look of a cut and of the engine row in a Ghostty window, a terminal with an odd count of rows, the wheel of a real mouse or trackpad (the probes wrote the wheel sequence of the terminal), and Page Up, Home and End (Page Down was probed; the types name the others).
- Not decided: the version that added `overflowX` (claim 4).
- The seven questions for Peter are in the part "Questions for Peter".

## Next action
None.
