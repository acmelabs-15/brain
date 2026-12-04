---
id: RES-289
status: resolved # in-progress | resolved
kind: task
from: IDEA-022#63 # a row (IDEA-NNN#NN, SPEC-NNN#NN), an idea or spec (IDEA-NNN, SPEC-NNN), or user
date: 2026-12-01
outcome: answered
---
# RES-289: The statusline tree in the classic renderer

## Question
What does a mod's tree at the `StatusLine` render site do in the classic renderer of Claude Code (not fullscreen rendering), compared with fullscreen rendering: does the tree draw with the same cells, glyphs and 24-bit colors, which values do `props.maxRows`, `props.columns` and `viewport.isFullscreen` have at each terminal height, where do the rows of a 2-row tree and of a 4-row tree show, and what happens with a notification that shares the statusline row?

## Answer
The completion condition was four parts: (1) how a session gets each renderer, and the default on 2.1.334; (2) the props and the rows of a 2-row tree and of a 4-row tree in the classic renderer at 200 by 50, 200 by 24, 200 by 20 and 200 by 16, each with a screen snapshot and a comparison of the cells; (3) what differs from fullscreen rendering; (4) contrary evidence and what stays unknown.

All four parts have an answer. The sources are the official docs, the type file of Claude Code 2.1.334, and 31 local test sessions on Claude Code 2.1.334: 22 in the classic renderer and 9 in fullscreen rendering. No session ran a model turn. This record gives facts. It makes no choice for IDEA-022#51.

The short answer:

- The tree draws in the classic renderer. Its cells, glyphs and 24-bit colors are the same as in fullscreen rendering.
- `props.columns` is the same: the terminal width less 4. `viewport.isFullscreen` is `false`.
- `props.maxRows` differs. The classic renderer permits 5 rows from a terminal height of 12. Fullscreen rendering permits 5 rows only from a height of 24.
- The prompt box and the rows under it are not fixed to the bottom of the screen. They follow the transcript.
- A notification stands at the right end of the first row of the tree when that row has room. If not, it gets a row of its own under the hint line. It never covered a pill.
- A repaint each second wrote only the changed cells. It caused no erase and no scroll of the transcript.
- Screen reader mode always uses the classic renderer. There the tree is flat text with no colors and no layout.

Words in this record:

- "Hint line" is the row of Claude Code under the statusline (`⏸ manual mode on`).
- "Empty row" is a row of the tree that holds one U+2800 character, as the script prints it.
- A row number counts from 0 at the top of the screen.

### Part 1: how a session gets each renderer

| Way | Value | Renderer | Observed |
|---|---|---|---|
| Setting `tui` | `"fullscreen"` | Fullscreen | Run p4 |
| Setting `tui` | `"default"` | Classic | Each classic run |
| Command `/tui fullscreen` or `/tui default` | | It writes the `tui` setting and starts the session again | Not run |
| Variable `CLAUDE_CODE_NO_FLICKER` | `1` | Fullscreen, also with `"tui": "default"` | Run p3 |
| Variable `CLAUDE_CODE_NO_FLICKER` | `0` | Classic, also with `"tui": "fullscreen"` | Run p5 |
| Variable `CLAUDE_CODE_DISABLE_ALTERNATE_SCREEN` | `1` | Classic. It wins over the setting and over `CLAUDE_CODE_NO_FLICKER=1` | Runs p6 and p7 |
| Flag `--ax-screen-reader` (screen reader mode) | | Classic, also with `"tui": "fullscreen"` and `CLAUDE_CODE_NO_FLICKER=1` | Run cx1 |

- `claude --help` names no flag for the renderer.
- A mod reads the renderer from `e.viewport.isFullscreen`. `/tui` with no argument prints it for the user.
- The default: the `tui` setting is not set by default, and Claude Code then picks the renderer. The docs give a table of nine cases; the first match decides.
- The cases with no setting and no variable: fullscreen when the session fetches feature flags and the user first used Claude Code on or after May 6, 2026. Fullscreen when the session fetches no feature flags and the first start on the machine ran v2.1.239 or later. Classic in each other case, for example for a user from before May 6, 2026.
- Observed on 2.1.334 with a new throwaway config folder, no `tui` key and no variable: the first start had the classic renderer, and the second start had fullscreen rendering.
- So 2.1.334 has no one default. A new config folder had fullscreen rendering from its second start. The docs say that an older user with no `tui` setting can have the classic renderer, and that Claude Code can offer the change in a dialog at the start.
- Peter's setting is `"tui": "fullscreen"` with `CLAUDE_CODE_NO_FLICKER=1` (RES-270).

### Part 2: the classic renderer at four sizes

The props of the site were the same at each of the four sizes, in a new session at each size:

| Size | `viewport` | `props.maxRows` | `props.columns` | `props.text` |
|---|---|---|---|---|
| 200 by 50 | `{ columns: 200, rows: 50, isFullscreen: false }` | 5 | 196 | `null` |
| 200 by 24 | `{ columns: 200, rows: 24, isFullscreen: false }` | 5 | 196 | `null` |
| 200 by 20 | `{ columns: 200, rows: 20, isFullscreen: false }` | 5 | 196 | `null` |
| 200 by 16 | `{ columns: 200, rows: 16, isFullscreen: false }` | 5 | 196 | `null` |

The test tree: a pill row is a `Box` of `width: '100%'` and `justifyContent: 'space-between'` with one test pill at each end. The test pill is the pill of RES-270, with its glyphs and its colors `#FF6B80`, `#FFE8EE` and `#C25161`. The 2-row tree is a pill row and an empty row. The 4-row tree is pill row, empty row, pill row, empty row.

Where the rows showed in the classic renderer. The transcript was the start text: 5 rows, and 10 rows in the first session, at 200 by 50.

| Size | Tree | Prompt box | Pill rows | Empty rows | Hint line | Notification | Snapshot |
|---|---|---|---|---|---|---|---|
| 200 by 50 | 2 rows | 11 to 13 | 14 | 15 | 16 | 17 | `c50-02-200x50-sl=two.txt` |
| 200 by 50 | 4 rows | 11 to 13 | 14, 16 | 15, 17 | 18 | 19 | `c50-03-200x50-sl=four.txt` |
| 200 by 24 | 2 rows | 6 to 8 | 9 | 10 | 11 | 12 | `c24-02-200x24-sl=two.txt` |
| 200 by 24 | 4 rows | 6 to 8 | 9, 11 | 10, 12 | 13 | 14 | `c24-03-200x24-sl=four.txt` |
| 200 by 20 | 2 rows | 6 to 8 | 9 | 10 | 11 | 12 | `c20-02-200x20-sl=two.txt` |
| 200 by 20 | 4 rows | 6 to 8 | 9, 11 | 10, 12 | 13 | 14 | `c20-03-200x20-sl=four.txt` |
| 200 by 16 | 2 rows | 6 to 8 | 9 | 10 | 11 | 12 | `c16-02-200x16-sl=two.txt` |
| 200 by 16 | 4 rows | 6 to 8 | 9, 11 | 10, 12 | 13 | 14 | `c16-03-200x16-sl=four.txt` |

The snapshot files are in this folder. Each has a file of the cells beside it (`.cells.json`).

```
/private/tmp/claude-501/-Users-peterkloss-Dev-ACMElabs-brain/9d9a0591-ec7c-4aba-9a43-100483f1193d/scratchpad/row63/out
```

- Each tree was whole at each size. No row was cut.
- The left pill started at column 2 and the right pill ended at column 197, at each size.
- The notification was `Switched to Manual because your organization's settings didn't load · Shift+Tab to switch`. Claude Code showed it for some seconds after the first command of each test session. The cause is the dummy API key.
- A tree of 7 rows showed rows 1 to 5 at each of the four sizes. No mark showed the cut.

The screen of the classic renderer at 200 by 16 with the 4-row tree. A name in angle brackets stands for a test pill, and `~` stands for U+2800. The rows 3, 5 and 15 are blank.

```
 0|  ▐▛███▛█   Claude Code v2.1.334
 1| ▝▜██████▀  Haiku 5.5 · API Usage Billing
 2|  ▝▝   ▝▝   <the folder of the session>
 4| ⚠ Remote managed settings failed to load (authentication rejected (401)) · no remote policy applied · /status for details
 6| ──────────────────────── (200 cells)
 7| ❯
 8| ──────────────────────── (200 cells)
 9|   <pill r1-left>              (121 spaces)              <pill r1-right>
10|   ~
11|   <pill r2-left>              (121 spaces)              <pill r2-right>
12|   ~
13|   ⏸ manual mode on · ? for shortcuts
14|                        (right end) Switched to Manual because your organization's settings didn't load · Shift+Tab to switch
```

The same tree in fullscreen rendering at 200 by 16 (`maxRows` 1):

```
10|                        (right end) Switched to Manual because your organization's settings didn't load · Shift+Tab to switch
11| ──────────────────────── (200 cells)
12| ❯
13| ──────────────────────── (200 cells)
14|   <pill r1-left>              (121 spaces)              <pill r1-right>
15|   ⏸ manual mode on · ? for shortcuts
```

The comparison with fullscreen rendering, from the same mod in the same harness:

| Size | Fullscreen `maxRows` | Fullscreen, 2-row tree | Fullscreen, 4-row tree | Cells of the pill rows against the classic run |
|---|---|---|---|---|
| 200 by 50 | 5 | Rows 47 and 48, hint line 49 | Rows 45 to 48, hint line 49 | The same: 75 cells for each pill row, 0 differences |
| 200 by 24 | 5 | Rows 21 and 22, hint line 23 | Rows 19 to 22, hint line 23 | The same |
| 200 by 20 | 3 | Rows 17 and 18, hint line 19 | Rows 16 to 18: the last empty row is cut | The same for the two pill rows |
| 200 by 16 | 1 | Row 14: the empty row is cut | Row 14: only the first pill row shows | The same for the first pill row |

The cells of one test pill in the classic renderer, read from the screen:

- U+E0B6 in `#ff6b80` on the default background.
- The fill cells in `#ffe8ee` on `#ff6b80`, among them U+100010.
- U+E0D6 and U+E0D7 in `#ff6b80` on the default background.
- U+16A7 in `#ffe8ee` on `#ff6b80`, and U+16C7 in `#c25161` on `#ff6b80`.
- The bar: U+16D8, U+16D9, U+16D9, U+16DA in `#ffe8ee`, then U+16D8, four U+16D9 and U+16DA in `#c25161`, all on `#ff6b80`.
- U+E0B4 in `#ff6b80` on the default background.

These are the values of RES-270 for fullscreen rendering.

### Part 3: what differs from fullscreen rendering

| Topic | Fullscreen rendering | Classic renderer |
|---|---|---|
| Place of the prompt box and the rows under it | Fixed at the bottom of the screen. | Directly under the transcript. With a short transcript they are in the upper part of the screen. When the transcript fills the screen, they are at the bottom. |
| `viewport.isFullscreen` | `true` | `false` |
| `props.columns` | The width less 4. | The same: 196 at width 200, 156 at 160, 116 at 120, 76 at 80. |
| `props.maxRows` | 5 from height 24, 4 at 22 to 23, 3 at 20 to 21, 2 at 18 to 19, 1 at 16 to 17, 0 at 15 and less (RES-279). | 5 from height 12, 4 at 11, 3 at 10, 2 at 9, 1 at 8, 0 at 7 and less. |
| Cut of a tree that is too high | From the bottom, at `maxRows`, with no mark. | The same. |
| Cut of a row that is too wide | At the edge of the 196 columns, with no mark. | The same, with the same cells. |
| Hint line | The last row of the screen. | The row under the tree. It was on the screen at each tested height, down to 4. |
| A notification of Claude Code, and a `$.ui.toast` with `place: 'bar'` | At the right end of a row of its own above the prompt box. | At the right end of the first row of the tree, when that row leaves room. If not, on a row of its own under the hint line. With no tree, at the right end of the hint line. |
| A `$.ui.toast` with no `place` | A small box over the top right corner of the transcript, with the plugin name. | A line at the place of a notification, with the plugin name before the text. |
| A `$.ui.status` text | A row between the prompt box and the tree (RES-270). | The same place. |
| `maxRows` while a toast shows | Not changed (5 at height 24). | Not changed (5 at height 30). |
| Resize | The hook runs again when the width or `maxRows` changes. | The same. The tree drew again at each new width, and no row stayed twice on the screen or in the scrollback. |
| Repaint each second | 1,840 bytes in 10 writes in 10 s, about 2% of one core. Each write is in a synchronized output block, with absolute cursor positions. | 1,354 to 1,890 bytes in 10 writes in 10 s, 1.5% to 1.7% of one core. Each write is in a synchronized output block and holds only the changed cells. No erase of the screen. The scrollback did not move. |
| A tree that changes its height | Not tested here. | The transcript moves up when the tree gets higher. No old row stayed in the scrollback. |
| Screen reader mode | Not available: the mode uses the classic renderer. | The tree is flat text: no colors, no `space-between`, and a space between each two parts of a pill. |

More detail on the notification in the classic renderer:

- The rule is the room in the first row of the tree. A pill row of full width (`width: '100%'`) leaves no room, so the notification gets its own row under the hint line. One pill of 32 cells at the left end left room, and the notification stood at the right end of that pill row.
- A toast of 184 cells beside the pill of 32 cells did not fit. It moved under the hint line.
- The row under the hint line exists only while a notification shows. So the rows under the prompt box get one row higher for that time, and one row lower after it.
- In verbose mode (`--verbose`) the token counter (`0 tokens`) stands at this place all the time. With a pill row of full width it takes one more row under the hint line for the whole session.
- No notification covered a cell of a pill in any run.

More detail on the row limit in the classic renderer:

- The numbers fit `min(5, height - 7)`. This formula is fitted, not documented.
- DEC-140 chooses the layout from `maxRows`, not from the terminal height. So its rule holds in the classic renderer with other heights: the full layout from height 11, one pill row and the empty row at 9 to 10, one pill row at 8, and nothing at 7 and less. This line is derived from DEC-140 and the measured limits; no run drew the real layout.
- The terminal heights in the table of DEC-140 are true only for fullscreen rendering.
- At 200 by 12 the 4-row tree and a tree of 5 rows were whole, with the hint line and the notification row on the screen. The transcript moved up into the scrollback.

### Part 4: contrary evidence and what stays unknown

Contrary to the brief, to the docs or to an older record:

- The brief says that outside fullscreen rendering a notification shares the row of the status line. That holds only when the first row of the tree leaves room. With a pill row of full width the notification is on a row under the hint line. The docs say "moves to a row below"; the row is below the hint line, not directly below the statusline.
- RES-280 says "A test session with no `tui` key had the fullscreen renderer". Here the first start of a new config folder with no `tui` key had the classic renderer, and the second start had fullscreen rendering.
- The type file says of `maxRows`: "five at most, fewer where more would push the hint line off the screen". It does not say that the limit depends on the renderer. At 200 by 16 the site permits 1 row in fullscreen rendering and 5 rows in the classic renderer.
- The docs name `/tui default` for the classic renderer. The command's own usage text is `Usage: /tui <classic|fullscreen>`.
- The docs say that fullscreen rendering "eliminates flicker". For the repaint of the statusline each second, the classic renderer wrote only the changed cells in a synchronized output block. So this test shows no flicker from the repaint in the classic renderer.
- The type file says of the viewport: "a change of height alone re-draws nothing". In the classic renderer the hook ran again only at the heights where `maxRows` changed. Between them `viewport.rows` held an old value: 12 after a resize to 50.

UNVERIFIED:

- UNVERIFIED: how Ghostty paints the rows in the classic renderer, and what a user sees when the scrollback is scrolled up while the statusline repaints. The terminal was an emulator (`@xterm/headless`). Test: a look by Peter in Ghostty with `CLAUDE_CODE_NO_FLICKER=0`.
- UNVERIFIED: the repaint in a terminal with no synchronized output, and in tmux. Each run had `TERM_PROGRAM=ghostty`. Test: the tick run with `TERM=xterm-256color` and no `TERM_PROGRAM`, and a look at the raw bytes for `ESC[?2026h`.
- UNVERIFIED: the site in the classic renderer while a model turn runs (IDEA-022#52 tests the turn). The classic renderer prints the transcript into the scrollback while the turn runs.
- UNVERIFIED: the renderer of a real first start with the setup screens. The test folder had `hasCompletedOnboarding: true` from the start. Test: a new config folder with no `.claude.json`, through the setup screens.
- UNVERIFIED: why the first start was classic. A guess: the feature flags were not fetched yet. No source says it.
- UNVERIFIED: the classic renderer with a `statusLine` command in the settings, and the mod's tree over it. Each run had no command. RES-279 found that a command changes `maxRows` in a low terminal in fullscreen rendering.
- UNVERIFIED: widths below 80 in the classic renderer, and the `SessionMode` labels beside the tree in the classic renderer. Test: the probe at width 60 and 40, and the label test of RES-279 with `"tui": "default"`.
- UNVERIFIED: a `$.ui.toast` beside the tree in fullscreen rendering at a height where `maxRows` is below 5. The type file says: "In fullscreen it is cut lower while a task list or a notice needs the rows".
- UNVERIFIED: a notice from one press of Ctrl+C. One press showed no new text 1.5 s later in two tries.
- UNVERIFIED: what the mod must draw in screen reader mode, and if a mod can know that the mode is on. The probe read only `viewport.isFullscreen`, which is `false` there as in each classic session.

## Findings

Capability check:

- The Skill tool loaded `brain:source-driven-development`. Its source hierarchy, retrieval safety and citation rules are applied. Source: /Users/peterkloss/.claude/plugins/cache/acmelabs/brain/0.13.0/skills/source-driven-development/SKILL.md, checked 2026-12-01.
- The installed versions are Claude Code 2.1.334 and Bun 1.4.4. Source: local run of `claude --version` and `bun --version`, checked 2026-12-01.
- `curl` fetched the four docs pages with HTTP 200. Each page gave a `last-modified` header of Wed, 02 Dec 2026, between 02:08 and 02:10 GMT. Source: /private/tmp/claude-501/-Users-peterkloss-Dev-ACMElabs-brain/9d9a0591-ec7c-4aba-9a43-100483f1193d/scratchpad/row63/docs/fullscreen.headers, checked 2026-12-01.
- The type file names its writer in line 1: "Written by Claude Code 2.1.334". Source: /Users/peterkloss/Dev/ACMElabs/brain-statusline-scratch/res-inputs/mod/.claude-plugin/types/claude-code/index.d.ts:1, checked 2026-12-01.

What the docs say:

- The docs say of the command: "Run `/tui fullscreen` inside any Claude Code conversation. The CLI saves the `tui` setting and relaunches into fullscreen. Run `/tui default` to switch back to the classic renderer, or `/tui` with no argument to print which renderer is active". Source: https://code.claude.com/docs/en/fullscreen.md#enable-fullscreen-rendering, checked 2026-12-01.
- The `tui` setting has two values: `"default"` is "the classic main-screen renderer" and `"fullscreen"` is "the flicker-free alt-screen renderer with virtualized scrollback". Its default is "unset, so Claude Code picks the renderer for you". Source: https://code.claude.com/docs/en/settings-reference.md#tui, checked 2026-12-01.
- The variables win over the setting for one session: "`CLAUDE_CODE_NO_FLICKER=1` turns fullscreen on, and `CLAUDE_CODE_NO_FLICKER=0` or `CLAUDE_CODE_DISABLE_ALTERNATE_SCREEN=1` turns it off; when both are set, Claude Code turns it off". Source: https://code.claude.com/docs/en/settings-reference.md#tui, checked 2026-12-01.
- The start renderer is "the renderer from the first row of this table that matches your setup". The rows in order: `CLAUDE_CODE_DISABLE_ALTERNATE_SCREEN=1` or `CLAUDE_CODE_NO_FLICKER=0` (classic); `CLAUDE_CODE_NO_FLICKER=1` (fullscreen); fullscreen turned off after a failed fullscreen start (classic); iTerm2 `tmux -CC` mode or SSH to Claude Code on Windows (classic); a saved `tui` setting (the named renderer); no feature flags and no more start dialog (classic); no feature flags and first start on v2.1.239 or later (fullscreen); feature flags and first use on or after May 6, 2026 (fullscreen); anything else (classic). Source: https://code.claude.com/docs/en/fullscreen.md#fullscreen-by-default, checked 2026-12-01.
- "If you start in the classic renderer and haven't saved a `tui` setting, Claude Code may open a dialog at startup offering the switch". It stops after three starts or after "Not now". Source: https://code.claude.com/docs/en/fullscreen.md#fullscreen-by-default, checked 2026-12-01.
- "In screen reader mode, Claude Code always uses the classic renderer except in attached background sessions". Source: https://code.claude.com/docs/en/fullscreen.md#enable-fullscreen-rendering, checked 2026-12-01.
- Fullscreen rendering "is a research preview feature". Source: https://code.claude.com/docs/en/fullscreen.md#research-preview, checked 2026-12-01.
- Fullscreen rendering "draws the interface on the terminal's alternate screen buffer, like `vim` or `htop`, and only renders messages that are currently visible". Source: https://code.claude.com/docs/en/fullscreen.md, checked 2026-12-01.
- In fullscreen rendering "The input box stays fixed at the bottom of the screen instead of moving as output streams in". Source: https://code.claude.com/docs/en/fullscreen.md#what-changes, checked 2026-12-01.
- The docs say of a notification: "Outside fullscreen rendering, Claude Code shows notifications on the same row as your status line. In fullscreen rendering, Claude Code gives notifications a row of their own". Source: https://code.claude.com/docs/en/statusline.md#notifications-share-the-status-line-row, checked 2026-12-01.
- "System notifications like MCP server errors and auto-updates display on the right side of the row", verbose mode "adds a token counter to this area", and "When a notification doesn't fit beside your status line, the notification moves to a row below". Source: https://code.claude.com/docs/en/statusline.md#notifications-share-the-status-line-row, checked 2026-12-01.
- `CLAUDE_CODE_DISABLE_ALTERNATE_SCREEN=1` uses "the classic main-screen renderer. The conversation stays in your terminal's native scrollback". Source: https://code.claude.com/docs/en/env-vars.md, checked 2026-12-01.

What the type file says:

- `viewport.isFullscreen`: "The terminal always says: `true` fullscreen, `false` on the main screen, fixed per session". Source: /Users/peterkloss/Dev/ACMElabs/brain-statusline-scratch/res-inputs/mod/.claude-plugin/types/claude-code/index.d.ts:16131, checked 2026-12-01.
- `maxRows`: "The rows an answer is cut at: five at most, fewer where more would push the hint line off the screen, none where no row is to spare. Read-only. In fullscreen it is cut lower while a task list or a notice needs the rows". Source: /Users/peterkloss/Dev/ACMElabs/brain-statusline-scratch/res-inputs/mod/.claude-plugin/types/claude-code/index.d.ts:15401, checked 2026-12-01.
- `$.ui.toast`: "a small box on the stack of plugin toasts over the transcript's top right corner", and "Where the transcript is printed into scrollback (nothing to float over) it is one line on the notification bar, as it always is with `place: \"bar\"`, which draws no name". Source: /Users/peterkloss/Dev/ACMElabs/brain-statusline-scratch/res-inputs/mod/.claude-plugin/types/claude-code/index.d.ts:3197, checked 2026-12-01.
- `viewport.rows`: "a change of height alone re-draws nothing and keys no new evaluation, so a hook reads it as of the last width or props change". Source: /Users/peterkloss/Dev/ACMElabs/brain-statusline-scratch/res-inputs/mod/.claude-plugin/types/claude-code/index.d.ts:16120, checked 2026-12-01.

Method:

- A Bun tool started `claude --plugin-dir <probe mod> --model haiku` in a pseudo-terminal (`Bun.spawn` with `terminal`), fed the output to `@xterm/headless` 5.5.0, and read each cell of the screen. This is the method of RES-270 and RES-279. Each session had a throwaway `CLAUDE_CONFIG_DIR`, the dummy `ANTHROPIC_API_KEY`, `TERM_PROGRAM=ghostty`, `COLORTERM=truecolor`, `promptSuggestionEnabled: false`, and no `!` command. No session sent a prompt. Source: /private/tmp/claude-501/-Users-peterkloss-Dev-ACMElabs-brain/9d9a0591-ec7c-4aba-9a43-100483f1193d/scratchpad/row63/harness/lib.ts, checked 2026-12-01.
- A classic session had `"tui": "default"` and no renderer variable. A fullscreen session had `"tui": "fullscreen"` and `CLAUDE_CODE_NO_FLICKER=1`. 31 sessions ran: 22 classic and 9 fullscreen. Source: /private/tmp/claude-501/-Users-peterkloss-Dev-ACMElabs-brain/9d9a0591-ec7c-4aba-9a43-100483f1193d/scratchpad/row63/harness/b.ts, checked 2026-12-01.
- Each config folder started with `hasCompletedOnboarding: true` and the dummy key as an approved key, so the only start dialog was the trust dialog. The tool answered it with "Yes, I trust this folder". No session showed a login method screen. Source: /private/tmp/claude-501/-Users-peterkloss-Dev-ACMElabs-brain/9d9a0591-ec7c-4aba-9a43-100483f1193d/scratchpad/row63/out/s1-01-200x50-first-screen.txt, checked 2026-12-01.
- The probe mod (`r63probe`) passed `claude plugin validate` before the sessions ("Validation passed with warnings"). A command `/r63` picks the tree that its `StatusLine` hook draws. The hook logs the props and the viewport at each change. Source: /private/tmp/claude-501/-Users-peterkloss-Dev-ACMElabs-brain/9d9a0591-ec7c-4aba-9a43-100483f1193d/scratchpad/row63/mod/hooks/mod.tsx, checked 2026-12-01.
- The compare tool reads the cells of the pill rows of two snapshots and compares the column, the code point, the two colors, the dim flag and the width of each cell. It leaves out a blank cell on the default background. Source: /private/tmp/claude-501/-Users-peterkloss-Dev-ACMElabs-brain/9d9a0591-ec7c-4aba-9a43-100483f1193d/scratchpad/row63/harness/compare.ts, checked 2026-12-01.

Part 1, the renderer:

- `"tui": "default"` with no variable gave `isFullscreen: false`, and the screen was the normal buffer of the terminal. Source: /private/tmp/claude-501/-Users-peterkloss-Dev-ACMElabs-brain/9d9a0591-ec7c-4aba-9a43-100483f1193d/scratchpad/row63/log/events-c50.json, checked 2026-12-01.
- `"tui": "fullscreen"` with no variable gave `isFullscreen: true`, and `/tui` printed "Current renderer: fullscreen. Usage: /tui <classic|fullscreen>". Source: /private/tmp/claude-501/-Users-peterkloss-Dev-ACMElabs-brain/9d9a0591-ec7c-4aba-9a43-100483f1193d/scratchpad/row63/log/events-p4.json, checked 2026-12-01.
- `"tui": "default"` with `CLAUDE_CODE_NO_FLICKER=1` gave fullscreen rendering. Source: /private/tmp/claude-501/-Users-peterkloss-Dev-ACMElabs-brain/9d9a0591-ec7c-4aba-9a43-100483f1193d/scratchpad/row63/log/events-p3.json, checked 2026-12-01.
- `"tui": "fullscreen"` with `CLAUDE_CODE_NO_FLICKER=0` gave the classic renderer. Source: /private/tmp/claude-501/-Users-peterkloss-Dev-ACMElabs-brain/9d9a0591-ec7c-4aba-9a43-100483f1193d/scratchpad/row63/log/events-p5.json, checked 2026-12-01.
- `"tui": "fullscreen"` with `CLAUDE_CODE_DISABLE_ALTERNATE_SCREEN=1` gave the classic renderer, also when `CLAUDE_CODE_NO_FLICKER=1` was set too. Source: /private/tmp/claude-501/-Users-peterkloss-Dev-ACMElabs-brain/9d9a0591-ec7c-4aba-9a43-100483f1193d/scratchpad/row63/log/events-p7.json, checked 2026-12-01.
- A new config folder with no `tui` key and no variable: the first start printed "Current renderer: classic" and gave `isFullscreen: false`. Source: /private/tmp/claude-501/-Users-peterkloss-Dev-ACMElabs-brain/9d9a0591-ec7c-4aba-9a43-100483f1193d/scratchpad/row63/out/p1-01-200x30-_tui.txt, checked 2026-12-01.
- The second start with the same folder printed "Current renderer: fullscreen" and gave `isFullscreen: true`. The settings file still had no `tui` key. Source: /private/tmp/claude-501/-Users-peterkloss-Dev-ACMElabs-brain/9d9a0591-ec7c-4aba-9a43-100483f1193d/scratchpad/row63/out/p2-01-200x30-_tui.txt, checked 2026-12-01.
- After the first start that folder's `.claude.json` held `firstStartVersion: "2.1.334"`. After the second start it held 1,576 fetched feature flags. Source: /private/tmp/claude-501/-Users-peterkloss-Dev-ACMElabs-brain/9d9a0591-ec7c-4aba-9a43-100483f1193d/scratchpad/row63/cfg-unset/.claude.json, checked 2026-12-01.
- `claude --help` has no line with `tui`, `fullscreen` or `flicker`. Its only renderer line is `--ax-screen-reader`. Source: local run of `claude --help` on Claude Code 2.1.334, checked 2026-12-01.

Part 2, the four sizes in the classic renderer:

- At 200 by 50 the hook got `viewport: { columns: 200, rows: 50, isFullscreen: false }` and `props: { text: null, isManaged: false, maxRows: 5, columns: 196 }`, on the surface `terminal`. Source: /private/tmp/claude-501/-Users-peterkloss-Dev-ACMElabs-brain/9d9a0591-ec7c-4aba-9a43-100483f1193d/scratchpad/row63/log/events-c50.json, checked 2026-12-01.
- At 200 by 24 the values were the same, with `rows: 24`. Source: /private/tmp/claude-501/-Users-peterkloss-Dev-ACMElabs-brain/9d9a0591-ec7c-4aba-9a43-100483f1193d/scratchpad/row63/log/events-c24.json, checked 2026-12-01.
- At 200 by 20 the values were the same, with `rows: 20`. Source: /private/tmp/claude-501/-Users-peterkloss-Dev-ACMElabs-brain/9d9a0591-ec7c-4aba-9a43-100483f1193d/scratchpad/row63/log/events-c20.json, checked 2026-12-01.
- At 200 by 16 the values were the same, with `rows: 16`. Source: /private/tmp/claude-501/-Users-peterkloss-Dev-ACMElabs-brain/9d9a0591-ec7c-4aba-9a43-100483f1193d/scratchpad/row63/log/events-c16.json, checked 2026-12-01.
- At 200 by 50 the 2-row tree drew on rows 14 and 15, directly under the prompt box (rows 11 to 13). The hint line was on row 16 and the notification on row 17. Source: /private/tmp/claude-501/-Users-peterkloss-Dev-ACMElabs-brain/9d9a0591-ec7c-4aba-9a43-100483f1193d/scratchpad/row63/out/c50-02-200x50-sl=two.txt, checked 2026-12-01.
- At 200 by 50 the 4-row tree drew on rows 14 to 17, with the hint line on row 18 and the notification on row 19. Source: /private/tmp/claude-501/-Users-peterkloss-Dev-ACMElabs-brain/9d9a0591-ec7c-4aba-9a43-100483f1193d/scratchpad/row63/out/c50-03-200x50-sl=four.txt, checked 2026-12-01.
- At 200 by 24 the 2-row tree drew on rows 9 and 10, with the hint line on row 11. Source: /private/tmp/claude-501/-Users-peterkloss-Dev-ACMElabs-brain/9d9a0591-ec7c-4aba-9a43-100483f1193d/scratchpad/row63/out/c24-02-200x24-sl=two.txt, checked 2026-12-01.
- At 200 by 24 the 4-row tree drew on rows 9 to 12, with the hint line on row 13. Source: /private/tmp/claude-501/-Users-peterkloss-Dev-ACMElabs-brain/9d9a0591-ec7c-4aba-9a43-100483f1193d/scratchpad/row63/out/c24-03-200x24-sl=four.txt, checked 2026-12-01.
- At 200 by 20 the 2-row tree drew on rows 9 and 10, with the hint line on row 11. Source: /private/tmp/claude-501/-Users-peterkloss-Dev-ACMElabs-brain/9d9a0591-ec7c-4aba-9a43-100483f1193d/scratchpad/row63/out/c20-02-200x20-sl=two.txt, checked 2026-12-01.
- At 200 by 20 the 4-row tree drew on rows 9 to 12, with the hint line on row 13. Source: /private/tmp/claude-501/-Users-peterkloss-Dev-ACMElabs-brain/9d9a0591-ec7c-4aba-9a43-100483f1193d/scratchpad/row63/out/c20-03-200x20-sl=four.txt, checked 2026-12-01.
- At 200 by 16 the 2-row tree drew on rows 9 and 10, with the hint line on row 11. Source: /private/tmp/claude-501/-Users-peterkloss-Dev-ACMElabs-brain/9d9a0591-ec7c-4aba-9a43-100483f1193d/scratchpad/row63/out/c16-02-200x16-sl=two.txt, checked 2026-12-01.
- At 200 by 16 the 4-row tree drew on rows 9 to 12, with the hint line on row 13 and the notification on row 14. Source: /private/tmp/claude-501/-Users-peterkloss-Dev-ACMElabs-brain/9d9a0591-ec7c-4aba-9a43-100483f1193d/scratchpad/row63/out/c16-03-200x16-sl=four.txt, checked 2026-12-01.
- A tree of 7 rows showed its rows 1 to 5 at 200 by 50, 24, 20 and 16 in the classic renderer, with the hint line under row 5. Source: /private/tmp/claude-501/-Users-peterkloss-Dev-ACMElabs-brain/9d9a0591-ec7c-4aba-9a43-100483f1193d/scratchpad/row63/out/c16-04-200x16-sl=rows_n=7.txt, checked 2026-12-01.
- In a pill row of full width the first cell of the left pill was at column 2 and the last cell of the right pill at column 197. Source: /private/tmp/claude-501/-Users-peterkloss-Dev-ACMElabs-brain/9d9a0591-ec7c-4aba-9a43-100483f1193d/scratchpad/row63/out/c50-02-200x50-sl=two.cells.json, checked 2026-12-01.
- The cells of the pill rows at 200 by 50 were the same in the two renderers: 75 cells for each row and 0 differences, for the 2-row tree, the 4-row tree and the tree of 7 rows. The classic file is `c50-03-200x50-sl=four.cells.json` in the same folder. Source: /private/tmp/claude-501/-Users-peterkloss-Dev-ACMElabs-brain/9d9a0591-ec7c-4aba-9a43-100483f1193d/scratchpad/row63/out/f50-03-200x50-sl=four.cells.json, checked 2026-12-01.
- The cells were also the same at 200 by 24 and 200 by 20 (two pill rows), and for the one pill row that fullscreen rendering shows at 200 by 16. Source: /private/tmp/claude-501/-Users-peterkloss-Dev-ACMElabs-brain/9d9a0591-ec7c-4aba-9a43-100483f1193d/scratchpad/row63/out/f24-03-200x24-sl=four.cells.json, checked 2026-12-01.
- The cell values of a test pill in the classic renderer are the values that the Answer lists: each glyph with its code point, and the colors `#ff6b80`, `#ffe8ee` and `#c25161`. Source: /private/tmp/claude-501/-Users-peterkloss-Dev-ACMElabs-brain/9d9a0591-ec7c-4aba-9a43-100483f1193d/scratchpad/row63/out/c50-02-200x50-sl=two.cells.json, checked 2026-12-01.
- In fullscreen rendering the same mod got `maxRows` 5 at 200 by 50 and 200 by 24, 3 at 200 by 20, and 1 at 200 by 16, with `isFullscreen: true` and `columns: 196`. Source: /private/tmp/claude-501/-Users-peterkloss-Dev-ACMElabs-brain/9d9a0591-ec7c-4aba-9a43-100483f1193d/scratchpad/row63/log/events-f16.json, checked 2026-12-01.
- In fullscreen rendering at 200 by 20 the 4-row tree showed on rows 16 to 18 with the hint line on row 19. At 200 by 16 each tree showed one pill row on row 14 with the hint line on row 15. Source: /private/tmp/claude-501/-Users-peterkloss-Dev-ACMElabs-brain/9d9a0591-ec7c-4aba-9a43-100483f1193d/scratchpad/row63/out/f16-03-200x16-sl=four.txt, checked 2026-12-01.
- An empty row made of a `Text` with one space, or of a `Box` with `height: 1`, kept its row in the two renderers, as the U+2800 row did. Source: /private/tmp/claude-501/-Users-peterkloss-Dev-ACMElabs-brain/9d9a0591-ec7c-4aba-9a43-100483f1193d/scratchpad/row63/out/ce1-03-200x24-sl=four_er=space.txt, checked 2026-12-01.

Part 3, the row limit and the cut:

- New classic sessions gave `maxRows` 5 at height 12, 3 at height 10 and 1 at height 8. Source: /private/tmp/claude-501/-Users-peterkloss-Dev-ACMElabs-brain/9d9a0591-ec7c-4aba-9a43-100483f1193d/scratchpad/row63/log/events-c10.json, checked 2026-12-01.
- A resize sweep in one classic session gave `maxRows` 5 at height 50 to 12, 4 at 11, 3 at 10, 2 at 9, 1 at 8 and 0 at 7, and 5 again after a resize to 12. Source: /private/tmp/claude-501/-Users-peterkloss-Dev-ACMElabs-brain/9d9a0591-ec7c-4aba-9a43-100483f1193d/scratchpad/row63/log/events-cs1.json, checked 2026-12-01.
- In that sweep the tree of 7 rows showed 5 rows down to height 12, 4 at 11, 3 at 10, 2 at 9, 1 at 8, and none at 7 to 4. The hint line was on the screen at each height. Source: /private/tmp/claude-501/-Users-peterkloss-Dev-ACMElabs-brain/9d9a0591-ec7c-4aba-9a43-100483f1193d/scratchpad/row63/out/cs1-14-200x4-resized.txt, checked 2026-12-01.
- At 200 by 12 the 4-row tree was whole on rows 3 to 6, with the hint line on row 7 and the notification on row 8. The prompt box was on rows 0 to 2, and the start text was in the scrollback. Source: /private/tmp/claude-501/-Users-peterkloss-Dev-ACMElabs-brain/9d9a0591-ec7c-4aba-9a43-100483f1193d/scratchpad/row63/out/c12-03-200x12-sl=four.txt, checked 2026-12-01.
- At 200 by 10 the 4-row tree showed 3 rows: pill row, empty row, pill row. Source: /private/tmp/claude-501/-Users-peterkloss-Dev-ACMElabs-brain/9d9a0591-ec7c-4aba-9a43-100483f1193d/scratchpad/row63/out/c10-01-200x10-sl=four.txt, checked 2026-12-01.
- A row of 8 pills that do not shrink (270 cells) showed one row that ends at column 197, in the middle of the sixth pill, with no mark. The 186 cells were the same in the two renderers. Source: /private/tmp/claude-501/-Users-peterkloss-Dev-ACMElabs-brain/9d9a0591-ec7c-4aba-9a43-100483f1193d/scratchpad/row63/out/cw1-01-200x30-sl=wide_n=8.cells.json, checked 2026-12-01.
- After a resize from width 200 to 120 and to 80 the hook got `columns` 116 and 76, and the pill row of full width drew again at the new width. Source: /private/tmp/claude-501/-Users-peterkloss-Dev-ACMElabs-brain/9d9a0591-ec7c-4aba-9a43-100483f1193d/scratchpad/row63/log/events-cw1.json, checked 2026-12-01.

Part 3, a resize:

- With a transcript of 40 lines at 200 by 20, a resize to width 160 and back, and to height 12 and back, left one start header, one prompt row, one hint line and two pill rows in the whole buffer. No transcript line was there twice. Source: /private/tmp/claude-501/-Users-peterkloss-Dev-ACMElabs-brain/9d9a0591-ec7c-4aba-9a43-100483f1193d/scratchpad/row63/out/cr1-dump-h20.txt, checked 2026-12-01.
- After the height sweep from 50 to 4 and back, the scrollback held one more copy of the first line of the start header. Source: /private/tmp/claude-501/-Users-peterkloss-Dev-ACMElabs-brain/9d9a0591-ec7c-4aba-9a43-100483f1193d/scratchpad/row63/out/cs1-dump-end.txt, checked 2026-12-01.
- The hook did not run at the heights 24, 16, 14 and 13 of the sweep. After the resize from 12 to 50 its last `viewport.rows` was 12. Source: /private/tmp/claude-501/-Users-peterkloss-Dev-ACMElabs-brain/9d9a0591-ec7c-4aba-9a43-100483f1193d/scratchpad/row63/log/events-cs1.json, checked 2026-12-01.

Part 3, a repaint each second:

- Classic renderer, 200 by 30, 4-row tree with no timer: 0 bytes in 10 s, 0.8% of one core. Source: /private/tmp/claude-501/-Users-peterkloss-Dev-ACMElabs-brain/9d9a0591-ec7c-4aba-9a43-100483f1193d/scratchpad/row63/out/ct1-idle.measure.json, checked 2026-12-01.
- The same with a counter in each of the 4 pills and a timer of one second, short transcript: 1,890 bytes in 10 writes in 10 s, 1.7% of one core. Source: /private/tmp/claude-501/-Users-peterkloss-Dev-ACMElabs-brain/9d9a0591-ec7c-4aba-9a43-100483f1193d/scratchpad/row63/out/ct1-tick-short.measure.json, checked 2026-12-01.
- The same with a transcript of 80 lines (149 rows in the scrollback): 1,354 bytes in 10 writes in 10 s, 1.5% of one core. The scrollback had 149 rows before and after. Source: /private/tmp/claude-501/-Users-peterkloss-Dev-ACMElabs-brain/9d9a0591-ec7c-4aba-9a43-100483f1193d/scratchpad/row63/out/ct1-tick-long.measure.json, checked 2026-12-01.
- Each write started with `ESC[?2026h` and ended with `ESC[?2026l` (synchronized output). Between them it hid the cursor, moved it with relative moves, and wrote only the digits that changed, with their colors. The 10 writes held no `ESC[2J`, no `ESC[3J` and no erase of a line. Source: /private/tmp/claude-501/-Users-peterkloss-Dev-ACMElabs-brain/9d9a0591-ec7c-4aba-9a43-100483f1193d/scratchpad/row63/out/ct1-tick-long.raw.txt, checked 2026-12-01.
- At 200 by 12 with a transcript of 40 lines: 1,684 bytes in 9 writes in 8 s, and the scrollback had 88 rows before and after. Source: /private/tmp/claude-501/-Users-peterkloss-Dev-ACMElabs-brain/9d9a0591-ec7c-4aba-9a43-100483f1193d/scratchpad/row63/out/ct2-tick-low.measure.json, checked 2026-12-01.
- At 200 by 12 with a draft of 9 lines in the prompt box: `maxRows` stayed 5 and the 4-row tree stayed whole. The first lines of the draft moved into the scrollback. The repaint wrote 1,084 bytes in 8 writes in 8 s, and the scrollback had 95 rows before and after. Source: /private/tmp/claude-501/-Users-peterkloss-Dev-ACMElabs-brain/9d9a0591-ec7c-4aba-9a43-100483f1193d/scratchpad/row63/out/ct2-tick-draft9.measure.json, checked 2026-12-01.
- Fullscreen rendering, 200 by 24, the same tree and timer: 1,840 bytes in 10 writes in 10 s, 2.0% of one core, with 10 synchronized output blocks and absolute cursor positions. Source: /private/tmp/claude-501/-Users-peterkloss-Dev-ACMElabs-brain/9d9a0591-ec7c-4aba-9a43-100483f1193d/scratchpad/row63/out/fn1-tick.measure.json, checked 2026-12-01.
- A tree that changed between 2 rows and 4 rows by itself each 3 seconds, at 200 by 20 with a transcript of 40 lines in the classic renderer: 3,935 bytes in 14 writes in 13 s, 3.9% of one core. The scrollback grew from 75 rows to 76, and the prompt box moved from row 12 to row 11. Source: /private/tmp/claude-501/-Users-peterkloss-Dev-ACMElabs-brain/9d9a0591-ec7c-4aba-9a43-100483f1193d/scratchpad/row63/out/ca1-alt.measure.json, checked 2026-12-01.
- After those changes the whole buffer held one start header, one prompt row, one hint line and one pill row. No old row of the tree stayed. Source: /private/tmp/claude-501/-Users-peterkloss-Dev-ACMElabs-brain/9d9a0591-ec7c-4aba-9a43-100483f1193d/scratchpad/row63/out/ca1-dump-end.txt, checked 2026-12-01.
- In a low classic terminal the probe's own command left rows in the scrollback: at 200 by 8 the buffer held the text of each `/r63` command and three spinner rows. The cause is the command, not the tree. Source: /private/tmp/claude-501/-Users-peterkloss-Dev-ACMElabs-brain/9d9a0591-ec7c-4aba-9a43-100483f1193d/scratchpad/row63/out/c8-dump-end.txt, checked 2026-12-01.

Part 3, a notification:

- With no tree, a `$.ui.toast` with `place: 'bar'` stood at the right end of the hint line in the classic renderer. Source: /private/tmp/claude-501/-Users-peterkloss-Dev-ACMElabs-brain/9d9a0591-ec7c-4aba-9a43-100483f1193d/scratchpad/row63/out/cn1-02-200x30-toast=A_place=bar.txt, checked 2026-12-01.
- With no tree, a toast with no `place` stood at the same place, with `r63probe: ` before its text. Source: /private/tmp/claude-501/-Users-peterkloss-Dev-ACMElabs-brain/9d9a0591-ec7c-4aba-9a43-100483f1193d/scratchpad/row63/out/cn1-03-200x30-toast=B.txt, checked 2026-12-01.
- With a pill row of full width, the toast stood at the right end of a row of its own under the hint line. Source: /private/tmp/claude-501/-Users-peterkloss-Dev-ACMElabs-brain/9d9a0591-ec7c-4aba-9a43-100483f1193d/scratchpad/row63/out/cn1-04-200x30-toast=C_place=bar.txt, checked 2026-12-01.
- That row was gone 9 s later, and the hint line was the last row again. Source: /private/tmp/claude-501/-Users-peterkloss-Dev-ACMElabs-brain/9d9a0591-ec7c-4aba-9a43-100483f1193d/scratchpad/row63/out/cn1-05-200x30-after-C.txt, checked 2026-12-01.
- With one pill of 32 cells at the left end of the 2-row tree, the toast stood at the right end of the pill row. Source: /private/tmp/claude-501/-Users-peterkloss-Dev-ACMElabs-brain/9d9a0591-ec7c-4aba-9a43-100483f1193d/scratchpad/row63/out/cn1-07-200x30-toast=E_place=bar.txt, checked 2026-12-01.
- With the same pill in each pill row of the 4-row tree, the toast stood at the right end of the first pill row. Source: /private/tmp/claude-501/-Users-peterkloss-Dev-ACMElabs-brain/9d9a0591-ec7c-4aba-9a43-100483f1193d/scratchpad/row63/out/cn1-09-200x30-toast=G_place=bar.txt, checked 2026-12-01.
- A toast of 184 cells beside that pill moved to a row under the hint line. Source: /private/tmp/claude-501/-Users-peterkloss-Dev-ACMElabs-brain/9d9a0591-ec7c-4aba-9a43-100483f1193d/scratchpad/row63/out/cn1-10-200x30-toast=long_tw=170_place=bar.txt, checked 2026-12-01.
- `maxRows` stayed 5 in each toast run in the classic renderer. Source: /private/tmp/claude-501/-Users-peterkloss-Dev-ACMElabs-brain/9d9a0591-ec7c-4aba-9a43-100483f1193d/scratchpad/row63/log/events-cn1.json, checked 2026-12-01.
- The notification of Claude Code (`Switched to Manual because your organization's settings didn't load · Shift+Tab to switch`, in `#ffc107`) took the same places: the right end of the first pill row beside one pill, and a row under the hint line with a pill row of full width. Source: /private/tmp/claude-501/-Users-peterkloss-Dev-ACMElabs-brain/9d9a0591-ec7c-4aba-9a43-100483f1193d/scratchpad/row63/out/c50-05-200x50-sl=two_lay=left.txt, checked 2026-12-01.
- A `$.ui.status` text drew `⚠ r63probe: r63 status pinned` on a row between the prompt box and the tree in the classic renderer. Source: /private/tmp/claude-501/-Users-peterkloss-Dev-ACMElabs-brain/9d9a0591-ec7c-4aba-9a43-100483f1193d/scratchpad/row63/out/cn1-12-200x30-status=pinned.txt, checked 2026-12-01.
- In fullscreen rendering a toast with `place: 'bar'` and the notification of Claude Code stood at the right end of a row above the prompt box. A toast with no `place` was a box with the plugin name at the top right of the screen. The tree's rows did not change. Source: /private/tmp/claude-501/-Users-peterkloss-Dev-ACMElabs-brain/9d9a0591-ec7c-4aba-9a43-100483f1193d/scratchpad/row63/out/fn1-03-200x24-toast=D.txt, checked 2026-12-01.
- With `--verbose` the classic renderer showed `0 tokens` at the right end of the hint line with no tree, at the right end of the first pill row beside one pill, and on a row under the hint line with a pill row of full width. It stayed there. Source: /private/tmp/claude-501/-Users-peterkloss-Dev-ACMElabs-brain/9d9a0591-ec7c-4aba-9a43-100483f1193d/scratchpad/row63/out/cv1-03-200x24-sl=two.txt, checked 2026-12-01.

Screen reader mode:

- With `--ax-screen-reader`, `"tui": "fullscreen"` and `CLAUDE_CODE_NO_FLICKER=1`, `/tui` printed "Current renderer: classic", and the hook got `isFullscreen: false`, `maxRows: 5` and `columns: 196`. Source: /private/tmp/claude-501/-Users-peterkloss-Dev-ACMElabs-brain/9d9a0591-ec7c-4aba-9a43-100483f1193d/scratchpad/row63/out/cx1-04-200x24-_tui.txt, checked 2026-12-01.
- There the 4-row tree drew as 4 rows of flat text above the line `manual mode on`. Each cell had the default colors. The two pills of a row stood side by side with spaces between their parts, and the glyphs were on the screen as plain characters. Source: /private/tmp/claude-501/-Users-peterkloss-Dev-ACMElabs-brain/9d9a0591-ec7c-4aba-9a43-100483f1193d/scratchpad/row63/out/cx1-03-200x24-sl=four.cells.json, checked 2026-12-01.

## Follow-ups
- For IDEA-022#51: the facts for the decision are in the Answer. The tree needs no change to draw in the classic renderer. The open points for a "yes" are the notification row, verbose mode, screen reader mode and a look in Ghostty.
- For the spec: the terminal heights in the table of DEC-140 are true only for fullscreen rendering. The rule itself uses `maxRows`, so it also holds in the classic renderer.
- For the spec: the one-row layout fills the full width. In the classic renderer each notification then adds a row under the hint line, and the rows under the prompt box change their height for that time. A first pill row that leaves room at its right end takes the notification beside the pills.
- New question: what does the statusline show in screen reader mode? The tree there is flat text, and a screen reader reads each special glyph. The mod needs a way to know the mode, or a plain text form.
- New question: which renderer does a real first start have, with the setup screens? The answer says if a new user of Brain can see the classic renderer in the first session.
- A look by Peter in Ghostty at the tree in the classic renderer (`CLAUDE_CODE_NO_FLICKER=0 claude` for one session), with a long transcript and the scrollback scrolled up.
- RES-280 says that a session with no `tui` key had the fullscreen renderer. This record found the classic renderer at the first start. The line in RES-280 needs a check by its owner.
- Gap for the domain-modeling skill: the glossary has no word for the hint line, for the empty row, or for the two renderers ("classic renderer", "fullscreen rendering"). This record uses the words of the docs and of DEC-140.
- The test files are in the session scratchpad, which is a temporary folder: `/private/tmp/claude-501/-Users-peterkloss-Dev-ACMElabs-brain/9d9a0591-ec7c-4aba-9a43-100483f1193d/scratchpad/row63`. A copy into `/Users/peterkloss/Dev/ACMElabs/brain-statusline-scratch/` keeps the snapshots; this task did not change that folder.
- Side effects, files: only under the session scratchpad folder `row63/`. Nothing changed under `~/.claude`, `~/.config`, `~/Library/Fonts` or `/Users/peterkloss/Dev/ACMElabs/brain-statusline-scratch/`. `~/.claude/projects` has no folder for the test sessions. In the repo this record is the only file that changed.
- Side effects, network: `curl` fetched four docs pages from `code.claude.com`. `bun install` fetched `@xterm/headless` 5.5.0. Each test session contacted Anthropic with the dummy key: it fetched feature flags and the changelog, and it showed "Remote managed settings failed to load (authentication rejected (401))". Each new config folder also added the official plugin marketplace by itself. No session sent a prompt to a model.

## Next action
None.
