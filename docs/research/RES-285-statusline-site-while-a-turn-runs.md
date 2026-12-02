---
id: RES-285
status: resolved # in-progress | resolved
kind: task
from: IDEA-022#52 # a row (IDEA-NNN#NN, SPEC-NNN#NN), an idea or spec (IDEA-NNN, SPEC-NNN), or user
date: 2026-12-01
outcome: answered
---
# RES-285: The StatusLine site while a turn runs

## Question
What does the `StatusLine` render site of Claude Code give a mod while a turn runs, with a task list on the screen and with a notice on the screen: the values of `props.maxRows`, `props.isWorking` and `props.columns`, how often the `ui.render` hook runs, and which rows of the mod's tree show on the screen?

## Answer
The completion condition was the sufficient answer of the brief, in four parts. (1) In fullscreen rendering at a terminal of 200 by 50 and of 200 by 24: `maxRows`, `isWorking` and the rows of a 4-row tree on the screen, in each state: idle; while a turn runs; with a task list on the screen; with a notice on the screen; with a screen snapshot for each state. (2) Does the hook run again when `maxRows` changes at the start and at the end of each state, and after how many milliseconds? (3) Does the tree keep its rows, flicker or move while the state changes? (4) What could not be made to appear with no model, with the exact test that needs a real model turn, marked UNVERIFIED.

The work is complete. Each of the four parts has an answer. 11 test sessions ran on Claude Code 2.1.334 in fullscreen rendering, with a throwaway mod. The mod answered each turn itself, and no model answered. This record does not choose a layout rule.

Short answer:

- `maxRows` follows the terminal height only. A turn, a task list and a notice did not change it. It was 5 at 200 by 50 and at 200 by 24 in each state.
- `isWorking` was true from the start of a turn to its end. It was also true for about 10 ms while a slash command ran.
- `columns` was 196 in each state.
- The hook ran again only when a prop changed: at the start and the end of a turn, at the start and the end of a slash command, and after a resize that changed `maxRows`. It did not run when a notice or the task list came or went.
- A task list that is open while the session is idle takes rows from the statusline. Claude Code then shows fewer rows of the tree than `maxRows`. It does not run the hook and it does not change `maxRows`. At 200 by 24 with three tasks, the screen showed rows 1 and 2 of the 4-row tree.
- While a turn runs, the task list is under the spinner. It took no row from the statusline.
- A notice has its own row above the prompt box. It took no row from the statusline at any height.
- So the mod gets no signal when the open task list cuts its rows. With the rule of DEC-140 it draws the two-row layout for `maxRows` 5, and the screen shows the first pill row and its empty row.

### Part 1: the values and the rows in each state

The tree had 4 rows with a mark in each row: pill row, empty row, pill row, empty row. The first row printed the props of the hook run that drew it.

| State | 200 by 50: `maxRows`, `isWorking`, rows of the tree on the screen | 200 by 24: `maxRows`, `isWorking`, rows of the tree on the screen |
|---|---|---|
| Idle | 5, false, 4 rows (screen rows 45 to 48) | 5, false, 4 rows (screen rows 19 to 22) |
| A turn runs (the spinner shows) | 5, true, 4 rows | 5, true, 4 rows |
| A turn runs, task list under the spinner | 5, true, 4 rows | 5, true, 4 rows |
| Idle, task list open (3 tasks) | 5, false, 4 rows | 5, false, **2 rows** (screen rows 21 and 22) |
| Idle, task list hidden with Ctrl+T | 5, false, 4 rows | 5, false, 4 rows |
| Notice, idle | 5, false, 4 rows | 5, false, 4 rows |
| Notice while a turn runs | 5, true, 4 rows | 5, true, 4 rows |
| Notice and open task list, idle | 5, false, 4 rows | 5, false, 2 rows |
| Notice while a turn runs, with a task list | 5, true, 4 rows | 5, true, 4 rows |

`columns` was 196 in each row of the table. The hint line was on the last screen row in each state.

Snapshots at 200 by 50 (the last screen rows; long rows are cut, and `[...]` stands for spaces):

```
Idle
42| ────────────────────────────────────────────────────────────
43| ❯
44| ────────────────────────────────────────────────────────────
45|   SL-R1 pills-left n=5 maxRows=5 isWorking=false columns=196
46|   SL-R2 (empty row)
47|   SL-R3 pills-right
48|   SL-R4 (empty row)
49|   ⏸ manual mode on · ? for shortcuts

A turn runs
40| ✻ Simmering…
41|
42| ────────────────────────────────────────────────────────────
43| ❯
44| ────────────────────────────────────────────────────────────
45|   SL-R1 pills-left n=2 maxRows=5 isWorking=true columns=196
46|   SL-R2 (empty row)
47|   SL-R3 pills-right
48|   SL-R4 (empty row)
49|   ⏸ manual mode on · esc to interrupt

A turn runs, task list under the spinner
37| · Doing task one… (9s · ↓ 77 tokens)
38|   ⎿  ◼ Task one
39|      ◻ Task two
40|      ◻ Task three
41|
42| ────────────────────────────────────────────────────────────
43| ❯
44| ────────────────────────────────────────────────────────────
45|   SL-R1 pills-left n=16 maxRows=5 isWorking=true columns=196
46|   SL-R2 (empty row)
47|   SL-R3 pills-right
48|   SL-R4 (empty row)
49|   ⏸ manual mode on · esc to interrupt · ctrl+t to hide tasks

Idle, task list open
37|   0/3 tasks done · 1 in progress
38|   ◼ Task one
39|   ◻ Task two
40|   ◻ Task three
41|
42| ────────────────────────────────────────────────────────────
43| ❯
44| ────────────────────────────────────────────────────────────
45|   SL-R1 pills-left n=17 maxRows=5 isWorking=false columns=196
46|   SL-R2 (empty row)
47|   SL-R3 pills-right
48|   SL-R4 (empty row)
49|   ⏸ manual mode on · ctrl+t to hide tasks

Notice while a turn runs
39| ✻ Wibbling…
40|   ⎿  Tip: Start small, ask Claude for a plan, and check its edits
41|  [...] NOTICE TWO in a turn
42| ────────────────────────────────────────────────────────────
43| ❯
44| ────────────────────────────────────────────────────────────
45|   SL-R1 pills-left n=8 maxRows=5 isWorking=true columns=196
46|   SL-R2 (empty row)
47|   SL-R3 pills-right
48|   SL-R4 (empty row)
49|   ⏸ manual mode on · esc to interrupt
```

Snapshots at 200 by 24:

```
Idle
16| ────────────────────────────────────────────────────────────
17| ❯
18| ────────────────────────────────────────────────────────────
19|   SL-R1 pills-left n=5 maxRows=5 isWorking=false columns=196
20|   SL-R2 (empty row)
21|   SL-R3 pills-right
22|   SL-R4 (empty row)
23|   ⏸ manual mode on · ? for shortcuts

A turn runs
14| ✻ Churning…
15|
16| ────────────────────────────────────────────────────────────
17| ❯
18| ────────────────────────────────────────────────────────────
19|   SL-R1 pills-left n=2 maxRows=5 isWorking=true columns=196
20|   SL-R2 (empty row)
21|   SL-R3 pills-right
22|   SL-R4 (empty row)
23|   ⏸ manual mode on · esc to interrupt

A turn runs, task list under the spinner
11| · Doing task one… (9s · ↓ 77 tokens)
12|   ⎿  ◼ Task one
13|      ◻ Task two
14|      ◻ Task three
15|
16| ────────────────────────────────────────────────────────────
17| ❯
18| ────────────────────────────────────────────────────────────
19|   SL-R1 pills-left n=16 maxRows=5 isWorking=true columns=196
20|   SL-R2 (empty row)
21|   SL-R3 pills-right
22|   SL-R4 (empty row)
23|   ⏸ manual mode on · esc to interrupt · ctrl+t to hide tasks

Idle, task list open: the screen shows 2 rows of the tree, and row 1 still says maxRows=5
13|   0/3 tasks done · 1 in progress
14|   ◼ Task one
15|   ◻ Task two
16|   ◻ Task three
17|
18| ────────────────────────────────────────────────────────────
19| ❯
20| ────────────────────────────────────────────────────────────
21|   SL-R1 pills-left n=17 maxRows=5 isWorking=false columns=196
22|   SL-R2 (empty row)
23|   ⏸ manual mode on · ctrl+t to hide tasks

Notice, idle
14| ✻ Worked for 6s · done 6:19 PM
15|  [...] NOTICE ONE from the mod
16| ────────────────────────────────────────────────────────────
17| ❯
18| ────────────────────────────────────────────────────────────
19|   SL-R1 pills-left n=5 maxRows=5 isWorking=false columns=196
20|   SL-R2 (empty row)
21|   SL-R3 pills-right
22|   SL-R4 (empty row)
23|   ⏸ manual mode on · ? for shortcuts

Notice while a turn runs
13| ✻ Wibbling…
14|   ⎿  Tip: New to Claude Code? Run /powerup for a quick interactive tutorial
15|  [...] NOTICE TWO in a turn
16| ────────────────────────────────────────────────────────────
17| ❯
18| ────────────────────────────────────────────────────────────
19|   SL-R1 pills-left n=8 maxRows=5 isWorking=true columns=196
20|   SL-R2 (empty row)
21|   SL-R3 pills-right
22|   SL-R4 (empty row)
23|   ⏸ manual mode on · esc to interrupt
```

How each state was made with no model:

- A turn: the mod answered each `turn.step` itself after a wait. For a long turn its answer called the mod's own tool, which waited 9 seconds each time.
- A task list: the mod's turn answer called `TaskCreate` and `TaskUpdate`. Claude Code ran these tools.
- A notice: the mod called `$.ui.toast(text, { place: 'bar' })`. Claude Code also showed a notice of its own in the same row at the start of each session.

Other states that the tests made, each with `maxRows` and the rows of the tree as in the idle state:

- The line of `$.ui.status`. It took one row between the prompt box and the tree, and the prompt box moved up one row.
- A toast with no `place`. It was a box at the top right corner of the screen.
- The notice of Claude Code "Switched to Manual because your organization's settings didn't load · Shift+Tab to switch", in the notice row.
- "Press Ctrl-C again to exit". It took the place of the text of the hint line.
- A prompt that waits while a turn runs. It showed above the spinner with "Queued · ctrl+enter to send now".
- A background shell command. The hint line showed "1 shell · ↓ to manage".

One state took the statusline off the screen: a permission dialog. This was an accident of one run, not a planned test. The dialog took the place of the prompt box, the tree and the hint line. The hook did not run while the dialog was open.

The rows at each terminal height, measured with a tree of 7 rows:

| Terminal height | Rows of the tree on the screen, and `maxRows` |
|---|---|
| 24 and more | 5 |
| 22 to 23 | 4 |
| 20 to 21 | 3 |
| 18 to 19 | 2 |
| 16 to 17 | 1 |
| 15 and less | 0 |

This table is the table of RES-279 for the idle state. It held with no change in each of these states: a turn runs; a turn runs with a task list of 3 tasks or of 7 tasks under the spinner; a notice, idle and while a turn runs; the line of `$.ui.status`; a background shell command.

With an open task list in an idle session, the screen showed fewer rows. `maxRows` stayed at the value of the table above:

| Terminal height | `maxRows` | 1 task (list of 2 rows) | 2 tasks (3 rows) | 3 tasks (4 rows) | 7 tasks (7 rows) |
|---|---|---|---|---|---|
| 36 and more | 5 | not measured | not measured | 5 | 5 |
| 35 | 5 | not measured | not measured | not measured | 4 |
| 34 | 5 | not measured | not measured | not measured | 4 |
| 33 | 5 | not measured | not measured | not measured | 3 |
| 32 | 5 | not measured | not measured | 5 | 3 |
| 31 | 5 | not measured | not measured | 5 | 2 |
| 30 | 5 | 5 | 5 | 5 | 2 |
| 29 | 5 | not measured | not measured | 4 | 1 |
| 28 | 5 | 5 | 5 | 4 | 1 |
| 27 | 5 | 5 | 4 | 3 | 0 |
| 26 | 5 | 5 | 4 | 3 | 0 |
| 25 | 5 | 4 | 3 | 2 | 0 |
| 24 | 5 | 4 | 3 | 2 | 0 |
| 23 | 4 | 3 | 2 | 1 | 0 |
| 22 | 4 | 3 | 2 | 1 | 0 |
| 21 | 3 | 2 | 1 | 0 | not measured |
| 20 | 3 | 2 | 1 | 0 | not measured |

The task list has one head row and one row for each task. It shows 5 tasks at most, and then one row "… +2 tasks (open)". The agent's reading of the table, not a documented rule: rows on the screen = `floor((height - 14) / 2)`, less the rows of the task list, plus 1, held between 0 and 5. Each measured cell of the table agrees with it. A 4-row tree shows the smaller of 4 and that number.

### Part 2: when the hook runs again, and after how long

`maxRows` did not change at the start or at the end of any state. So no run of the hook came from a change of `maxRows` in a state. It changed only after a resize.

| Cause | Does the hook run again? | Time from the cause to the hook run | Time from the hook run to the new row on the screen |
|---|---|---|---|
| Start of a turn (`isWorking` becomes true) | Yes | 8 to 30 ms after `turn.start`, median 13 ms (21 turns) | 17 to 37 ms, median 30 ms |
| End of a turn (`isWorking` becomes false) | Yes | 6 to 47 ms after `turn.complete`, median 9 ms (22 turns) | 17 to 44 ms, median 29 ms |
| A slash command | Yes, two times: `isWorking` true, then false about 10 ms later | 5 to 12 ms after the command started | not measured apart |
| A resize that changes `maxRows`, idle or while a turn runs | Yes | 4 to 12 ms, median 6 ms (15 resizes) | 17 to 41 ms, median 27 ms |
| A resize that keeps `maxRows` | No | | |
| A notice comes or goes | No | | |
| The task list comes, goes, or is toggled with Ctrl+T | No | | |
| The line of `$.ui.status`, a toast, a queued prompt, a background shell command | No | | |
| A permission dialog opens | No. The hook also did not run when the mod asked for a redraw each 500 ms | | |

- The Enter key to `turn.start` took 7 to 42 ms, median 12 ms (18 turns).
- The test tool read the screen each 25 ms. So a time "to the screen" can be up to 25 ms too long.
- The hook did not run on a clock. In a session of 120 seconds with 5 turns and 7 slash commands it ran 25 times: one time at the start, two times for each turn, and two times for each slash command.
- For the one turn that a notification of a background shell command started, the hook ran 5 ms before the `turn.start` hook.

### Part 3: does the tree keep its rows, flicker or move?

- At 200 by 50 the tree did not move and did not flicker. It was on screen rows 45 to 48 in each frame from its first draw to the end of the session: 5 turns, 4 notices, the task list, and Ctrl+T two times.
- At 200 by 24 the tree was on screen rows 19 to 22 in each state but one. With the open task list of an idle session it was on rows 21 and 22: the prompt box moved down 2 rows, and rows 3 and 4 of the tree were cut.
- With open tasks at 200 by 24, the tree changed between 4 rows and 2 rows at each start and each end of a turn. It had 4 rows about 30 ms after `turn.start`. It had 2 rows about 20 ms after `turn.complete`.
- Ctrl+T changed the tree between 2 rows and 4 rows in 8 to 25 ms.
- A slash command with the open task list showed 4 rows for one frame (26 ms), then 2 rows again.
- About 1.1 seconds after a turn that completed the last task, the task list went away and the tree had 4 rows again.
- When the cut changed, the screen first showed the last answer with the new cut. The new answer came one frame later (about 26 ms). The row count on the screen was right in the first frame.
- After a resize, the tree was one row too high or too low, or absent, for one frame (about 26 ms).
- At the start of a session the first frame had no tree. The tree came 55 ms later, and the prompt box moved up 4 rows.
- No frame showed an empty row inside the tree, and no frame showed the tree without the hint line.

### Part 4: what the tests could not make

- UNVERIFIED: that a turn with a real model answer gives the same values. The mod's own answer has no thinking and no stream from the API. Exact test: one session on a login, with Peter's approval, with `--strict-mcp-config`, `promptSuggestionEnabled: false`, the probe mod and its tree `m7`, at 200 by 24. Send the one prompt `Reply with the word OK.` Read `maxRows` and `isWorking` of each hook run in the events file, and the places of the tree in the moves file.
- UNVERIFIED: which notice "needs the rows". The type file says that `maxRows` "is cut lower while a task list or a notice needs the rows". No notice in the tests changed `maxRows` or the rows. The tests did not make these notices: the context-low warning, a rate limit warning, an auto-update notice, an MCP server error. A failing MCP server in a test session gave no notice on the screen. Exact test: the session of the first point, with a conversation that is near the start of auto-compact, so that the context-low warning shows.
- UNVERIFIED: that Peter's sessions have a task list at all. The docs say that the task tools are on by default only on Opus 4.7, Sonnet 4.6, Haiku 4.5 and earlier models. The test sessions set `CLAUDE_CODE_ENABLE_TODO_TOOLS=1`. With no task tools the task list stays empty, and the cut of this record does not occur. Exact test: in one of Peter's sessions on his usual model, ask for a task list of three tasks and look for the list above the prompt box.
- UNVERIFIED: a dialog that a model's tool call opens, the dialog of AskUserQuestion, and the plan approval dialog. The tests saw one permission dialog, for the mod's own tool, by accident. Exact test, with no model: the mod's turn answer calls `Bash` with `echo hi` and the settings have no allow rule; take a snapshot at 200 by 50 and at 200 by 24 while the dialog is open; then press Esc.
- UNVERIFIED: the rows with a subagent that runs (the hint line names `← for agents`), and while auto-compact runs.
- The classic renderer is out of scope (IDEA-022#51).
- The terminal was an emulator (`@xterm/headless`). The tests prove the cells of each frame, not what Ghostty paints between two frames.

Contrary evidence:

- The type file says of `maxRows`: "In fullscreen it is cut lower while a task list or a notice needs the rows". In the tests the prop `maxRows` was not lower in these states. Only the rows on the screen were fewer, and only with the open task list of an idle session.
- DEC-140 says under Consequences: "Claude Code permits fewer rows while a task list or a notice needs them … The same rule applies then." The mod cannot apply the rule then, because `maxRows` does not change and the hook does not run.

## Findings

What the type file and the docs say:

- The type file names its writer in line 1: "Written by Claude Code 2.1.334". Source: /Users/peterkloss/Dev/ACMElabs/brain-statusline-scratch/session-2/res282/mod/.claude-plugin/types/claude-code/index.d.ts:1, checked 2026-12-01.
- `isWorking`: "True while a model turn is running. Read-only". Source: /Users/peterkloss/Dev/ACMElabs/brain-statusline-scratch/session-2/res282/mod/.claude-plugin/types/claude-code/index.d.ts:15398, checked 2026-12-01.
- `maxRows`: "The rows an answer is cut at: five at most, fewer where more would push the hint line off the screen, none where no row is to spare. Read-only. In fullscreen it is cut lower while a task list or a notice needs the rows. The command's output passed on unchanged is not cut". Source: /Users/peterkloss/Dev/ACMElabs/brain-statusline-scratch/session-2/res282/mod/.claude-plugin/types/claude-code/index.d.ts:15402, checked 2026-12-01.
- `columns`: "The columns of the footer's row, the setting's padding among them". Source: /Users/peterkloss/Dev/ACMElabs/brain-statusline-scratch/session-2/res282/mod/.claude-plugin/types/claude-code/index.d.ts:15410, checked 2026-12-01.
- The site: "Until a new answer lands the last keeps its rows, across a dialog too". Source: /Users/peterkloss/Dev/ACMElabs/brain-statusline-scratch/session-2/res282/mod/.claude-plugin/types/claude-code/index.d.ts:15374, checked 2026-12-01.
- `ui.render`: "Fires when the engine is about to draw a component: once per input value (props, viewport width), plugin load or `$.ui.invalidate("ui.render")`. A repaint reuses the answer; a clock invalidates". Source: /Users/peterkloss/Dev/ACMElabs/brain-statusline-scratch/session-2/res282/mod/.claude-plugin/types/claude-code/index.d.ts:5753, checked 2026-12-01.
- `ui.render`: "On the terminal the screen waits a moment for a new row's first answer, and past that the row is blank until it lands". Source: /Users/peterkloss/Dev/ACMElabs/brain-statusline-scratch/session-2/res282/mod/.claude-plugin/types/claude-code/index.d.ts:5762, checked 2026-12-01.
- `turn.step`: "An answer without `next` sends no request". Source: /Users/peterkloss/Dev/ACMElabs/brain-statusline-scratch/session-2/res282/mod/.claude-plugin/types/claude-code/index.d.ts:6785, checked 2026-12-01.
- The budget of a hook is `ms: 10_000`: "A hook's budget per dispatch, from its call to its return". Source: /Users/peterkloss/Dev/ACMElabs/brain-statusline-scratch/session-2/res282/mod/.claude-plugin/types/claude-code/index.d.ts:7703, checked 2026-12-01.
- A toast with `place: 'bar'` is "always one line on the notification bar by the prompt, never a box on the floating stack". Source: /Users/peterkloss/Dev/ACMElabs/brain-statusline-scratch/session-2/res282/mod/.claude-plugin/types/claude-code/index.d.ts:20306, checked 2026-12-01.
- `$.ui.status`: "Pins `text` as this plugin's status line under the prompt, beside the engine's own pinned notices, until the next call replaces it". Source: /Users/peterkloss/Dev/ACMElabs/brain-statusline-scratch/session-2/res282/mod/.claude-plugin/types/claude-code/index.d.ts:3256, checked 2026-12-01.
- The docs: "Outside fullscreen rendering, Claude Code shows notifications on the same row as your status line. In fullscreen rendering, Claude Code gives notifications a row of their own". Source: https://code.claude.com/docs/en/statusline.md#notifications-share-the-status-line-row, checked 2026-12-01.
- The mods reference of the docs does not name `StatusLine`, `maxRows` or `isWorking`. Source: https://code.claude.com/docs/en/plugins/mods/reference.md, checked 2026-12-01.
- The docs: "The task-tracking tools, `TaskCreate`, `TaskGet`, `TaskUpdate`, `TaskList`, and `TodoWrite`, are available by default only on Opus 4.7, Sonnet 4.6, Haiku 4.5, and earlier models", and `CLAUDE_CODE_ENABLE_TODO_TOOLS=1` gives them on every model. Source: https://code.claude.com/docs/en/tools-reference.md#task-tool-availability, checked 2026-12-01.
- The docs: Ctrl+T toggles the task list view, and "The display shows up to five tasks at a time". Source: https://code.claude.com/docs/en/interactive-mode.md#task-list, checked 2026-12-01.
- The docs: `CLAUDE_CODE_DISABLE_TERMINAL_TITLE` set to `1` "also skips the background small/fast-model request that generates a session title". Source: https://code.claude.com/docs/en/env-vars.md, checked 2026-12-01.

The method:

- `claude --version` gave `2.1.334 (Claude Code)` and `bun --version` gave `1.4.4`. Source: local commands, checked 2026-12-01.
- A Bun tool started `claude --plugin-dir <mod> --model haiku` in a pseudo-terminal, fed the output to `@xterm/headless` 5.5.0, and read the screen each 25 ms. It kept each changed frame with its time. Each session had a new throwaway `CLAUDE_CONFIG_DIR`, a dummy `ANTHROPIC_API_KEY`, `"tui": "fullscreen"`, `CLAUDE_CODE_NO_FLICKER=1`, `promptSuggestionEnabled: false`, and no `!` command. Source: /private/tmp/claude-501/-Users-peterkloss-Dev-ACMElabs-brain/9d9a0591-ec7c-4aba-9a43-100483f1193d/scratchpad/row52/harness/run.ts and /private/tmp/claude-501/-Users-peterkloss-Dev-ACMElabs-brain/9d9a0591-ec7c-4aba-9a43-100483f1193d/scratchpad/row52/mkcfg.ts, checked 2026-12-01.
- The mod `slp52` passed `claude plugin validate` before each session ("Validation passed with warnings"). Its `StatusLine` hook wrote each run with the time and the props, and drew a tree of 4 marked rows or of 7 marked rows. Its `turn.step` hook answered each model request from a script file and never called `next`. Source: /private/tmp/claude-501/-Users-peterkloss-Dev-ACMElabs-brain/9d9a0591-ec7c-4aba-9a43-100483f1193d/scratchpad/row52/mod/hooks/mod.tsx, checked 2026-12-01.
- No model answered in any session. Each turn end in the debug logs has `usage in=0 out=0 cost=$0.0000 api=0ms`, and each step has "slp52 (user) answered turn.step without next()". Source: /private/tmp/claude-501/-Users-peterkloss-Dev-ACMElabs-brain/9d9a0591-ec7c-4aba-9a43-100483f1193d/scratchpad/row52/out/c24-debug.log, checked 2026-12-01.
- 11 sessions ran: a1, b50, c50, c24, d1, d2, e1, g1, t1, h1 and m1. The plans are the files `plan-a1.json`, `plan-b.json`, `plan-d.json`, `plan-e.json`, `plan-g.json`, `plan-t.json`, `plan-h.json` and `plan-m.json`. Source: /private/tmp/claude-501/-Users-peterkloss-Dev-ACMElabs-brain/9d9a0591-ec7c-4aba-9a43-100483f1193d/scratchpad/row52/plan-b.json, checked 2026-12-01.
- A session on Haiku 5.5 had no task tools: "No such tool available: TaskCreate. TaskCreate is disabled for this session". With `CLAUDE_CODE_ENABLE_TODO_TOOLS=1` the tool list had `TaskCreate`, `TaskGet`, `TaskList`, `TaskStop` and `TaskUpdate`. Source: /private/tmp/claude-501/-Users-peterkloss-Dev-ACMElabs-brain/9d9a0591-ec7c-4aba-9a43-100483f1193d/scratchpad/row52/out/b50-snap-14-tasks-turn-list.txt and /private/tmp/claude-501/-Users-peterkloss-Dev-ACMElabs-brain/9d9a0591-ec7c-4aba-9a43-100483f1193d/scratchpad/row52/out/c50-timeline.txt, checked 2026-12-01.
- A hook on `tool.call` or on `tool.run` for the mod's own tool stopped after 10 seconds: "tool.run hook skipped: ran past its 10s budget". So a long turn was a chain of calls of 9 seconds. Source: /private/tmp/claude-501/-Users-peterkloss-Dev-ACMElabs-brain/9d9a0591-ec7c-4aba-9a43-100483f1193d/scratchpad/row52/out/e1-debug.log:584, checked 2026-12-01.

Part 1, at 200 by 50:

- `maxRows` was 5 and `columns` was 196 in each of the 25 hook runs of the session. `isWorking` was true in the run at each turn start and false in the run at each turn end. Source: /private/tmp/claude-501/-Users-peterkloss-Dev-ACMElabs-brain/9d9a0591-ec7c-4aba-9a43-100483f1193d/scratchpad/row52/out/c50-timeline.txt, checked 2026-12-01.
- Idle: 4 rows of the tree on screen rows 45 to 48, and the hint line on row 49. Source: /private/tmp/claude-501/-Users-peterkloss-Dev-ACMElabs-brain/9d9a0591-ec7c-4aba-9a43-100483f1193d/scratchpad/row52/out/c50-snap-05-notice-idle-gone.txt, checked 2026-12-01.
- A turn runs: the spinner on row 40, the tree on rows 45 to 48 with `isWorking=true`, and "esc to interrupt" in the hint line. Source: /private/tmp/claude-501/-Users-peterkloss-Dev-ACMElabs-brain/9d9a0591-ec7c-4aba-9a43-100483f1193d/scratchpad/row52/out/c50-snap-02-turn-runs.txt, checked 2026-12-01.
- A turn runs with tasks: the three tasks were under the spinner on rows 38 to 40, and the tree had 4 rows. Source: /private/tmp/claude-501/-Users-peterkloss-Dev-ACMElabs-brain/9d9a0591-ec7c-4aba-9a43-100483f1193d/scratchpad/row52/out/c50-snap-15-tasks-turn-in-progress.txt, checked 2026-12-01.
- Idle with the open task list: "0/3 tasks done · 1 in progress" and three tasks on rows 37 to 40, and the tree had 4 rows. Source: /private/tmp/claude-501/-Users-peterkloss-Dev-ACMElabs-brain/9d9a0591-ec7c-4aba-9a43-100483f1193d/scratchpad/row52/out/c50-snap-16-tasks-after-turn.txt, checked 2026-12-01.
- The mod's notice was on row 41, the row above the prompt box, at the right end. The tree had 4 rows, idle and while a turn ran. Source: /private/tmp/claude-501/-Users-peterkloss-Dev-ACMElabs-brain/9d9a0591-ec7c-4aba-9a43-100483f1193d/scratchpad/row52/out/c50-snap-04-notice-idle.txt and /private/tmp/claude-501/-Users-peterkloss-Dev-ACMElabs-brain/9d9a0591-ec7c-4aba-9a43-100483f1193d/scratchpad/row52/out/c50-snap-07-notice-in-turn.txt, checked 2026-12-01.
- The line of `$.ui.status` showed as "⚠ slp52: STATUS LINE of the mod" on row 44, between the prompt box and the tree. A toast with no `place` was a box on rows 1 to 3 at the right. Source: /private/tmp/claude-501/-Users-peterkloss-Dev-ACMElabs-brain/9d9a0591-ec7c-4aba-9a43-100483f1193d/scratchpad/row52/out/c50-snap-10-status-idle.txt and /private/tmp/claude-501/-Users-peterkloss-Dev-ACMElabs-brain/9d9a0591-ec7c-4aba-9a43-100483f1193d/scratchpad/row52/out/c50-snap-12-float-toast.txt, checked 2026-12-01.

Part 1, at 200 by 24:

- `maxRows` was 5 and `columns` was 196 in each of the 25 hook runs of the session. Source: /private/tmp/claude-501/-Users-peterkloss-Dev-ACMElabs-brain/9d9a0591-ec7c-4aba-9a43-100483f1193d/scratchpad/row52/out/c24-timeline.txt, checked 2026-12-01.
- Idle: 4 rows of the tree on screen rows 19 to 22, and the hint line on row 23. Source: /private/tmp/claude-501/-Users-peterkloss-Dev-ACMElabs-brain/9d9a0591-ec7c-4aba-9a43-100483f1193d/scratchpad/row52/out/c24-snap-05-notice-idle-gone.txt, checked 2026-12-01.
- A turn runs: 4 rows with `isWorking=true`. Source: /private/tmp/claude-501/-Users-peterkloss-Dev-ACMElabs-brain/9d9a0591-ec7c-4aba-9a43-100483f1193d/scratchpad/row52/out/c24-snap-02-turn-runs.txt, checked 2026-12-01.
- A turn runs with tasks under the spinner: 4 rows. Source: /private/tmp/claude-501/-Users-peterkloss-Dev-ACMElabs-brain/9d9a0591-ec7c-4aba-9a43-100483f1193d/scratchpad/row52/out/c24-snap-15-tasks-turn-in-progress.txt, checked 2026-12-01.
- Idle with the open task list: the tree had rows 1 and 2 only, on screen rows 21 and 22. Row 1 still printed `n=17 maxRows=5`: the hook did not run again. Source: /private/tmp/claude-501/-Users-peterkloss-Dev-ACMElabs-brain/9d9a0591-ec7c-4aba-9a43-100483f1193d/scratchpad/row52/out/c24-snap-16-tasks-after-turn.txt, checked 2026-12-01.
- After Ctrl+T hid the task list, the tree had 4 rows again, and the hint line said "ctrl+t to show tasks". Source: /private/tmp/claude-501/-Users-peterkloss-Dev-ACMElabs-brain/9d9a0591-ec7c-4aba-9a43-100483f1193d/scratchpad/row52/out/c24-snap-16b-tasks-idle-ctrl-t-1.txt, checked 2026-12-01.
- A hook run while the task list was open still got `maxRows` 5: run 19 printed `n=19 maxRows=5` and the screen showed 2 rows. Source: /private/tmp/claude-501/-Users-peterkloss-Dev-ACMElabs-brain/9d9a0591-ec7c-4aba-9a43-100483f1193d/scratchpad/row52/out/c24-snap-17-tasks-idle-notice.txt, checked 2026-12-01.
- A notice, idle and while a turn ran: 4 rows, with the notice on row 15. Source: /private/tmp/claude-501/-Users-peterkloss-Dev-ACMElabs-brain/9d9a0591-ec7c-4aba-9a43-100483f1193d/scratchpad/row52/out/c24-snap-04-notice-idle.txt and /private/tmp/claude-501/-Users-peterkloss-Dev-ACMElabs-brain/9d9a0591-ec7c-4aba-9a43-100483f1193d/scratchpad/row52/out/c24-snap-07-notice-in-turn.txt, checked 2026-12-01.
- Claude Code's own notice "Switched to Manual because your organization's settings didn't load · Shift+Tab to switch" was on the notice row from 1.5 to 9.5 seconds after the first snapshot, and the tree had 4 rows. Source: /private/tmp/claude-501/-Users-peterkloss-Dev-ACMElabs-brain/9d9a0591-ec7c-4aba-9a43-100483f1193d/scratchpad/row52/out/c24-snap-01-idle.txt, checked 2026-12-01.

The heights:

- Idle, tree of 7 rows: 5 rows at height 40 to 24, 4 at 23 and 22, 3 at 21 and 20, 2 at 19 and 18, 1 at 17 and 16, 0 at 15 and 14. `maxRows` was the same number. Source: /private/tmp/claude-501/-Users-peterkloss-Dev-ACMElabs-brain/9d9a0591-ec7c-4aba-9a43-100483f1193d/scratchpad/row52/out/d2-sweep.txt, checked 2026-12-01.
- While a turn ran: the same rows and the same `maxRows` at each height from 26 to 14, with `isWorking=true`. Source: /private/tmp/claude-501/-Users-peterkloss-Dev-ACMElabs-brain/9d9a0591-ec7c-4aba-9a43-100483f1193d/scratchpad/row52/out/g1-sweep.txt, rows B-turn, checked 2026-12-01.
- While a turn ran with 3 tasks under the spinner: the same rows at each height from 26 to 14. With 7 tasks: the same rows at height 50, 30, 28, 26 to 18 and 16. At low heights Claude Code cut the task rows under the spinner, not the tree. Source: /private/tmp/claude-501/-Users-peterkloss-Dev-ACMElabs-brain/9d9a0591-ec7c-4aba-9a43-100483f1193d/scratchpad/row52/out/g1-sweep.txt, rows C-turn-tasks and J-turn-7tasks, checked 2026-12-01.
- A notice while a turn ran: 5 rows at height 24 and at 50, 3 rows at height 20, with and with no task list. Source: /private/tmp/claude-501/-Users-peterkloss-Dev-ACMElabs-brain/9d9a0591-ec7c-4aba-9a43-100483f1193d/scratchpad/row52/out/g1-sweep.txt, rows B2 and C2, checked 2026-12-01.
- A notice, idle: the same rows as the idle state at each height from 50 to 14. Source: /private/tmp/claude-501/-Users-peterkloss-Dev-ACMElabs-brain/9d9a0591-ec7c-4aba-9a43-100483f1193d/scratchpad/row52/out/d2-sweep.txt, rows F-idle-notice, checked 2026-12-01.
- The line of `$.ui.status`, idle: the same rows as the idle state at height 50 and at each height from 28 to 14. Source: /private/tmp/claude-501/-Users-peterkloss-Dev-ACMElabs-brain/9d9a0591-ec7c-4aba-9a43-100483f1193d/scratchpad/row52/out/e1-sweep.txt, rows G-idle-status, checked 2026-12-01.
- Idle with the open list of 3 tasks: 5 rows at height 50 to 30, 4 at 29 and 28, 3 at 27 and 26, 2 at 25 and 24, 1 at 23 and 22, 0 at 21 and 20. Row 1 printed `maxRows=5` down to height 24 and `maxRows=4` at 23 and 22. Source: /private/tmp/claude-501/-Users-peterkloss-Dev-ACMElabs-brain/9d9a0591-ec7c-4aba-9a43-100483f1193d/scratchpad/row52/out/e1-sweep.txt, rows D-idle-tasks, and /private/tmp/claude-501/-Users-peterkloss-Dev-ACMElabs-brain/9d9a0591-ec7c-4aba-9a43-100483f1193d/scratchpad/row52/out/d2-sweep.txt, rows D-idle-tasks, checked 2026-12-01.
- A notice with that open list did not change these rows. Source: /private/tmp/claude-501/-Users-peterkloss-Dev-ACMElabs-brain/9d9a0591-ec7c-4aba-9a43-100483f1193d/scratchpad/row52/out/d2-sweep.txt, rows E-idle-tasks-notice, checked 2026-12-01.
- Idle with the open list of 7 tasks (5 tasks and "… +2 tasks (open)" on the screen): 5 rows at height 50, 40 and 36, 4 at 35 and 34, 3 at 33 and 32, 2 at 31 and 30, 1 at 29 and 28, 0 at 27 to 22. Row 1 printed `maxRows=5` at each height with a row. Source: /private/tmp/claude-501/-Users-peterkloss-Dev-ACMElabs-brain/9d9a0591-ec7c-4aba-9a43-100483f1193d/scratchpad/row52/out/g1-sweep.txt, rows I-idle-7tasks, checked 2026-12-01.
- Idle with the open list of 1 task: 5 rows at height 30 to 26, 4 at 25 and 24, 3 at 23 and 22, 2 at 21 and 20. With 2 tasks: 5 rows at height 30 and 28, 4 at 27 and 26, 3 at 25 and 24, 2 at 23 and 22, 1 at 21 and 20. Source: /private/tmp/claude-501/-Users-peterkloss-Dev-ACMElabs-brain/9d9a0591-ec7c-4aba-9a43-100483f1193d/scratchpad/row52/out/t1-sweep.txt, checked 2026-12-01.
- "Press Ctrl-C again to exit" took the place of the hint line text; the tree kept its 5 rows and the hook did not run. Source: /private/tmp/claude-501/-Users-peterkloss-Dev-ACMElabs-brain/9d9a0591-ec7c-4aba-9a43-100483f1193d/scratchpad/row52/out/h1-snap-M1-ctrl-c-notice-h24.txt and /private/tmp/claude-501/-Users-peterkloss-Dev-ACMElabs-brain/9d9a0591-ec7c-4aba-9a43-100483f1193d/scratchpad/row52/out/h1-timeline.txt, checked 2026-12-01.
- A queued prompt and a background shell command kept `maxRows` and the rows of the idle state, at height 24 and, for the shell command, at 30, 26, 23, 22 and 20. Source: /private/tmp/claude-501/-Users-peterkloss-Dev-ACMElabs-brain/9d9a0591-ec7c-4aba-9a43-100483f1193d/scratchpad/row52/out/h1-sweep.txt, checked 2026-12-01.
- A permission dialog for the mod's own tool took the place of the prompt box, the tree and the hint line, at height 50 and at each height from 25 to 14. In the 23 seconds of the first dialog the hook did not run, though the mod asked for a redraw each 500 ms and the height changed 12 times. Source: /private/tmp/claude-501/-Users-peterkloss-Dev-ACMElabs-brain/9d9a0591-ec7c-4aba-9a43-100483f1193d/scratchpad/row52/out/d1-snap-B-turn-h25.txt and /private/tmp/claude-501/-Users-peterkloss-Dev-ACMElabs-brain/9d9a0591-ec7c-4aba-9a43-100483f1193d/scratchpad/row52/out/d1-timeline.txt, checked 2026-12-01.
- A failing MCP server ("Connection failed (CONNECTION_CLOSED)") gave no notice in any frame of its session. Source: /private/tmp/claude-501/-Users-peterkloss-Dev-ACMElabs-brain/9d9a0591-ec7c-4aba-9a43-100483f1193d/scratchpad/row52/out/m1-watch.json and /private/tmp/claude-501/-Users-peterkloss-Dev-ACMElabs-brain/9d9a0591-ec7c-4aba-9a43-100483f1193d/scratchpad/row52/out/m1-debug.log, checked 2026-12-01.

Parts 2 and 3:

- The time figures of part 2, from six sessions with no redraw timer (a1, b50, c50, c24, t1, h1): 22 turn starts, 22 turn ends, 15 resizes and 18 Enter keys. Source: /private/tmp/claude-501/-Users-peterkloss-Dev-ACMElabs-brain/9d9a0591-ec7c-4aba-9a43-100483f1193d/scratchpad/row52/out/timing.txt, checked 2026-12-01.
- A slash command ran the hook two times, about 10 ms apart: `isWorking` true, then false. Example: runs 4 and 5 at 25,219 ms and 25,231 ms, after the command at 25,214 ms. Source: /private/tmp/claude-501/-Users-peterkloss-Dev-ACMElabs-brain/9d9a0591-ec7c-4aba-9a43-100483f1193d/scratchpad/row52/out/c24-timeline.txt, checked 2026-12-01.
- The hook ran 4 to 12 ms after a resize that changed `maxRows`, idle (24 to 23, 22 to 21, 21 to 24) and while a turn ran (24 to 23, 23 to 21, 21 to 19, 19 to 24). It did not run after a resize from 23 to 22 or from 30 to 28. Source: /private/tmp/claude-501/-Users-peterkloss-Dev-ACMElabs-brain/9d9a0591-ec7c-4aba-9a43-100483f1193d/scratchpad/row52/out/t1-timeline.txt, checked 2026-12-01.
- No hook run came with a notice, with the task list, or with Ctrl+T: the session had 25 runs, one at the start, 10 for 5 turns and 14 for 7 slash commands. Source: /private/tmp/claude-501/-Users-peterkloss-Dev-ACMElabs-brain/9d9a0591-ec7c-4aba-9a43-100483f1193d/scratchpad/row52/out/c24-timeline.txt, checked 2026-12-01.
- At 200 by 50 the tree had one place, rows 45 to 48, in each of the 72 frames of the session. Source: /private/tmp/claude-501/-Users-peterkloss-Dev-ACMElabs-brain/9d9a0591-ec7c-4aba-9a43-100483f1193d/scratchpad/row52/out/c50-moves.txt, checked 2026-12-01.
- At 200 by 24 the tree changed its place 10 times after its first draw, each time between rows 19 to 22 and rows 21 to 22: 18 ms after the `turn.complete` of the task turn, 25 ms and 8 ms after Ctrl+T, for 26 ms at a slash command, 17 ms and 4 ms after the first step of the next two turns started, 17 ms and 22 ms after their ends, and 1,090 ms after the turn that completed the last task. Source: /private/tmp/claude-501/-Users-peterkloss-Dev-ACMElabs-brain/9d9a0591-ec7c-4aba-9a43-100483f1193d/scratchpad/row52/out/c24-moves.txt, checked 2026-12-01.
- At the end of the task turn the frame at 70,775 ms showed 2 rows with the text of run 16, and the frame at 70,801 ms showed the text of run 17. Source: /private/tmp/claude-501/-Users-peterkloss-Dev-ACMElabs-brain/9d9a0591-ec7c-4aba-9a43-100483f1193d/scratchpad/row52/out/c24-watch.json, checked 2026-12-01.
- After a resize the tree was in a wrong place or absent for one frame of about 26 ms. Source: /private/tmp/claude-501/-Users-peterkloss-Dev-ACMElabs-brain/9d9a0591-ec7c-4aba-9a43-100483f1193d/scratchpad/row52/out/t1-moves.txt, checked 2026-12-01.
- At the start of a session one frame had the prompt box and no tree; the next frame, 55 ms later, had the tree. Source: /private/tmp/claude-501/-Users-peterkloss-Dev-ACMElabs-brain/9d9a0591-ec7c-4aba-9a43-100483f1193d/scratchpad/row52/out/a1-watch.json, checked 2026-12-01.
- A turn that the notification of a background shell command started: the hook ran with `isWorking` true at 62,090 ms and the `turn.start` hook ran at 62,095 ms. Source: /private/tmp/claude-501/-Users-peterkloss-Dev-ACMElabs-brain/9d9a0591-ec7c-4aba-9a43-100483f1193d/scratchpad/row52/out/h1-timeline.txt, checked 2026-12-01.

## Follow-ups
- New question for the spec: the open task list of an idle session cuts the statusline and the mod gets no signal. What does the statusline do then? The facts: the two-row layout (4 rows) loses rows at a height of 27 and less with 3 tasks, and at 33 and less with 7 tasks. The one-row layout (2 rows) loses its empty row at 23 and less with 3 tasks, and at 29 and less with 7 tasks. DEC-140 says that the same rule applies then; the mod cannot apply it through `maxRows`.
- New question: can the mod learn of the open task list in a different way? The tests did not look for one. Candidates to test: a hook on `tool.call` for `TaskCreate` and `TaskUpdate` (the mod's hook heard each call), and the state of the Ctrl+T toggle.
- New question: do Peter's sessions have the task tools on his usual model? See part 4.
- New question: the statusline is off the screen while a permission dialog is open. A planned test with no model can confirm it at 200 by 50 and at 200 by 24. See part 4.
- For the test plan of the spec: the hook does not run on a clock. A pill that changes with time needs the mod's own timer and `$.ui.invalidate('ui.render')`.
- For the test plan of the spec: `isWorking` is also true for about 10 ms at each slash command. A pill that reacts to `isWorking` can blink then.
- Side effect, requests that were not planned: three `/v1/messages` requests with the source `generate_session_title` left run b50 with the dummy key. The API refused each one with 401 "invalid x-api-key". No model answered and the cost is 0. From the next run on, each session had `CLAUDE_CODE_DISABLE_TERMINAL_TITLE=1`, `awaySummaryEnabled: false` and `CLAUDE_CODE_ENABLE_AWAY_SUMMARY=0`, and no debug log of the other 10 runs has an "API REQUEST" line.
- Side effect, network at each session start: Claude Code asked `api.anthropic.com` for the remote settings, the policy limits and the fast mode status with the dummy key, and got 401 each time. Its built-in telemetry plugin posted to `https://api.anthropic.com/api/event_logging/v2/batch`. The agent fetched seven docs pages of `code.claude.com` with `curl`, with a generic client name.
- Side effect, keys to a dialog: in run d1 the test tool typed the text of two planned steps into the permission dialog of the mod's own wait tool. Each Enter key chose "1. Yes", and the tool call failed with "no hook answered this call". No login screen was on the screen. The test tool now stops before it sends a key to a dialog.
- Side effect, files: each file of the tests is in the session scratchpad folder `row52/` (240 MB, of which 228 MB are the throwaway config folders). Claude Code made one folder outside it for the output of the background shell command of run h1: `/private/tmp/claude-501/-private-tmp-claude-501--Users-peterkloss-Dev-ACMElabs-brain-9d9a0591-ec7c-4aba-9a43-100483f1193d-scratchpad-row52-proj/`. No debug log names a path under `~/.claude`, `~/.config` or `~/Library/Fonts`. The scratch folder `brain-statusline-scratch` is not changed.
- State of the throwaway files: the scratchpad is a temporary folder, and a reboot can clear it. The evidence files of this record are there. To keep them, copy `row52/` without its `cfg/` and `harness/node_modules/` folders into `/Users/peterkloss/Dev/ACMElabs/brain-statusline-scratch/`. `harness/run.ts` with a plan file makes each session again; `sweep.ts`, `moves.ts`, `timing.ts` and `show.ts` make the tables.

## Next action
None.
