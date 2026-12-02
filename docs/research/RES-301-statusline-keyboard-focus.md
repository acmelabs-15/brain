---
id: RES-301
status: resolved # in-progress | resolved
kind: research
from: IDEA-022#88 # a row (IDEA-NNN#NN, SPEC-NNN#NN), an idea or spec (IDEA-NNN, SPEC-NNN), or user
date: 2026-12-02
outcome: answered
---
# RES-301: Can the statusline mod take a keyboard focus?

## Question
Can a mod give the statusline a keyboard focus? A key combination focuses the statusline row. The left and right arrows move the focus from one pill or segment to the next. A mark in the `StatusLine` tree shows the focus. Enter runs an action: it shows a full name for some seconds, or it opens the menu of RES-299. Esc leaves. This must work in both renderers and in the supported terminals (Ghostty, kitty, iTerm2, Apple Terminal), with no interrupt of a running turn and no keys lost to the prompt.

The seven points of the brief:

1. A key combination: can a mod bind one (a keybinding it declares, a key hook, a command)? Which combinations are free in Claude Code and in the four terminals? Does the binding work while a turn runs?
2. Focus mode: can the mod take Left, Right, Enter and Esc so that they do not go into the prompt and do not act in Claude Code? Can the mod take Esc before Claude Code, or must another key leave the focus?
3. A focus mark: can the mod redraw the `StatusLine` tree at once with one pill marked, through `$.ui.invalidate`?
4. Enter: can the action show a full name for some seconds (`$.clock.after`), and open the menu of RES-299 (`$.ui.ask` or `$.ui.open`)?
5. No interrupt: does the focus mode or an action interrupt, pause or delay a running turn, or lose a key typed after the focus ends?
6. Both renderers (fullscreen and classic): what differs?
7. If no direct way exists: the nearest way that works, with its evidence.

Rows IDEA-022#84 and IDEA-022#85 wait on this answer. Peter asked for this design in row 84 on 2026-12-02, after RES-299 found that a mod gets no click at `StatusLine`.

## Answer
The done condition: each of the seven points has an answer with a source (a type file line, a doc URL, or a test with its command and output), or "not found" with the places searched. All seven have one. The sources are the type file of Claude Code 2.1.334, the official docs of Claude Code and of the terminals, and 19 local test sessions on Claude Code 2.1.334 with a throwaway probe mod. No session sent a request to a model or used Peter's login. This record gives facts. It makes no choice for rows 84 and 85.

The short answer:

1. **Key combination: works, with a limit.** The hook event `ui.key` lets a mod hear and take each key at the prompt, before Claude Code acts on it. The mod cannot declare a keybinding of its own. A Cmd key and a chord (such as Ctrl+X F) never reach `ui.key`. Ctrl+Q and Ctrl+\ are free in Claude Code 2.1.334 and in the default key lists of the four terminals, and each terminal sends them with no setup. The key works while a turn runs.
2. **Focus mode: works, with three limits.** The mod took Left, Right, Enter and Esc: the prompt text and its cursor did not change, Enter did not submit, and Esc did not interrupt the turn. Esc reaches the mod first, also in a turn. The limits: keys that arrive in one write do not reach `ui.key` and act in the prompt; in a terminal without the kitty keyboard protocol, Esc and a key less than 50 ms after it arrive as one Meta key; Esc is the mod's only while its focus mode is on.
3. **Focus mark: works.** `inverse` and `underline` on a `Text` at `StatusLine` drew the mark. The mark showed 22 to 28 ms after the key, in both renderers. Limit: the engine's question dialog hides the statusline while it shows.
4. **Enter actions: works, with a limit.** `$.clock.after(3000)` showed the full name and fired at 3001 to 3003 ms. `$.ui.ask` opened the menu about 1.6 s after Enter and returned "Copy the path". A pane opened with `focus: true` took the keys only when the prompt was empty.
5. **No interrupt: works, with a limit.** The focus mode, the timer, the menu and the copy did not interrupt, pause or delay a 20 s turn. Keys typed 20 to 30 ms after Esc reached the prompt. An Esc after the focus mode had ended interrupted the turn. Keys typed while the question dialog showed went into the dialog.
6. **Both renderers: the same.** No difference was found in keys, mark, timer, menu or turn.
7. **Nearest other ways: two also work.** A user binding in `keybindings.json` to `command:<name>` runs the mod's own command, also from a chord and in a turn. The band above the prompt has its own focus ring (Ctrl+X Tab), but it is not the statusline.

Words in this record:

- "Focus mode" is a state of the probe mod: it starts on the trigger key and ends on Esc. Claude Code knows nothing of it. The `StatusLine` site has no focus ring of its own.
- "Legacy encoding": a key sent as plain bytes, for example Esc as the one byte `\e`. "Kitty protocol": the kitty keyboard protocol, where Esc is `\e[27u` and Ctrl+Q is `\e[113;5u`.
- "Ghostty mode", "Apple Terminal mode": the harness set `TERM_PROGRAM` (and `TERM`) to that terminal's value. The harness is not the real terminal.
- "Stand-in": a script named `open` or `pbcopy` first in the test `PATH`. It logs its input and opens or copies nothing.

### Point 1: a key combination

How a mod can get a key:

| Way | What it gives | Tested |
|---|---|---|
| `ui.key` hook | Each key at the prompt, in a mod's pane and in the band, before Claude Code acts. `{}` takes the key; `next(e)` lets it go on | Yes (s1, p1, all focus runs) |
| A user binding `"<keys>": "command:<name>"` in `keybindings.json` | Runs a slash command, also one the mod registers with `$.command.register`. Chords work | Yes (k1) |
| `Button` `action` | The chord the person bound to an engine action presses a `Button` in the band or a pane | No |
| `Button` `hotkey` | One key, only while the band or the mod's pane holds the focus | RES-299 |
| A keybinding the mod declares | Not found | Searched the type file for `keybind`, `bindings`, `hotkey`, `chord`; `CommandSpec` has no key field |

What `ui.key` heard at an idle prompt, run s1 (Ghostty mode, fullscreen):

| Key | Heard as | `action` (Claude Code's binding) |
|---|---|---|
| Ctrl+A, E, K, P, U, W, B, F | `{ key, ctrl: true }` | None, but each edits the prompt text, moves the cursor or opens the history |
| Ctrl+Q, Ctrl+\, Ctrl+^, Ctrl+Space | `{ key: "q" / "\\" / "^" / "\`", ctrl: true }` | None |
| Ctrl+L, Ctrl+Y, Ctrl+], Ctrl+_ | heard | `chat:clearInput`, `chat:defaultToNewerModel`, `app:openArtifact`, `chat:undo` |
| Ctrl+S, T, G, R, O | heard | `chat:stash`, `app:toggleTodos`, `chat:externalEditor`, `history:search`, `app:toggleTranscript` |
| Meta+S, Meta+G, Meta+J, Meta+K (Esc then letter) | `{ key, meta: true }` | None |
| F1, F2, F5, F6, F12 | `{ key: "f1" }` and so on | None |
| Kitty protocol: Ctrl+Shift+F, S, P; Ctrl+Alt+F; Ctrl+. / ; ' ; Ctrl+Q | heard, with `shift` or `meta` | Only Ctrl+] has one |
| Cmd+S (kitty protocol, Super) | Not heard | |
| Esc then `.` | Not heard; `.` went into the prompt | |
| Esc | `{ key: "escape" }` | `chat:cancel` |

`action` absent does not mean free. Run p1 let each key go on, with the text `abc` and the cursor after `a`:

| Key | Effect at an idle prompt |
|---|---|
| Ctrl+F, Ctrl+Shift+F, Ctrl+Alt+F | Cursor right |
| Ctrl+B | Cursor left (at idle; it backgrounds a task in a turn) |
| Ctrl+P, Ctrl+Shift+P | History |
| Ctrl+Q, Ctrl+\, Ctrl+^, Ctrl+Space, Ctrl+N, Meta+S, Meta+G, Meta+J, F1, F2, F5, F6, F12, Ctrl+Shift+S, Ctrl+., Ctrl+/, Ctrl+;, Ctrl+' | No change seen |

What the terminals keep or cannot send (from their docs and default lists, not tested by hand):

| Terminal | Keeps for itself (no Cmd) | Meta (Option) | Extended keys (Ctrl+Shift+letter, Ctrl+.) |
|---|---|---|---|
| Ghostty 1.4.0 | Ctrl+Tab, Ctrl+Shift+Tab, Shift+arrows (selection) | Option is Alt by default on U.S. layouts | Yes: Claude Code turns on the kitty protocol |
| kitty | Ctrl+Shift with most letters (`kitty_mod`), Ctrl+Tab | `macos_option_as_alt no` by default | Yes, but Ctrl+Shift+letter is mostly kitty's |
| iTerm2 | No Ctrl default found in its docs | Needs "Esc+" for the Option key | Yes: Claude Code turns on the kitty protocol |
| Apple Terminal | Not found | Needs "Use Option as Meta Key" | No: Claude Code turns on no extended mode; Ctrl+Shift+F sends Ctrl+F |

So the keys that each of the four terminals sends with no setup, and that do nothing in Claude Code 2.1.334, are Ctrl+Q, Ctrl+\ and Ctrl+^ (Ctrl+Shift+6 on a U.S. keyboard). F keys work too, but a Mac keyboard needs Fn. A key that Claude Code binds later (as Ctrl+Y became `chat:defaultToNewerModel`) would collide; `e.action` lets the mod see that.

In a turn: Ctrl+Q started the focus mode in runs t1, t4, t5p, t6 and t8, and the user binding Ctrl+X F did in run k1.

### Point 2: the focus mode takes the keys

The probe's hook answered `{}` for Left, Right, Enter and Esc while its focus mode was on, and `next(e)` for every other key.

- The prompt text stayed (`hello`, `DRAFT`) through Left, Right and Enter. A letter typed after Esc went to the end of the text, so the cursor did not move (i1, t1, t6).
- Enter did not submit the prompt, although `e.action` was `chat:submit`.
- Esc did not clear the prompt and did not interrupt the turn, although `e.action` was `chat:cancel`. The type file says Escape is raised "in a turn too (taken, the turn goes on)".
- The hook answered within 2 ms each time. An answer later than 50 ms lets the key go on.

The limits:

| Limit | Evidence |
|---|---|
| Keys in one write are not raised ("keys read at once"). They act in the prompt: arrows move the cursor, Enter submits | i1: Ctrl+Q, Right, Enter and Z in one write submitted the prompt `hello world3`. j1: Ctrl+Q, Right, Right, Left in one write: none heard. At 5, 20 and 50 ms apart: all heard |
| Legacy encoding: Claude Code waits about 50 ms after a bare Esc byte. A key in that time joins it as one Meta key | e1 (Apple Terminal mode) and e2 (Ghostty mode, bare byte): at 10 and 30 ms the mod got Meta+X and the X was not typed; at 50 ms and more it got Esc, then X. t8: X and W were lost this way. With the kitty protocol Esc (`\e[27u`), X 30 ms later reached the prompt (t1, t6, k1) |
| Esc is the mod's only while its focus mode is on. After the mode ends, Esc is Claude Code's `chat:cancel` and interrupts the turn | t4: Y ended the mode, then Esc interrupted at TICK08. t5p, t9p: the pane hotkey ended the mode, then Esc interrupted at TICK05. Control t3e: Esc with the mode off interrupted at TICK03 |
| `ui.key` is not raised under the engine's question dialog or another dialog | Type file; t1: keys typed while the dialog showed went into the dialog |

### Point 3: the focus mark

- The `StatusLine` hook drew `Text` with `inverse` and `underline` on the focused pill. The headless terminal showed those cells inverse and underlined, in both renderers.
- After each key the hook called `$.ui.invalidate('ui.render')`. The render hook ran 2 to 5 ms after the key. The mark was on screen 22 to 28 ms after the key: 36 of 36 tries (l1 fullscreen, l2 classic), polled every 5 ms.
- Enter on the branch pill drew `[feat/statusline-mod]` in place of `[feat/st~]`, still marked.
- While the `$.ui.ask` dialog showed, the statusline row was not on screen (t1, t4, t6).
- `$.ui.focus` and `ui.focus` serve only `Pane` and `AbovePrompt`. The mark at `StatusLine` is the mod's own drawing.

### Point 4: Enter runs an action

| Action | Result |
|---|---|
| Full name for 3 s with `$.clock.after(3000)` | Fired at 3001 to 3003 ms (i1, t1, t6, t8). The pill showed the cut name again |
| Menu by `$.ui.ask("Open the folder where?", ["Finder", "Cursor", "Copy the path"])` | The dialog showed 1615 to 1617 ms after Enter in a turn (t1, t4, t6, t8), and in less than 2.3 s at idle (j1, j2). The same with `--permission-mode default` (j2). Down, Down, Enter at 500 ms apart returned "Copy the path"; `$.ui.copy` returned `{ isCopied: true }` and the `pbcopy` stand-in got the path (t4). Enter 150 ms after Down did not answer (t1, t6, t8). A digit did not pick. Esc closed the dialog: `$.ui.ask` rejected with "no answer", and the turn went on (t1) |
| Menu by a pane, `$.ui.open({ id, focus: true, wait: true })` | With text in the prompt the pane opened without the keys: `3` went into the prompt (i1). With an empty prompt the pane took the keys, also in a turn: `3` pressed "Copy the path" and the open returned `value: "copy"` (i1, t5p, t9p) |
| Finder by the `ask` answer | `$.process.run` ran the `open` stand-in with exit code 0 (j1, j2) |

- During the first 1.6 s, while "Waiting for permission…" showed, keys still went to the prompt. In i1 a `3` sent 1.5 s after Enter went into the prompt.
- The type file says of a full pane: "A dialog that takes the window takes no Yes until the keys have been still a moment". UNVERIFIED: that the same guard is why Enter 150 ms after Down did not answer the ask dialog.

### Point 5: a running turn

Test: the local stub answered a turn with 20 text deltas, one each second. During the turn the harness typed `DRAFT`, then used the focus mode as point 2 says.

| Run | Renderer and mode | Keys in the turn | Turn end seen after submit | Interrupt | Stub |
|---|---|---|---|---|---|
| t1 | Fullscreen, Ghostty | Focus, move, Enter (timer), Esc, X; focus, Enter (ask), Esc, Z; 20 ms keys, W | 20994 ms | None | 20 deltas, 1000 to 1002 ms apart, no cancel |
| t2c | Fullscreen, Ghostty | None (control) | 20925 ms | None | 20 deltas |
| t6 | Classic, Ghostty | As t1 | 21002 ms | None | 20 deltas |
| t7c | Classic, Ghostty | None (control) | 20924 ms | None | 20 deltas |
| t8 | Classic, Apple Terminal (bare Esc) | As t1 | 20745 ms | None | 20 deltas |
| k1 | Fullscreen, Ghostty | Ctrl+X F (user binding), Right, Esc, X | Seen | None | 20 deltas |
| t3e | Fullscreen, Ghostty | Esc with the focus mode off (control) | | TICK03 | Cancelled at 4 |
| t4 | Fullscreen, Ghostty | Ask menu, Y, then Esc | | TICK08 | Cancelled at 9 |

- The prompt text at the end of t1 was `DRAFTXZW`, and of t6 `DRAFTXZW`: each key typed after Esc arrived.
- Lost keys: the Y typed while the ask dialog showed (t1, t6); X and W after a bare Esc byte (t8); keys of a one-write burst, which acted in the prompt instead (i1, j1).

### Point 6: the two renderers

| Item | Fullscreen | Classic |
|---|---|---|
| `ui.key` at the prompt | Yes | Yes |
| Mark on screen after a key | 22 to 28 ms | 22 to 28 ms |
| Timer, ask menu, pane menu | Yes | Yes |
| Turn with the focus mode | 20994 ms, control 20925 ms | 21002 ms, control 20924 ms |

- No difference was found. Claude Code turned on the kitty protocol in Ghostty mode in both renderers (RES-299 raw output, runs c1 and f-runs). The key path does not depend on the renderer.
- A click is the one difference: classic rendering gets no click (RES-299). A keyboard focus does not need one.

### Point 7: the nearest other ways

A direct way exists (points 1 to 5). Two other ways also work:

- **A user keybinding to the mod's command.** `keybindings.json` with `"ctrl+x f": "command:r88focus"` and `"meta+g": "command:r88focus"` in the `Chat` context ran the mod's `/r88focus` (registered with `immediate: true`). The chord worked at idle and in a turn, about 150 ms after its second key. Then Right and Esc went to the mod's `ui.key` hook as in point 2 (k1). Limit: the user must write the binding; the mod cannot.
- **The band above the prompt.** Ctrl+X Tab focuses the band; Left and Right move between its controls, Enter presses, Esc leaves (Claude Code docs). It is a real focus ring, but at `AbovePrompt`, not at `StatusLine`. Not tested here; RES-299 tested a `Button` there.
- A slash command typed by the user (`/r88focus`) also starts the focus mode.

## Findings

Capability check:

- The Skill tool loaded `brain:source-driven-development`. Its source hierarchy, retrieval safety and citation rules are applied. Source: /Users/peterkloss/.claude/plugins/cache/acmelabs/brain/0.13.0/skills/source-driven-development/SKILL.md, checked 2026-12-02.
- The installed Claude Code is 2.1.334, and the type file names it: "Written by Claude Code 2.1.334". Source: local run of `claude --version`; /Users/peterkloss/Dev/ACMElabs/brain-statusline-mod/.claude-plugin/types/claude-code/index.d.ts:1, checked 2026-12-02.
- `curl` fetched the Claude Code docs pages `keybindings.md`, `interactive-mode.md`, `terminal-config.md`, `fullscreen.md`, `statusline.md`, `settings-reference.md`, `plugins/mods/interface.md`, `plugins/mods/overview.md`, `plugins/mods/events.md` and `plugins/mods/reference.md` with HTTP 200, last-modified Wed, 02 Dec 2026 05:07 to 05:22 GMT. Source: /Users/peterkloss/Dev/ACMElabs/brain-statusline-scratch/session-5/row88/docs/*.headers, checked 2026-12-02.

The type file (Claude Code 2.1.334), /Users/peterkloss/Dev/ACMElabs/brain-statusline-mod/.claude-plugin/types/claude-code/index.d.ts:

- `ui.key`: "Fires in the terminal for a key pressed at the prompt, in a `Pane` or in the band, before anything on screen handles it. `next(e)` lets it go on, `next({ ...e, action })` runs another action in its place, no `next` (`{}`) takes it. Later input waits; unanswered in 50 ms, `$` calls included, the key goes on". Source: index.d.ts:5863-5868, checked 2026-12-02.
- `ui.key` limits: "Never raised under the engine's own question, dialog, menu or search … nor for Ctrl+C, Ctrl+D, Ctrl+Z, a chord, a Cmd key, a paste, keys read at once, or a character alone in the box (or Enter on it) that a row above takes as its answer. Escape is, in a turn too (taken, the turn goes on)". "Never raised in a full pane either." "`$.ui.open`, `ask`, `view` … called before `next`, count as the person's own input (for ten seconds at most) and take the key". Source: index.d.ts:5869-5884, checked 2026-12-02.
- `UiKeyInput`: `component` is "A `Pane`, the `AbovePrompt` band or the `Prompt`"; `requestId` is `site:prompt` at the prompt; `action` is "What the key alone is bound to here, if anything (`chat:submit`)". Source: index.d.ts:22199-22231, checked 2026-12-02.
- Registration: "No glob or negation hears `tool.run` or takes a `ui.key`: name each." "A glob or negation hears `ui.key` only in a plugin the organization seats". Source: index.d.ts:9787, 9796-9798, checked 2026-12-02.
- `ClientKeyEvent`: `key` is "A special key's name (`up`, `down`, `left`, `right`, `return`, `tab`, …) or the character typed", with `ctrl`, `shift`, `meta`. Source: index.d.ts:1938-1958, checked 2026-12-02.
- `StatusLine`: "A hook rewrites `text` alone, answers an empty Box to hide it, or draws its own Box, Text and Link; it never takes the keys". Source: index.d.ts:15370-15372, checked 2026-12-02.
- `TextProps` has `underline?: boolean` and `inverse?: boolean`. Source: index.d.ts:19348, 19401, 19403, checked 2026-12-02.
- `Button` `action`: "An engine keybinding action (`"app:cycleDiffBase"`) whose chord, as the person bound it, presses this from the prompt; unknown names refused". Source: index.d.ts:1605-1611, checked 2026-12-02.
- The band: "The person collapses the band (ctrl+x ctrl+a, `[-]`) or focuses it (a click, ctrl+x tab): an Input types, a Button arms the hotkeys". Source: index.d.ts:15466-15468, checked 2026-12-02.
- `UiFocusComponent = 'Pane' | 'AbovePrompt'`: "The render components whose site keeps a focus ring". `$.ui.focus` moves "the focus ring of one of this plugin's sites". Source: index.d.ts:22047-22051, 3373-3388, checked 2026-12-02.
- `$.ui.open` `focus`: "A request, not a grant: the surface focuses (and raises) the pane only while the prompt has the keys over an empty composer. … text in the composer, a dialog or a survey each refuse it". Source: index.d.ts:10703-10710, checked 2026-12-02.
- A full pane: "A dialog that takes the window takes no Yes until the keys have been still a moment". Source: index.d.ts:10788-10793, checked 2026-12-02.
- `$.ui.ask`: "A `tool.call` of `AskUserQuestion` … Rejects when dismissed". Source: index.d.ts:3182-3196, checked 2026-12-02.
- `$.clock.after`: "Calls `fn` once after `ms` milliseconds; `cancel()` before then stops it". Source: index.d.ts:4860-4865, checked 2026-12-02.
- `CommandSpec` has `name`, `description`, `argumentHint`, `immediate`, `aliases`, `isHidden`, `isTerminalOnly`, `isWorkspaceFree`, and no key field. `immediate`: "`/<name>` typed while a turn is in flight runs at once". Source: index.d.ts:2489-2538, checked 2026-12-02.
- Not found: a keybinding that a plugin declares; the search covered `keybind`, `bindings.json`, `hotkey`, `chord` and `onKey`. Source: /Users/peterkloss/Dev/ACMElabs/brain-statusline-mod/.claude-plugin/types/claude-code/index.d.ts, checked 2026-12-02.
- `claude plugin validate` on the probe listed "ui.key (default matcher key: plugin, component)" and "may take Enter in the prompt box", and passed. Source: /Users/peterkloss/Dev/ACMElabs/brain-statusline-scratch/session-5/row88/out/validate.txt, checked 2026-12-02.

The Claude Code docs:

- `command:<name>`: "Run the command `/<name>`. For example, `"meta+g": "command:compact"` in a `Chat` block makes `Meta+G` run `/compact`". Source: https://code.claude.com/docs/en/keybindings.md#chat-actions, checked 2026-12-02.
- Reserved shortcuts: Ctrl+C, Ctrl+D, Ctrl+M (Enter), Ctrl+[ (Escape), Ctrl+I (Tab), Ctrl+H. Terminal conflicts: Ctrl+B (tmux), Ctrl+A (screen), Ctrl+Z. Source: https://code.claude.com/docs/en/keybindings.md#reserved-shortcuts, checked 2026-12-02.
- The default `ctrl+x` chords include `ctrl+x ctrl+k`, `ctrl+x ctrl+e`, `ctrl+x enter`, `ctrl+x ctrl+a`, `ctrl+x ctrl+s`, `ctrl+x tab`, and in other contexts `ctrl+x b`, `ctrl+x x` and `ctrl+x` with arrows. `ctrl+x f` is not among them. Source: https://code.claude.com/docs/en/keybindings.md#unbind-default-shortcuts, checked 2026-12-02.
- "The `cmd` group is only detected in terminals that report the Super modifier … Most terminals do not send it, so use `ctrl` or `meta`". Source: https://code.claude.com/docs/en/keybindings.md#modifiers, checked 2026-12-02.
- Above-prompt actions: `abovePrompt:focus` Ctrl+X Tab, `abovePrompt:press` Enter, `abovePrompt:leave` Escape; "In the `AbovePrompt` context, Right and Left also run `abovePrompt:next` and `abovePrompt:previous`". Source: https://code.claude.com/docs/en/keybindings.md#above-prompt-actions, checked 2026-12-02.
- The prompt's text keys: Ctrl+A, E, K, U, W, Y, Alt+B, F, D, Ctrl+_; Ctrl+G, L, O, R, V, B, T, S. Source: https://code.claude.com/docs/en/interactive-mode.md#keyboard-shortcuts, checked 2026-12-02.
- "On macOS, most terminals do not send Option as a modifier by default". Apple Terminal: "check 'Use Option as Meta Key'". iTerm2: "set Left Option key and Right Option key to 'Esc+'". Source: https://code.claude.com/docs/en/terminal-config.md#enable-option-key-shortcuts-on-macos, checked 2026-12-02.
- Mods: "Claude Code grants `focus: true` only while the prompt is empty and nothing else has keyboard focus." "A mod can't bind Tab or the arrow keys to anything else" (said of a focused pane or band). Source: https://code.claude.com/docs/en/plugins/mods/interface.md#keyboard-focus-and-hotkeys, checked 2026-12-02.
- Not found: `ui.key` in the public docs; the search covered the ten fetched pages, including `plugins/mods/events.md` and `plugins/mods/reference.md`. Source: /Users/peterkloss/Dev/ACMElabs/brain-statusline-scratch/session-5/row88/docs/*.md, checked 2026-12-02.

The terminal docs:

- Ghostty 1.4.0 default keybinds without Cmd: `shift+arrow_*`, `shift+page_*`, `shift+home`, `shift+end` (adjust_selection), `ctrl+shift+tab`, `ctrl+tab`, `escape=end_search`, `alt+arrow_left=esc:b`, `alt+arrow_right=esc:f`. Source: local `ghostty +list-keybinds --default --plain`, /Users/peterkloss/Dev/ACMElabs/brain-statusline-scratch/session-5/row88/docs/ghostty-1.4.0-default-keybinds.txt, checked 2026-12-02.
- Ghostty `macos-option-as-alt`: "The default behavior (unset) will depend on your active keyboard layout. … U.S. Standard, U.S. International" default to true. Source: local `ghostty +show-config --default --docs`, row88/docs/ghostty-1.4.0-default-config-docs.txt:3820-3847, checked 2026-12-02.
- kitty: `kitty_mod ctrl+shift`; default maps on Ctrl+Shift with C, V, S, O, K, J, Z, X, H, G, /, Enter, N, W, ], [, F, B, `, R, digits, T, Q, ., ,, L, E, P, U and others; `ctrl+tab next_tab`; `macos_option_as_alt no`. Source: https://sw.kovidgoyal.net/kitty/conf/, last-modified Fri, 27 Nov 2026 16:03:16 GMT, etag "6b09a9c4-91713", checked 2026-12-02.
- iTerm2 Left/Right Option Key: "For most users, selecting '+Esc' here is the right choice." Not found: a default Ctrl key binding of iTerm2. Source: https://iterm2.com/documentation-preferences-profiles-keys.html, last-modified Wed, 25 Nov 2026 20:45:01 GMT, checked 2026-12-02.
- Apple Terminal: a default key list was not found, and its Option key needs "Use Option as Meta Key". Source: https://code.claude.com/docs/en/terminal-config.md#enable-option-key-shortcuts-on-macos, checked 2026-12-02.

Extended key modes (from the raw output of RES-299): in Ghostty, kitty and iTerm2 modes Claude Code wrote `\e[>5u` (kitty protocol) and `\e[>4;2m` (modifyOtherKeys). In Apple Terminal mode it wrote neither. Source: /Users/peterkloss/Dev/ACMElabs/brain-statusline-scratch/session-5/row83/out/f7-*-all.raw.txt and c1-all.raw.txt, checked 2026-12-02.

Test runs (Claude Code 2.1.334, the Bun harness of RES-299 with `@xterm/headless`, 160 by 30). Each session had a throwaway `HOME` and `CLAUDE_CONFIG_DIR`, a dummy `ANTHROPIC_API_KEY`, `ANTHROPIC_BASE_URL` set to a closed port or the local stub, `copyOnSelect: false`, `EDITOR` set to a stand-in, and stand-ins for `open`, `xdg-open`, `pbcopy`, `wl-copy`, `xclip` and `xsel` first in `PATH`. The probe trigger was Ctrl+Q. Tools, probe mod and outputs are in /Users/peterkloss/Dev/ACMElabs/brain-statusline-scratch/session-5/row88/ (`harness/`, `mod/hooks/mod.tsx`, `out/`, `log/`).

- Run s1 (`bun survey.ts s1 full ghostty`): the key table of point 1. Source: out/s1-survey.txt, checked 2026-12-02.
- Run p1 (`bun passthru.ts p1 full ghostty`): the effect table of point 1. Source: out/p1-passthru.txt, checked 2026-12-02.
- Run i1 (`bun focus.ts i1 full ghostty`): the mark moved on Ctrl+Q, Right, Right, Left; Enter showed the full name and the timer fired at 3003 ms; Esc left with the prompt `hello` kept; a one-write burst submitted `hello world3`; the pane took `3` only with an empty prompt. Source: out/i1-actions.txt, log/events-i1.json, checked 2026-12-02.
- Runs j1 and j2 (`bun focus2.ts j1 full ghostty mode=auto`, `j2 … mode=default`): one-write burst not heard; 5, 20, 50 ms apart all heard; the ask dialog in less than 2.3 s with and without prompt text; Enter answered "Finder"; the `open` stand-in ran. Source: out/j1-actions.txt, out/j2-actions.txt, log/open-calls.txt, checked 2026-12-02.
- Stub: `bun stub.ts` on 127.0.0.1:38088, 20 deltas one each second. Source: harness/stub.ts, log/stub-log.txt, checked 2026-12-02.
- Runs t1, t2c, t3e, t4, t5p (`bun turn.ts <label> full focus|control|escctl|askpick|pane`) and t6, t7c, t8, t9p (`bun turn.ts <label> classic focus|control|focus Apple_Terminal|pane`): the table of point 5; t4 returned "Copy the path" and `{ isCopied: true }`. Source: out/t*-actions.txt, out/t*-samples.txt, log/stub-log.txt, log/pbcopy-calls.txt, checked 2026-12-02.
- Runs e1 and e2 (`bun escgap.ts e1 classic Apple_Terminal`, `e2 full ghostty`): bare Esc then `x` at 10 and 30 ms gave Meta+X; at 50 to 400 ms gave Esc, then `x`. Source: out/e1-escgap.txt, out/e2-escgap.txt, checked 2026-12-02.
- Run k1 (`bun kb.ts k1 full`): `keybindings.json` in the throwaway config folder bound `ctrl+x f` and `meta+g` to `command:r88focus`; both ran the command; `ui.key` showed `action: "command:r88focus"` for Meta+G; the chord worked in a turn with no interrupt. Source: out/k1-actions.txt, checked 2026-12-02.
- Runs l1 and l2 (`bun lat.ts l1 full`, `l2 classic`): mark on screen 22 to 28 ms after each key, 36 tries. Source: out/l1-latency.txt, out/l2-latency.txt, checked 2026-12-02.

Side effects of the tests:

- No test touched Peter's clipboard, Finder, Cursor, `~/.claude` or a terminal config. Each `open` and `pbcopy` call went to a stand-in. Source: /Users/peterkloss/Dev/ACMElabs/brain-statusline-scratch/session-5/row88/log/open-calls.txt and log/pbcopy-calls.txt (all paths under row88/bin), checked 2026-12-02.

## Follow-ups
- Peter's hand test in each real terminal: do Ctrl+Q and Ctrl+\ reach Claude Code in Ghostty, kitty, iTerm2 and Apple Terminal with his own configs, and does Esc in Apple Terminal leave the focus mode when he types right after it? The harness cannot show what the real terminal does.
- A design rule for rows 84 and 85: how does the focus mode end, so that a later Esc does not interrupt a turn? For example: Esc as the only exit, other keys taken, and a timeout. The tests show only that Esc after the mode has ended is Claude Code's.
- Does the engine read two quick keys "at once" under load, so that `ui.key` misses them? The tests saw no miss at 5 ms or more, during a turn too, but did not load the machine.

## Next action
None.
