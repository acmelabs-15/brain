---
id: RES-279
status: resolved # in-progress | resolved
kind: research
from: IDEA-022#26
date: 2026-12-01
outcome: answered
---
# RES-279: How the statusline lays out at each width and height

## Question
How does Peter's statusline script (`~/.claude/statusline.ts`) lay the statusline out at each terminal width today: each rule, and each width at which the layout changes, for short, typical and long content? What does Claude Code give a mod at the `StatusLine` site for the width and the rows, and what does it do with a tree that is wider or higher than permitted?

Addition from the team lead on 2026-12-01: Peter gave his responsive rules for the mod. The record must also give the widths at each of his steps, for the three content sets.

## Answer
Sufficient answer, seven parts: (1) each rule of the script that reacts to the width or to the length of content, with its place; (2) measured widths of each pill and each group for three content sets; (3) the layout, the rows and the fit at eight widths, from runs; (4) what the `StatusLine` site does with a tree that is too high or too wide, and what `Box` and `Text` give; (5) the rows of each layout against `maxRows` at each terminal height; (6) contrary evidence and what stays unknown; (7) for each content set, the width of the right group and of the one-row layout at each of Peter's steps, the terminal width at which each step starts, the width at which the two-row layout starts against today's rule, and the smallest width at which the two-row layout fits.

All seven parts have an answer. The sources are the script, about 4,400 runs of the script, the type file and the docs of Claude Code 2.1.334, and 10 local test sessions on Claude Code 2.1.334. This record gives facts and numbers. It makes no choice for IDEA-022#25.

Words in this record:

- "Width" is the terminal width in cells. "Usable width" is the width less 4. The script and the site use the usable width.
- A "cell" is one printed character after the color codes are removed. The ring is two characters, so it is two cells. An icon is one cell, and the space after it is one more.
- "Part" is one piece of a pill, as the glossary says. The script divides a pill into parts with a divider of 4 cells.
- "Hint line" is the row of Claude Code under the statusline (`⏸ manual mode on`).

### Part 1: the rules of the script

The script is 901 lines. Its SHA-256 starts with `e053699ba6768178`.

| Rule | What it does | Lines |
|---|---|---|
| Width source | First match: `STATUSLINE_COLUMNS`, then `COLUMNS` (Claude Code sets it), then a terminal probe, then 120. | 476-489 |
| Usable width | The width less 4, and 20 at least. | 490-491 |
| Cell count | Color codes removed, then one cell for each character. | 385-388 |
| Gap | Two spaces between two pills. Two spaces at least between the two groups. | 527, 562, 808-809, 868 |
| Row split | One row when left group + 2 + right group fits the usable width. If not, two rows. | 868-869 |
| One row | Left group, spaces, right group. The spaces fill the row to the usable width. | 899-900 |
| Two rows | Left group, spacer row, right group, spacer row. Each group starts at the left. | 896-897 |
| Spacer row | One U+2800 character. It follows each pill row. So the script prints 2 rows or 4 rows. | 895-900 |
| Drop order | The vim mode text and the pull request number show only in the room that the pills leave. The pull request number goes first, then the vim mode text. They never cause the row split. | 811-888 |
| Wide group | No rule. The script prints a group in full when it is wider than the usable width. | 896-901 |

Detail of the drop order:

- The room is the usable width less the left group less 4. In the one-row layout the right group also comes off. (line 873)
- The vim mode text costs its length plus 3. `-- INSERT --` costs 15. The pull request number `#1234` costs 8. (lines 821, 854, 878)
- The vim mode text is tried first. When it does not fit, the pull request number is not shown either. (lines 877-882)
- The pull request number needs an entry in `~/.claude/gh-pr-status-cache.json`. The `pr` field of the input alone shows nothing. (lines 828-858)

The script cuts no name:

| Name | What the script shows | Lines |
|---|---|---|
| Folder | The last part of the path, in full. | 266, 531 |
| Repo | The name only, in full. The owner is never shown. | 242-260, 542 |
| Branch | In full. A detached HEAD shows the commit id of 7 characters. | 199-217, 543 |
| Model | The display name, in full. | 49, 561 |

Forms of a pill that depend on data. No form depends on the width.

| Pill | Forms | Lines |
|---|---|---|
| Folder pill | Absent when the input has no folder. | 531 |
| Repo pill | Absent outside a git repo. Two parts (repo, branch), or one part when one is absent. | 537-545 |
| Model pill | A ring when a weekly limit is known, else an icon. One more part for the effort level. One more part `fast` in fast mode. | 554-561 |
| Context pill | Layout `zones` (one bar, the default) or `split` (two bars, only with `STATUSLINE_CTX_STYLE=split`). A third form when the input has no window size. | 762, 777-802 |
| Usage pill | One pill for each limit that has a percentage: none to three (`5h`, `7d`, `spend`). A part for the reset time only when the time is in the future. The value is a percentage, or two amounts for a spend limit. | 633-678 |
| Credits pill | Absent when usage credits are off. Word form: icon and `credits`. Bar form: ring, `credits`, bar, two amounts. No bar when nothing limits the spending: icon, `credits` and one amount. One more part `total`, one more part `auto`. | 693-744 |
| Bar | Always 10 cells. | 568 |
| Level | The level changes the colors only, not the width. | 343-351 |

Fixed widths inside a value: a percentage is padded to 3 characters (line 573), the context tokens to 4 characters (line 795). Amounts are rounded to whole dollars (line 693).

### Part 2: measured widths

Width of a pill, from the code and confirmed by the runs:

| Pill | Cells |
|---|---|
| Folder pill | 6 + name |
| Repo pill | 10 + repo name + branch (6 + one name when the other is absent) |
| Model pill | 6 + model name; + 4 + effort level; + 8 for `fast` |
| Context pill, `zones` | 21 + value (`286k/1M` is 7, `  9k/200k` is 9): 28 to 30 |
| Context pill, `split` | 52 |
| Context pill, no window size | 30 |
| Usage pill | 23 with no reset time; 29 to 34 with a reset time of 2 to 7 characters; 1 more at `100%` |
| Usage pill for a spend limit with amounts | 43 for `$370/$1000` and `20d 0h` |
| Credits pill, word form | 13 |
| Credits pill, bar form | 33 (`$37/$250`), 47 with `total $213`, 59 with `total $213` and `auto $50`, 64 with amounts of 4 digits |
| Credits pill, no bar | 43 (`credits $37`, `total $213`, `auto $50`) |

The three content sets. Each amount is made up.

| Set | Left group | Right group |
|---|---|---|
| Short | folder `api`; repo `api` on `main`; model `Haiku 5.5` | context `9k/200k`; `5h` 4%, 45m; `7d` 9%, 2d 3h; credits, word form |
| Typical | folder `brain`; repo `brain` on `feat/statusline-mod`; model `Fable 5.2`, effort `high` | context `286k/1M`; `5h` 42%, 2h 30m; `7d` 63%, 3d 4h; credits `$37/$100`, `total $213`, `auto $50` |
| Long | folder `customer-onboarding-service-v2-migration` (40 characters); repo `customer-onboarding-service` on a branch of 61 characters; model `Fable 5.2`, effort `xhigh`, `fast` | context `912k/1M`; `5h` 100%, 4h 59m; `7d` 100%, 6d 23h; credits `$1234/$2000`, `total $3766`, `auto $100` |

| Cells | Short | Typical | Long |
|---|---|---|---|
| Folder pill | 9 | 11 | 46 |
| Repo pill | 17 | 34 | 98 |
| Model pill | 15 | 23 | 32 |
| **Left group** | **45** | **72** | **180** |
| Context pill | 30 | 28 | 28 |
| Usage pill `5h` | 30 | 33 | 34 |
| Usage pill `7d` | 32 | 32 | 34 |
| Credits pill | 13 | 59 | 64 |
| **Right group** | **111** | **158** | **166** |
| Both groups with the gap of 2 | 158 | 232 | 348 |

The right group changes its width with time: a reset time goes from `2h 30m` to `59m`, for example. So each threshold of the right group moves by up to 5 cells for each usage pill.

### Part 3: the layout at each width

The thresholds, with no vim mode text and no pull request number:

| | Short | Typical | Long |
|---|---|---|---|
| One row from width | 162 | 236 | 352 |
| The right group fits its row from width | 115 | 162 | 170 |
| The left group fits its row from width | 49 | 76 | 184 |
| Below this width a row is wider than the usable width | 115 | 162 | 184 |

The rule behind the numbers: one row from left + right + 6. A group fits its row from its cells + 4.

What the script printed at each width. "Over" is the cells of a row past the usable width; Claude Code cuts them.

| Width | Short | Typical | Long |
|---|---|---|---|
| 200 | one row, 2 rows printed, fits | two rows, 4 rows printed, fits | two rows, 4 rows printed, fits |
| 160 | two rows, fits | two rows; right group over by 2 | two rows; left over by 24, right over by 10 |
| 140 | two rows, fits | right over by 22 | left over by 44, right over by 30 |
| 120 | two rows, fits | right over by 42 | left over by 64, right over by 50 |
| 100 | right over by 15 | right over by 62 | left over by 84, right over by 70 |
| 80 | right over by 35 | right over by 82 | left over by 104, right over by 90 |
| 60 | right over by 55 | left over by 16, right over by 102 | left over by 124, right over by 110 |
| 40 | left over by 9, right over by 75 | left over by 36, right over by 122 | left over by 144, right over by 130 |

Only the short set at width 200 is in the one-row layout. In each other cell the script printed the two-row layout, which is 4 rows. In the one-row layout the pill row is exactly the usable width (196 cells at width 200).

The vim mode text and the pull request number, typical set:

- Two rows: the vim mode text shows from width 95, the pull request number also from width 103. Alone, the pull request number shows from width 88.
- One row: none of the two shows from width 236 to 252. The vim mode text shows from 253, the two from 261. So they disappear for 17 columns when the layout changes to one row.
- The mod drops the two (DEC-127), so these numbers describe only the script.

What Claude Code does with the script's rows today, in fullscreen rendering, seen in a test session:

- It draws each row after an indent of 2 cells, and it cuts a row that is wider than the usable width. The row then ends with `…` at the usable width. At width 160 the right group lost its last 3 cells and got the `…`.
- At width 60 and 40 the two pill rows were cut in this way. No row wrapped.

### Part 4: what the `StatusLine` site does with the mod's tree

What the site gives:

| Value | Content | Observed |
|---|---|---|
| `e.props.columns` | The usable width. | 246 at width 250, 196 at 200, 156 at 160, 76 at 80, 36 at 40. It has no minimum of 20. |
| `e.viewport.columns`, `e.viewport.rows` | The terminal size. | 200 and 50, for example. |
| `e.props.maxRows` | The rows that Claude Code permits for the answer. | See part 5. |

What the site did with each kind of tree, at width 200 and height 50 (`columns` 196, `maxRows` 5):

| Tree | Result on the screen |
|---|---|
| A column of 7 rows | Rows 1 to 5 show. Rows 6 and 7 are cut. No mark shows the cut. |
| A changed `text` of 7 lines | Lines 1 to 5 show. A line of 257 cells is cut at 196 cells with `…`. |
| One `Text` of 250 cells, default `wrap` | It wraps into 2 rows. A `Text` of 1,200 cells wraps into 7 rows, and 5 show. |
| One `Text` of 250 cells, `wrap: 'truncate-end'` | One row of 196 cells that ends with `…`. |
| A row of `Box` children that do not shrink (`flexShrink: 0`), wider than `columns` | One row. The cells past the 196 columns are cut. No mark shows the cut. |

A `Box` of `width: '100%'` and `justifyContent: 'space-between'` with the two groups, typical set (72 and 158 cells):

| Props | Result when the two groups do not fit |
|---|---|
| No other prop | Each pill shrinks in proportion and its text wraps. The pills break over 2 rows at width 200, 3 rows at 120 and 5 rows at 80. The two groups touch with no gap. |
| `flexShrink: 0` on the pills and the groups | One row. The left group is whole. The right group starts directly after it with no gap, and the row's edge cuts it. From width 234 down the gap is 0. |
| The same, and `flexWrap: 'wrap'` with `columnGap: 2` on the outer `Box` | One row from width 236. Below it the right group moves to a second row. Each row starts at the left. This is the row split of the script, at the same width. A group that is wider than `columns` is cut at the row's edge with no mark. |
| The same, and `flexWrap: 'wrap'` on each group | Whole pills move to new rows. Width 161 and 120: 3 rows. Width 80: 4 rows. Width 60: 6 rows are necessary, 5 show, and the credits pill is lost. Width 40: 7 rows are necessary, and two pills are lost. |
| `wrap: 'truncate-end'` on each `Text`, no `flexShrink` | One row at each width. Each pill shrinks in proportion and ends with `…`. Each test pill loses its closing bracket, which stands for the round right end. The groups touch. |
| `overflow: 'hidden'` on the outer `Box` or on the groups | No difference on the screen from the row without it. |

Shrink of chosen pills, long set (left group 180 cells) at width 160:

- A pill with `flexShrink: 1` and `wrap: 'truncate-end'` on its `Text`, beside pills with `flexShrink: 0`: only this pill shrinks. The repo pill went from 98 to 74 cells and ended with `…`. The row fit exactly.
- `wrap: 'truncate-middle'` cut the middle: the pill kept 37 cells at its start and 36 at its end, with `…` between.
- A pill made of three parts (left end, body, right end) kept its right end. Only the body was cut.
- Two pills that can shrink share the cut in proportion.
- `minWidth` holds: at width 80 the pill stayed at 30 cells and the row was cut at the edge. With no `minWidth` the pill shrank to 0 cells, and its two gaps stayed.
- With `flexWrap: 'wrap'` on the group, the wrap wins: the pill does not shrink and the next pill moves to a new row.
- One pill that is wider than `columns` wraps its own text over two rows, also with `flexShrink: 0`.

`Box` has `flexWrap`, `flexShrink`, `flexGrow`, `minWidth`, `width`, `gap`, `columnGap`, `rowGap`, `overflow` and `overflowX`. It has no `maxWidth` and no `flexBasis`. `Text` has `wrap` with eight values and `maxLines`.

The `SessionMode` labels (`focus`, `memory paused`) and the statusline:

- With no statusline row, the labels are at the right end of the hint line.
- With a tree, the labels are at the right end of the first row of the tree, when that row leaves room for them and one space. A tree row of 174 cells left room for a label of 21 cells in 196 columns. A row of 175 cells did not.
- When the first row leaves no room, the labels move to a row of their own under the hint line. A `Box` of `width: '100%'` always takes the full row, so its labels always move there. That costs one more row on the screen. It does not change `maxRows`.
- The script's text behaves the same today. Its one-row layout is padded to the full width, so the labels move under the hint line. In its two-row layout the labels are at the right end of the left group's row.
- The labels list was empty in each session before the test added two labels.

### Part 5: rows against `maxRows` at each terminal height

`maxRows`, measured at each height from 44 to 5:

| Terminal height | `maxRows` with no `statusLine` command | `maxRows` with a `statusLine` command |
|---|---|---|
| 24 and more | 5 | 5 |
| 22 to 23 | 4 | 4 |
| 20 to 21 | 3 | 3 |
| 18 to 19 | 2 | 2 |
| 16 to 17 | 1 | 1 |
| 15 and less | 0 | 1 |

At height 45 the value was 5 at each width from 40 to 250. At width 100 it was the same as at width 200. A draft of four lines in the prompt box did not change it. The numbers fit `min(5, floor((height - 14) / 2))`; this formula is fitted, not documented.

Rows that each layout needs, and what showed:

| Layout | Rows | As a tree of the mod | As the script's text today |
|---|---|---|---|
| One row, no spacer row | 1 | Whole from height 16 with no command. Whole from height 10 with a command. | Not tested. |
| One row and a spacer row | 2 | Whole from height 18. | Whole at each height from 12. At 12 and 13 the hint line is off the screen. At 10 and 11 only the pill row shows. |
| Two rows, no spacer row | 2 | Whole from height 18. | Not tested. |
| Two rows and two spacer rows | 4 | Whole from height 22. At 20 and 21 the last spacer row is cut. At 18 and 19 the left group and one spacer row show, and the right group is lost. At 16 and 17 only the left group shows. | Whole at each height from 16. At 16 and 17 the hint line is off the screen. At 14 and 15 the last spacer row is lost. At 12 and 13 the right group is lost. At 10 and 11 only the left group shows. |

- Claude Code does not cut the script's text at `maxRows`. The text keeps its rows and pushes the hint line off the screen. The hint line holds the permission mode.
- Claude Code cuts a tree at `maxRows`, from the bottom. The hint line stays on the screen down to height 12 at least.
- With no `statusLine` command, a tree gets no row at a height of 15 and less. With a command it keeps one row. At a height of 9 and less no statusline row is on the screen in either case.

### Part 6: contrary evidence and what stays unknown

Contrary to the brief or to an older record:

- The brief says `maxRows` is 1 at 12 rows. That holds only with a `statusLine` command (RES-272 had the command `cat`). With no command, which is the design of DEC-123, `maxRows` is 0 at 15 rows and less.
- The type file says of the viewport: "a change of height alone re-draws nothing". The hook of the site did run again when a new height changed `maxRows`.
- The type file says: "What the footer draws at its right moves under a wide answer". On the screen the labels moved under the hint line, not directly under the tree.
- The head comment of the script says it writes "one row, or two". With the spacer rows it writes 2 rows or 4 rows.
- The minimum of 20 for the usable width has no effect on the layout: the smallest left group (a folder pill and a model pill) is wider than 20 cells.

UNVERIFIED:

- The classic renderer. Each session used fullscreen rendering, which Peter uses. The docs say that notifications share the statusline row outside fullscreen rendering.
- The site while a model turn runs, with a task list, a notice or a dialog. The type file says: "In fullscreen it is cut lower while a task list or a notice needs the rows". No session ran a turn.
- How Ghostty paints the rows. The terminal was an emulator (`@xterm/headless`). It counts each special character of the script as one cell.
- A pill of the real shape (round ends, colored fill, dividers) inside a wrapping row. The test pills were plain letters between brackets, as one `Text` or as three parts.
- `columns` with a pane beside the transcript, and with a `padding` in the `statusLine` setting.
- Tree heights 11 and 13 with a command, and each height with the script's text in the one-row layout below 8.
- The default values of `flexShrink` and `flexWrap`. The type file names none; the screen shows that a child shrinks and does not wrap by default.

### Part 7: the widths at each of Peter's steps

Peter's rules for the mod, as the team lead gave them on 2026-12-01. One row is kept as long as possible, by three steps in this order. Each step applies to all pills with a bar at one time.

1. Step 1: each pill with a bar hides the value after its bar (`12%`, `460k/1M`, `$30/$100`).
2. Step 2: in the credits pill, the part `total $40` shows only the amount (`$40`), and the auto reload part shows only a word. The word is `auto-reload` or `reloads`; it is not chosen yet.
3. Step 3: each pill with a bar hides the bar too, and shows only its ring and its label. Variant 3a: the other parts stay (the reset time of a usage pill, the parts of the credits pill). Variant 3b: they go too.
4. After step 3 the right group moves to a second row, and the steps start again for each row alone.

Measured and computed:

- Measured, from runs of the script: each left group, and each number of step 0. Step 0 is the statusline of today.
- Computed, from the parts of each pill as the script builds them: each number of step 1, 2, 3a and 3b. No run and no test session drew these forms. The same computation gives the measured width at step 0 for each set.
- A terminal width is the cells plus 4.

How this record reads the rules. Each point is my reading, not Peter's word:

- Step 1 takes away the value and the one space before it.
- The steps add up. Step 2 keeps step 1. The parts that stay in step 3a have their form of step 2.
- A pill with a bar is the context pill, a usage pill, and the credits pill in its bar form. The credits pill of the short set has the word form (13 cells), so no step changes it.
- The model pill has a ring and no bar, so no step changes it. The left group has no pill with a bar: its width is the same at each step.
- At step 3 the context pill is a ring and `ctx`.

Width of each pill at each step, in cells (short / typical / long):

| Step | Context pill | Usage pill `5h` | Usage pill `7d` | Credits pill |
|---|---|---|---|---|
| 0 (measured) | 30 / 28 / 28 | 30 / 33 / 34 | 32 / 32 / 34 | 13 / 59 / 64 |
| 1 | 20 / 20 / 20 | 26 / 29 / 29 | 28 / 28 / 29 | 13 / 50 / 52 |
| 2, `auto-reload` | 20 / 20 / 20 | 26 / 29 / 29 | 28 / 28 / 29 | 13 / 47 / 48 |
| 2, `reloads` | 20 / 20 / 20 | 26 / 29 / 29 | 28 / 28 / 29 | 13 / 43 / 44 |
| 3a, `auto-reload` | 9 / 9 / 9 | 15 / 18 / 18 | 17 / 17 / 18 | 13 / 36 / 37 |
| 3a, `reloads` | 9 / 9 / 9 | 15 / 18 / 18 | 17 / 17 / 18 | 13 / 32 / 33 |
| 3b | 9 / 9 / 9 | 8 / 8 / 8 | 8 / 8 / 8 | 13 / 13 / 13 |

Width of the right group, and of the one-row layout (left group + 2 + right group), in cells:

| Step | Right group: short | typical | long | One-row layout: short | typical | long |
|---|---|---|---|---|---|---|
| 0 (measured) | 111 | 158 | 166 | 158 | 232 | 348 |
| 1 | 93 | 133 | 136 | 140 | 207 | 318 |
| 2, `auto-reload` | 93 | 130 | 132 | 140 | 204 | 314 |
| 2, `reloads` | 93 | 126 | 128 | 140 | 200 | 310 |
| 3a, `auto-reload` | 60 | 86 | 88 | 107 | 160 | 270 |
| 3a, `reloads` | 60 | 82 | 84 | 107 | 156 | 266 |
| 3b | 44 | 44 | 44 | 91 | 118 | 226 |

The terminal widths at which each step is in use, in the one-row layout. A step starts at the higher number of its range, when the terminal gets narrower.

| | Short | Typical | Long |
|---|---|---|---|
| Step 0 | 162 and more | 236 and more | 352 and more |
| Step 1 | 144 to 161 | 211 to 235 | 322 to 351 |
| Step 2, `auto-reload` | no change | 208 to 210 | 318 to 321 |
| Step 2, `reloads` | no change | 204 to 210 | 314 to 321 |
| Step 3a after `auto-reload` | 111 to 143 | 164 to 207 | 274 to 317 |
| Step 3a after `reloads` | 111 to 143 | 160 to 203 | 270 to 313 |
| Step 3b after `auto-reload` | 95 to 143 | 122 to 207 | 230 to 317 |
| Step 3b after `reloads` | 95 to 143 | 122 to 203 | 230 to 313 |

The terminal width at which the two-row layout starts. It is in use from this width down.

| Rule | Short | Typical | Long |
|---|---|---|---|
| Today (step 0 only, measured) | 161 | 235 | 351 |
| Peter's rules with step 3a, `auto-reload` | 110 | 163 | 273 |
| Peter's rules with step 3a, `reloads` | 110 | 159 | 269 |
| Peter's rules with step 3b | 94 | 121 | 229 |

The two-row layout: the smallest terminal width at which a row fits whole.

| Row | Short | Typical | Long |
|---|---|---|---|
| Left row (no step changes it) | 49 | 76 | 184 |
| Right row at step 0 (today) | 115 | 162 | 170 |
| Right row at step 1 | 97 | 137 | 140 |
| Right row at step 2, `auto-reload` | 97 | 134 | 136 |
| Right row at step 2, `reloads` | 97 | 130 | 132 |
| Right row at step 3a, `auto-reload` | 64 | 90 | 92 |
| Right row at step 3a, `reloads` | 64 | 86 | 88 |
| Right row at step 3b | 48 | 48 | 48 |
| The two rows fit, step 3a, `auto-reload` | 64 | 90 | 184 |
| The two rows fit, step 3a, `reloads` | 64 | 86 | 184 |
| The two rows fit, step 3b | 49 | 76 | 184 |
| The two rows fit, today | 115 | 162 | 184 |

What the numbers show:

- Step 1 saves 18 cells in the short set, 25 in the typical set and 30 in the long set.
- Step 2 saves 3 or 4 cells with `auto-reload` and 7 or 8 cells with `reloads`. The saving comes from the `total` part (6 cells). `auto-reload` is 11 cells, and it takes the place of `auto $50` (8 cells) or `auto $100` (9 cells), so that part gets wider. `reloads` is 7 cells.
- Step 2 changes nothing when the credits pill has no `total` part and no auto reload part, as in the short set.
- Step 3a saves 33 to 44 cells more. Step 3b brings the right group to 44 cells in each set.
- When the layout changes to two rows, the right row is alone and wide again. In the typical set with step 3a and `auto-reload`, the two rows start at width 163, and the right row has step 0 there (it fits from 162).
- The left group sets the lower limit, because no step changes it. In the long set no row layout fits below width 184, with each variant.
- The right group changes its width with time (part 2), so each number of the right group can move by a few cells.

## Findings

Capability check:

- The Skill tool loaded `brain:source-driven-development`. Its source hierarchy, retrieval safety and citation rules are applied. Source: /Users/peterkloss/.claude/plugins/cache/acmelabs/brain/0.13.0/skills/source-driven-development/SKILL.md:1, checked 2026-12-01.
- The file read tool answered: the type file names its writer in line 1, "Written by Claude Code 2.1.334". Source: /Users/peterkloss/Dev/ACMElabs/brain-statusline-scratch/res-inputs/mod/.claude-plugin/types/claude-code/index.d.ts:1, checked 2026-12-01.
- `curl` fetched the docs pages with HTTP 200. The Brain CLI 0.13.0 has no `sdd-cache` command ("unknown command: sdd-cache"), so no cache validator is recorded. Each page gave a `last-modified` header of the fetch day (Tue, 01 Dec 2026). Source: https://code.claude.com/docs/en/statusline.md, checked 2026-12-01.
- The installed versions are Bun 1.4.4 and Claude Code 2.1.334. Source: local run of `bun --version` and `claude --version`, checked 2026-12-01.

The lines below use three short names for paths.

`SL` is the script: `/Users/peterkloss/.claude/statusline.ts`

`T` is the type file of Claude Code 2.1.334: `/Users/peterkloss/Dev/ACMElabs/brain-statusline-scratch/res-inputs/mod/.claude-plugin/types/claude-code/index.d.ts`

`P` is the test folder in the session scratchpad, a temporary folder: `/private/tmp/claude-501/-Users-peterkloss-Dev-ACMElabs-brain/2ac43589-2754-425f-b09a-0e90d79651bd/scratchpad/row26`

What the script says:

- The width is the first match of `STATUSLINE_COLUMNS`, `COLUMNS`, a terminal probe and 120. Then the script takes 4 off and sets 20 as the minimum. Source: SL:476-491, checked 2026-12-01.
- `visibleWidth` removes the color codes and counts one cell for each code point. Source: SL:385-388, checked 2026-12-01.
- The ring is two glyphs in two cells: the filled part, then the track. Source: SL:493-519, checked 2026-12-01.
- A pill is a left end, a space, the body, a space and a right end: the body plus 4 cells. Source: SL:361-365 and SL:390-393, checked 2026-12-01.
- A divider between two parts of a pill is a space, two glyphs and a space: 4 cells. Source: SL:367-383, checked 2026-12-01.
- `addPill` puts two spaces between the pills of the left group. Source: SL:524-530 and SL:562, checked 2026-12-01.
- The folder pill shows the last part of the path. The script has no length limit for it. Source: SL:266 and SL:531, checked 2026-12-01.
- The repo name comes from the input, or from the URL of `origin`, or from the folder of the main working tree. The script never shows the owner. Source: SL:242-260 and SL:537-545, checked 2026-12-01.
- The branch name is shown in full. With no branch, the script shows the short commit id; for a bisect from a detached HEAD it cuts the saved id to 7 characters. Source: SL:199-217, checked 2026-12-01.
- The model pill holds the display name, then the effort level when the input has one, then `fast` in fast mode. Its lead is a ring when a weekly limit is known, else the robot icon and a space. Source: SL:554-561, checked 2026-12-01.
- Each bar is 10 cells (`BAR_WIDTH = 10`). Source: SL:568, checked 2026-12-01.
- A percentage is padded to 3 characters "so a pill keeps its width". Source: SL:573, checked 2026-12-01.
- A usage pill is made for each of `five_hour`, `seven_day` and `spend_limit` that has a percentage. Its second part is the time until the reset, and the part is absent when the time is not in the future. Source: SL:634-678, checked 2026-12-01.
- The reset time has three formats: days and hours, hours and minutes, or minutes. Source: SL:638-643, checked 2026-12-01.
- The credits pill is absent when `~/.claude.json` holds a reason that extra usage is off, and on each failure to read that file. Source: SL:698-702 and SL:742-744, checked 2026-12-01.
- The credits pill has the bar form when amounts are known and something limits the spending. Else it is an icon, the word `credits` and, with amounts, the used amount. The parts `total` and `auto` follow when they apply. Source: SL:712-740, checked 2026-12-01.
- The context pill has the layout `zones` unless `STATUSLINE_CTX_STYLE` is `split`. With no window size in the input it shows the tokens against 400k. Source: SL:762 and SL:777-802, checked 2026-12-01.
- The context tokens are padded to 4 characters in the `zones` layout. Source: SL:795, checked 2026-12-01.
- The level of a pill picks one of three looks. A look holds colors only. Source: SL:343-351, checked 2026-12-01.
- The right group is the context pill, the usage pills and the credits pill, joined by two spaces. Source: SL:807-809, checked 2026-12-01.
- The row split is `pillsWidth + MIN_GAP + rightWidth > cols`, with `MIN_GAP = 2`. The vim mode text and the pull request number are not in this sum. Source: SL:864-869, checked 2026-12-01.
- The room for the vim mode text and the pull request number is `cols - pillsWidth - 4`, less the right group in the one-row layout. A text costs its width plus 3. The first text that does not fit ends the fold. Source: SL:873-882, checked 2026-12-01.
- The vim mode text has priority 1 and a width of the mode name plus 6. The pull request number has priority 2. Source: SL:818-822 and SL:852-855, checked 2026-12-01.
- The pull request number shows only when the cache file `gh-pr-status-cache.json` has an open entry for the repo of the input. Source: SL:828-858, checked 2026-12-01.
- The output is `left`, spacer, `right`, spacer in the two-row layout. In the one-row layout it is `left`, spaces, `right` and one spacer; the spaces are `cols - leftWidth - rightWidth`, and 1 at least. Source: SL:890-901, checked 2026-12-01.
- The spacer is U+2800, "so Claude Code cannot trim it". Source: SL:891-895, checked 2026-12-01.
- No line of the script cuts or shortens a pill, and no line tests one group against the width. A search of the file for `slice`, `truncate`, `…` and `substring` finds only the cut of a commit id. Source: SL:209-216, checked 2026-12-01.

What the runs of the script showed:

- Method: a Bun tool ran `bun ~/.claude/statusline.ts` with a sample JSON on stdin, `STATUSLINE_COLUMNS`, `STATUSLINE_CREDITS` and a throwaway `HOME`. The throwaway `HOME` held an empty `.claude.json`, so the credits pill was on, and no file under `~/.claude` could be written. The folder of each input was a throwaway git repo with a made-up `origin`. The tool removed the color codes and counted the code points of each row. It ran each of the three sets at each width from 12 to 380, in four variants (plain, vim mode text, pull request number, the two): about 4,400 runs. Source: P/measure.ts, checked 2026-12-01.
- The pill widths of the short set were 9, 17, 15 and 30, 30, 32, 13. The left group was 45 cells and the right group 111 cells. Source: P/out/sweep.txt:5-11, checked 2026-12-01.
- The pill widths of the typical set were 11, 34, 23 and 28, 33, 32, 59. The left group was 72 cells and the right group 158 cells. Source: P/out/sweep.txt:78-84, checked 2026-12-01.
- The pill widths of the long set were 46, 98, 32 and 28, 34, 34, 64. The left group was 180 cells and the right group 166 cells. Source: P/out/sweep.txt:153-159, checked 2026-12-01.
- Short set, plain: 4 rows up to width 161 and 2 rows from width 162. The widest row was past the usable width up to width 114. Source: P/out/sweep.txt:12-15, checked 2026-12-01.
- Typical set, plain: 4 rows up to width 235 and 2 rows from width 236. The widest row was past the usable width up to width 161. Source: P/out/sweep.txt:85-88, checked 2026-12-01.
- Long set, plain: 4 rows up to width 351 and 2 rows from width 352. The widest row was past the usable width up to width 183. Source: P/out/sweep.txt:160-163, checked 2026-12-01.
- At each of the widths 200, 160, 140, 120, 100, 80, 60 and 40, the rows had the widths that part 3 gives. In the two-row layout the rows were always the left group, 1, the right group, 1. Source: P/out/sweep.txt:36-69, 109-144 and 184-219, checked 2026-12-01.
- Typical set with the vim mode text and the pull request number: the vim mode text showed from width 95 and the two from width 103 in the two-row layout. In the one-row layout none showed from 236, the vim mode text from 253 and the two from 261. Source: P/out/sweep.txt:101-108, checked 2026-12-01.
- Typical set with the pull request number alone: it showed from width 88 in the two-row layout and from width 246 in the one-row layout. Source: P/out/sweep.txt:95-100, checked 2026-12-01.
- At `100%` a usage pill was one cell wider (34 with a reset time of 6 characters), and its ring was a filled glyph and a space. Source: P/out/forms.txt, case "usage: 100% and long reset", checked 2026-12-01.
- The forms of a pill had these widths: model pill 15, 23 with `high`, 30 with `max` and `fast`; context pill 28 (`286k/1M`), 30 (`  9k/200k`), 28 (`1.2M/1M`), 52 (`split`), 30 (no window size); usage pill 23 with no reset time, 29 with `7m`; spend pill 43; credits pill 13, 33, 47, 43 and 59. Source: P/out/forms.txt, checked 2026-12-01.
- One run with the real home folder (read only, with `STATUSLINE_COLUMNS` and `STATUSLINE_CREDITS` set) showed a credits pill and no pull request number for the repo `acmelabs-15/brain`. So the credits pill is on in Peter's setup today. Source: P/realhome.ts, checked 2026-12-01.

What the type file says:

- The `StatusLine` site: "`next(e)` draws `text` as the engine does, dim, a row a line, inside the setting's padding. A hook rewrites `text` alone, answers an empty Box to hide it, or draws its own Box, Text and Link". Source: T:15366-15382, checked 2026-12-01.
- "In fullscreen a command keeps one row, blank where nothing is drawn". Source: T:15374-15375, checked 2026-12-01.
- `text`: "It alone may hold escape sequences: SGR styles and OSC 8 links are drawn, any other is dropped. Each line is cut at the row's edge". Source: T:15385-15391, checked 2026-12-01.
- `maxRows`: "The rows an answer is cut at: five at most, fewer where more would push the hint line off the screen, none where no row is to spare. Read-only. In fullscreen it is cut lower while a task list or a notice needs the rows. The command's output passed on unchanged is not cut". Source: T:15401-15408, checked 2026-12-01.
- `columns`: "The columns of the footer's row, the setting's padding among them. What the footer draws at its right moves under a wide answer. Read-only". Source: T:15409-15413, checked 2026-12-01.
- `e.viewport.columns`: "Cells across. A tree wider than this wraps or truncates, as its Text props say". Source: T:16115-16119, checked 2026-12-01.
- `e.viewport.rows`: "a change of height alone re-draws nothing and keys no new evaluation". Source: T:16120-16125, checked 2026-12-01.
- `BoxProps` has `flexDirection`, `flexGrow`, `flexShrink`, `flexWrap` (`nowrap`, `wrap`, `wrap-reverse`), `alignItems`, `alignSelf`, `justifyContent` (six values, among them `space-between`), `gap`, `columnGap`, `rowGap`, `width`, `height`, `minWidth`, `minHeight`, margin and padding props, `overflow` (`visible`, `hidden`), `overflowX` (`visible`, `scroll`) and `display`. It has no `maxWidth` and no `flexBasis`. Source: T:1318-1445, checked 2026-12-01.
- `overflowX: "scroll"`: "The terminal and VS Code can't scroll sideways, so they cut each Text at the Box's edge, as `truncate-end` unless its `wrap` already cuts". Source: T:1437-1444, checked 2026-12-01.
- `Text` has `wrap`: "What a line too wide for its Box does. `wrap`, the default, breaks it into rows. The others keep it on one row with an ellipsis". The values are `wrap`, `end`, `middle`, `truncate`, `truncate-start`, `truncate-middle`, `truncate-end` and `clip`; "`clip` leaves no ellipsis, though the terminal draws one". Source: T:19413-19421, checked 2026-12-01.
- `Text` has `maxLines`: "The most rows the Text draws, a whole number from 1: past them, its last row ends in an ellipsis". Source: T:19422-19428, checked 2026-12-01.
- The type file gives no default for `flexShrink` or `flexWrap`, and no comment on `overflow`. Source: T:1398-1436, checked 2026-12-01.
- The `SessionMode` site: "The dim mode labels at the right of the prompt footer (`focus`, `memory paused`), joined by ` & `. One instance". Source: T:15309-15323, checked 2026-12-01.

What the docs say:

- Claude Code gives a `statusLine` command the width in `COLUMNS` and the height in `LINES`. "To keep a line from being cut off with `…`, make it at least four columns narrower than the terminal. Those four columns leave room for the spacing Claude Code adds on each side". Source: https://code.claude.com/docs/en/statusline.md#size-output-to-the-terminal, checked 2026-12-01.
- A `padding` in the `statusLine` setting adds to that spacing: "also subtract twice its value". Peter's setting has no `padding`. Source: https://code.claude.com/docs/en/statusline.md#size-output-to-the-terminal and /Users/peterkloss/.claude/settings.json:120-124, checked 2026-12-01.
- Each line that the command prints is a row. The page names no maximum of rows for a command. Source: https://code.claude.com/docs/en/statusline.md#what-your-script-can-output, checked 2026-12-01.
- "Outside fullscreen rendering, Claude Code shows notifications on the same row as your status line. In fullscreen rendering, Claude Code gives notifications a row of their own". Source: https://code.claude.com/docs/en/statusline.md#notifications-share-the-status-line-row, checked 2026-12-01.
- The statusline "temporarily hides during certain UI interactions, including the help menu and permission prompts". Source: https://code.claude.com/docs/en/statusline.md#how-status-lines-work, checked 2026-12-01.
- The mods docs do not describe the `StatusLine` site: the table of render sites has no row for it, and no page names `maxRows` for it. The table has `SessionMode` for the terminal and Desktop. Source: https://code.claude.com/docs/en/plugins/mods/reference.md#render-sites, checked 2026-12-01.
- The docs name the layout props of `Box` only by example: "layout props such as `flexDirection`, `borderStyle`, `width`, and `overflowX`". They name the `wrap` values of `Text` and `maxLines`. They say nothing about `flexWrap`, `flexShrink` or `overflow`. Source: https://code.claude.com/docs/en/plugins/mods/interface.md (the element table), checked 2026-12-01.

What the test sessions showed:

- Method: the pseudo-terminal method of RES-270. A Bun tool started `claude --model haiku` in a pseudo-terminal and read the screen with `@xterm/headless` 5.5.0. Each session had a throwaway `CLAUDE_CONFIG_DIR`, a dummy `ANTHROPIC_API_KEY`, `"tui": "fullscreen"` with `CLAUDE_CODE_NO_FLICKER=1`, and no `!` command. No session sent a prompt, and no transcript holds a model answer. 10 sessions ran on Claude Code 2.1.334; three more starts ended at a setup dialog. Source: P/harness/lib.ts, checked 2026-12-01.
- The probe mod (`rlprobe`) passed `claude plugin validate` before each session ("Validation passed with warnings"). A command `/rl` picked the tree that its `StatusLine` hook draws, and the hook logged the props and the viewport. A test pill was a `Box` with one `Text`: a bracket, one letter repeated, a bracket. The pills had the cell widths of part 2. Source: P/probe/mod/hooks/mod.tsx, checked 2026-12-01.
- A new config folder shows three setup screens: the theme, a question about the API key of the environment (default "No"), and the login method. With `hasCompletedOnboarding` and an approved key in its `.claude.json` it shows only the trust dialog, which has "No, exit" as its default: the tool pressed the down arrow and Enter. Source: P/harness/f.ts and P/harness/lib.ts, checked 2026-12-01.
- `e.props.columns` was the width less 4 at each tested width: 246, 236, 235, 196, 160, 159, 156, 136, 116, 96, 76, 56 and 36. `maxRows` was 5 at each of these widths at height 45. Source: P/probe/log/events-a2.json, checked 2026-12-01.
- A column of 7 rows showed rows 1 to 5, directly under the prompt box and above the hint line. No mark showed the cut. Source: P/probe/out/b2w-console.txt, step 02, checked 2026-12-01.
- A changed `text` of 7 lines showed lines 1 to 5. Its second line of 257 cells showed 195 cells and `…`. Source: P/probe/out/b2w-console.txt, step 03, checked 2026-12-01.
- One `Text` of 250 cells wrapped into rows of 196 and 54 cells. With `wrap: 'truncate-end'` it was one row of 195 cells and `…`. One `Text` of 1,200 cells showed 5 rows of 196 cells. Source: P/probe/out/b2w-console.txt, steps 04 to 06, checked 2026-12-01.
- The short set in a `Box` of `width: '100%'` and `justifyContent: 'space-between'` drew the left group after an indent of 2 cells and the right group to the end of the 196 columns, with 40 spaces between. Source: P/probe/out/b2w-console.txt, step 07, checked 2026-12-01.
- The typical set in the same `Box` with no other prop at width 200: each pill was narrower than its text and the text broke over two rows; the two groups had no gap. Source: P/probe/out/b2w-console.txt, step 08, checked 2026-12-01.
- With `flexShrink: 0` on the pills and on the groups, the row was the left group, then the right group with no gap, cut after 196 cells. `overflow: 'hidden'` on the outer `Box` or on the groups gave the same screen. Source: P/probe/out/b2w-console.txt, steps 10, 14 and 15, checked 2026-12-01.
- With `flexShrink: 0` on the pills only, the groups shrank and the right group was painted over the end of the left group. Source: P/probe/out/b2w-console.txt, step 09, checked 2026-12-01.
- With `flexWrap: 'wrap'` and `columnGap: 2` on the outer `Box`, the right group moved to a second row, and each row started at the left. The result was the same with and without `flexShrink: 0`. Source: P/probe/out/b2w-console.txt, steps 11 and 12, checked 2026-12-01.
- The wrap changed at the script's width: one row at width 236 and two rows at width 235. With `flexWrap: 'wrap'` on the groups too, the right group was one row at width 162 and two rows at width 161. Source: P/probe/out/d1-console.txt, checked 2026-12-01.
- With no wrap and `flexShrink: 0`, the gap between the groups was 2 at width 236, 1 at 235 and 0 at 234; at 233 the last cell was cut. Source: P/probe/out/d1-console.txt, checked 2026-12-01.
- With `wrap: 'truncate-end'` on each `Text` and no `flexShrink`, the row was one row at each width from 200 to 40. Each pill ended with `…`, with no closing bracket, and the groups touched. Source: P/probe/out/b2w-console.txt, step 13, and P/probe/out/b2x-console.txt, steps 08, 16, 24, 32 and 40, checked 2026-12-01.
- Typical set with `flexWrap: 'wrap'` on the outer `Box` only: the second row was cut at the edge with no mark at width 160 (2 cells), 120, 80, 60 and 40. Source: P/probe/out/b2x-console.txt, steps 05, 13, 21, 29 and 37, checked 2026-12-01.
- Typical set with `flexWrap: 'wrap'` on the outer `Box` and on the groups: 3 rows at width 160 and 120, 4 rows at width 80, 5 rows at width 60 (the seventh pill did not show) and 5 rows at width 40 (the sixth and seventh pill did not show). Source: P/probe/out/b2x-console.txt, steps 06, 14, 22, 30 and 38, checked 2026-12-01.
- Long set with the same props: 2 rows at width 200, 4 rows at 160, 5 rows at 120. At width 80 the repo pill of 98 cells broke over two rows and two pills did not show. At width 40 only the first two pills showed, broken over 5 rows. Source: P/probe/out/b2w-console.txt, step 18, and P/probe/out/b2x-console.txt, steps 09, 17, 25, 33 and 41, checked 2026-12-01.
- A pill with `flexShrink: 1` and `wrap: 'truncate-end'` beside pills with `flexShrink: 0`, long set at width 160: the repo pill was 74 cells with `…` at its end, and the row was 156 cells. With `truncate-middle` it was 36 cells, `…` and 35 cells. Source: P/probe/out/c1-console.txt, steps 07 and 08, checked 2026-12-01.
- A pill of three parts (a `Box` with `flexShrink: 0` for each bracket, a `Text` with `truncate-end` between them) kept its closing bracket: 71 letters, `…`, bracket. Source: P/probe/out/c1-console.txt, step 11, checked 2026-12-01.
- Two pills that can shrink went from 46 to 38 cells and from 98 to 82 cells. Source: P/probe/out/c1-console.txt, step 09, checked 2026-12-01.
- At width 80 the one pill that can shrink had no cell left: the row showed the folder pill, four spaces and the model pill, cut at the edge. With `minWidth: 30` the pill kept 30 cells and the row was cut at the edge. Source: P/probe/out/c1-console.txt, steps 17 and 19, checked 2026-12-01.
- With `flexWrap: 'wrap'` on the group, the pill that can shrink kept its 98 cells and the next pill moved to a new row. Source: P/probe/out/c1-console.txt, step 13, checked 2026-12-01.
- With no `statusLine` command, `maxRows` was 5 at height 50 and 24, 4 at height 23, 3 at 21, 2 at 19, 1 at 17 and 0 at 15, in a sweep from 44 down to 5. The screen showed 5 rows of a tree of 7 rows from height 24, 4 at 23 and 22, 3 at 21 and 20, 2 at 19 and 18, 1 at 17 and 16, and none from 15 down. The hint line was on the screen down to height 10. Source: P/probe/log/events-b2h.json and P/probe/out/b2h-height-sweep.txt, checked 2026-12-01.
- With the script as the `statusLine` command, `maxRows` was 5 at height 30, 4 at 23, 3 at 21, 2 at 19 and 1 at 17, and it stayed 1 down to height 6. Source: P/probe/log/events-a2.json, checked 2026-12-01.
- A draft of four lines in the prompt box at height 24 did not change `maxRows`: the tree kept 5 rows, and the prompt box showed three lines and "↑ 1 more". Source: P/probe/out/c1-console.txt, step 23, and P/probe/log/events-c1.json, checked 2026-12-01.
- A tree with the script's shape (pill row, spacer row, pill row, spacer row), with a `statusLine` command: 4 rows at height 24 and 22; 3 rows at 20; 2 rows at 18; 1 row at 17, 16, 15, 14 and 12, each with the hint line; 1 row and no hint line at 10; no row at 9, 8 and 7. Source: P/probe/out/c2-console.txt, steps 02 to 14, checked 2026-12-01.
- The same tree with no `statusLine` command: 3 rows at height 20, and no row at 12 and 8. Source: P/probe/out/b2h-console.txt, steps 02, 06 and 10, checked 2026-12-01.
- The script as the `statusLine` command, with no mod, at height 45: one row at width 250, 240 and 239; two rows at width 200 and below. The session's content gave a left group of 74 cells and a right group of 158 cells. The script got the width from Claude Code: it wrote no width cache file in its throwaway `HOME`. Source: P/probe/out/a1-console.txt, steps 01 to 04, checked 2026-12-01.
- The script's row was not cut at width 164 and 163. At width 160 the right group's row was 155 cells and `…`. At width 60 and 40 each of the two pill rows ended with `…` at the usable width. Each row started after an indent of 2 cells. Source: P/probe/out/a1-console.txt, steps 05 to 13, checked 2026-12-01.
- The script's 4 rows at width 200: all 4 and the hint line from height 18; all 4 and no hint line at 17 and 16; 3 rows at 15 and 14; 2 rows at 13 and 12; 1 row at 11 and 10; none from 9 down. Source: P/probe/out/a1-console.txt, steps 14 to 33, checked 2026-12-01.
- The script's 2 rows (one-row layout) at width 250: the 2 rows and the hint line from height 14; the 2 rows and no hint line at 13 and 12; the pill row only at 11 and 10; none at 9 and 8. Source: P/probe/out/e1-summary.txt, checked 2026-12-01.
- Two labels at the `SessionMode` site, with no statusline row: `focus & memory paused` drew at the right end of the hint line. Source: P/probe/out/b2w-console.txt, steps 21 and 22, checked 2026-12-01.
- With a tree of two short rows, the labels drew at the right end of the first row of the tree. Source: P/probe/out/b2w-console.txt, step 25, checked 2026-12-01.
- With a `Box` of `width: '100%'`, the labels drew on a row of their own under the hint line, also when the row had 40 free cells in its middle. The same tree with no `width` kept the labels on its row. Source: P/probe/out/b2w-console.txt, steps 23 and 24, checked 2026-12-01.
- The limit: a tree row of 174 cells and the label of 21 cells shared the row of 196 columns, with one space between. A row of 175 cells moved the labels under the hint line. Source: P/probe/out/c1-console.txt, steps 02 and 03, checked 2026-12-01.
- With labels under the hint line, a tree still got 5 rows at width 60 and 40. Source: P/probe/out/b2x-console.txt, steps 34 and 42, checked 2026-12-01.
- With the script's text: in the one-row layout at width 250 the labels drew under the hint line. In the two-row layout at width 200 they drew at the right end of the left group's row. Source: P/probe/out/a2-console.txt, steps 02 and 03, checked 2026-12-01.
- No session raised a `ui.fault` event. Source: P/probe/log/events-c1.json and P/probe/log/events-c2.json, checked 2026-12-01.

What the computation of Peter's steps showed:

- The body of a pill with a bar is the lead (a ring of 2 cells), the label, a space, the bar, a space and the value. A second part follows after a divider of 4 cells. Source: SL:613-626, checked 2026-12-01.
- The body of the credits pill in its bar form is the ring, `credits`, a space, the bar, a space and the two amounts; then the part `total` with the amount that is left, and the part `auto` with the amount of one reload. Source: SL:722-734, checked 2026-12-01.
- The body of the context pill in the `zones` layout is the ring, `ctx`, a space, the bar, a space and the tokens with the window. Source: SL:789-795, checked 2026-12-01.
- Method: a Bun tool adds the cells of the parts of each pill for each step: 4 for the two ends and their spaces, 2 for a ring, 10 for a bar, 4 for a divider, 2 between pills. It runs no script. At step 0 it gives the measured right groups of 111, 158 and 166 cells. Source: P/steps.ts, checked 2026-12-01.
- At step 1 the right groups are 93, 133 and 136 cells. At step 2 they are 93, 130 and 132 cells with `auto-reload`, and 93, 126 and 128 cells with `reloads`. Source: P/out/steps.txt, checked 2026-12-01.
- At step 3a the right groups are 60, 86 and 88 cells with `auto-reload`, and 60, 82 and 84 cells with `reloads`. At step 3b each right group is 44 cells. Source: P/out/steps.txt, checked 2026-12-01.
- The one-row layout is 158, 232 and 348 cells at step 0; 140, 207 and 318 at step 1; 107, 160 and 270 at step 3a with `auto-reload`; 91, 118 and 226 at step 3b. Source: P/out/steps.txt, checked 2026-12-01.
- `auto-reload` is 11 characters and `reloads` is 7. The parts they replace are `auto $50` (8) and `auto $100` (9). The part `total $213` is 10 characters and `$213` is 4. Source: P/steps.ts, checked 2026-12-01.

## Follow-ups
- For IDEA-022#25: Peter's rules have no step for the left group. With a long folder name or branch name the left group sets the limit: the long set fits no layout below width 184. The row needs a rule for this case, or the statement that the row is cut.
- For IDEA-022#25: the rules do not say what a credits pill in the word form or in the form with no bar does at each step, and if the model pill (a ring, no bar) changes. This record reads them as "no change".
- For IDEA-022#25: `auto-reload` makes the auto reload part 2 or 3 cells wider than today. `reloads` makes it 1 or 2 cells narrower.
- New fact for IDEA-022#25 and the spec: with no `statusLine` command, the mod's tree gets no row in a terminal of 15 rows or less. With a command it keeps one row. The spec must say what the user sees in a low terminal.
- New question: what does the site give during a model turn, with a task list or with a notice? The type file says `maxRows` is "cut lower" then. A test needs a session that runs a turn, so it needs Peter's approval.
- New question: the classic renderer. No session tested it. Peter uses fullscreen rendering; the spec must say if the mod supports the classic renderer.
- A look by Peter in Ghostty at a real pill inside a wrapping row and at a pill with a cut name. The tests used plain letters.
- Gap for the domain-modeling skill: the glossary has no word for the two groups ("left group", "right group"), for the spacer row, for the hint line, or for the piece of a pill between two dividers. This record uses "part" for that piece.
- The head comment of `~/.claude/statusline.ts` (lines 6-7) says "one row, or two". The script prints 2 rows or 4 rows. The comment needs a correction when the script moves into the mod.
- Side effect, possible browser page: the second start of the first test met the setup screens of a new config folder, and the tool pressed Enter on the login method screen ("Claude account with subscription"). Claude Code can then open its login page in the browser. The tool ended the session two seconds later. No login was made: the config folder has no login entry. Peter can close the page if it is open.
- Side effects, files: none under `~/.claude`, `~/.config` or `~/Library/Fonts`, and none in `~/Dev/ACMElabs/brain-statusline-scratch/`. The script ran with a throwaway `HOME`, except one read-only run. The sessions wrote only under the session scratchpad (`row26/`). `~/.claude/projects` has no folder for the test sessions. `curl` fetched four docs pages from `code.claude.com`, and `bun install` fetched `@xterm/headless` 5.5.0. Each session showed "Remote managed settings failed to load (authentication rejected (401))" because of the dummy key.
- State of the throwaway files: the session scratchpad is a temporary folder. `row26/measure.ts` and `row26/forms.ts` make the numbers of parts 2 and 3 again in about one minute. `row26/steps.ts` computes the numbers of part 7. `row26/harness/` and `row26/probe/mod/` make the test sessions again.

## Next action
None.
