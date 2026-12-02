---
id: RES-299
status: resolved # in-progress | resolved
kind: research
from: IDEA-022#83 # a row (IDEA-NNN#NN, SPEC-NNN#NN), an idea or spec (IDEA-NNN, SPEC-NNN), or user
date: 2026-12-02
outcome: answered
---
# RES-299: Can the statusline mod get a click, and open a folder?

## Question
Can a Claude Code mod get a click and a double click on a part of its tree at the `StatusLine` site, in both renderers (fullscreen and classic) and in the supported terminals (Ghostty, kitty, iTerm2, Apple Terminal)? And can it open a folder in Finder on macOS and in the file manager on Linux?

Rows IDEA-022#84 and IDEA-022#85 wait on this answer. Row 84: a click on a cut name shows the full name for 5 to 10 seconds, and a second click cuts it again. Row 85: a double click on the directory name opens the folder in Finder.

Peter added five points on 2026-12-02, through the coordinator:

6. Can a mod get a right click, or a click with a modifier key (Control, Option, Cmd, Shift), at `StatusLine`, in both renderers? Which terminals keep a right click or a Cmd click for themselves?
7. Can a mod show an overlay or a menu with choices and get the choice back? The menu choices: open in Finder, open in Cursor, copy the path.
8. How does a process open a folder in Cursor, and how does the mod find out if Cursor is installed?
9. How can a mod copy a text to the clipboard, and does each terminal accept OSC 52 by default?
10. Does a click, a mouse event, or a menu of the mod interrupt, pause or cancel a running turn, take the input focus from the prompt, or change the prompt text? Does a hook with `$.process.run` or a timer delay the turn?

## Answer
The done condition: each of the ten points has an answer with a source (a type file line, a doc URL or a test run), or an explicit "not found" with the places searched. All ten points have one. The sources are the type file of Claude Code 2.1.334, the official docs of Claude Code and of the four terminals, and 14 local test sessions on Claude Code 2.1.334 with a throwaway probe mod. No test session sent a request to a model. This record gives facts. It makes no choice for rows 84 and 85.

The short answer:

- **Click at `StatusLine`: no.** The site draws only `Box`, `Text` and `Link`. It refuses `Button`, `Markdown` (with `onLinkPress`) and `Client`, the three elements that give a mod a click. No hook event reports a click there. This is true in both renderers and in each terminal.
- **Double click: no event anywhere.** A mod must time two clicks itself. Only a `Client` gets each press and release. A `Client` can stand at `AbovePrompt` (the band above the prompt), not at `StatusLine`.
- **Classic renderer: no click reaches Claude Code at all.** Claude Code turns on no mouse mode there, so the terminal keeps the mouse.
- **Open a folder: yes, two ways.** A `Link` with a `file://` URL at `StatusLine` is drawn as an OSC 8 link, and the terminal or Claude Code opens it on a click. Or a hook runs `/usr/bin/open <path>` (macOS) or `xdg-open <path>` (Linux) through `$.process.run`, with no dialog. But at `StatusLine` the mod never learns of the click, so it cannot start the second way from a click there.
- **Timer: yes.** `$.clock.after(ms, fn)` is a one-shot timer with `cancel()`. A test timer of 3000 ms fired at 3064 ms.
- **Menu: yes.** `$.ui.ask` (the engine's question dialog) and a pane of the mod's own, opened with `wait: true`, both return the choice. Both worked in both renderers.
- **Copy: yes.** `$.ui.copy({ text })` ran `pbcopy` and also wrote OSC 52. It returned `{ isCopied: true }`.
- **A running turn: no effect observed.** Clicks, a 5 s child process, a timer and the mod's pane during a 20 s turn did not interrupt or delay it. The keys typed after each click went into the prompt.

What this means for rows 84 and 85, as facts and not as a choice: a click behavior needs a clickable element at `AbovePrompt` (fullscreen only), or a plain `Link` at `StatusLine` that opens the folder with no mod code. A click on a `StatusLine` name cannot show the full name.

Words in this record:

- "The band" is the `AbovePrompt` site: rows of the mod above the prompt, with `[-]` at the right end.
- "Ghostty mode", "iTerm2 mode" and so on: the harness set `TERM_PROGRAM` (and `TERM`) to the value of that terminal. The harness is not the real terminal. It shows what Claude Code does, not what the terminal does.
- "Stand-in": a shell script named `open`, `xdg-open` or `pbcopy` first in the test `PATH`. It writes its arguments to a log and opens nothing.

### Point 1: mouse events in the mods API

| Name | What it gives | Where it can stand | Source |
|---|---|---|---|
| `Button` `onPress`, event `ui.press` | One press: a click, its hotkey, its action chord or Enter | Not at `StatusLine` (refused). Yes at `AbovePrompt` and in a `Pane` (tested) | index.d.ts:1562-1567, 1677; tests f2, f3 |
| `Markdown` `onLinkPress`, event `ui.press` with `e.link` | A plain single click on a link in its text, "where the surface reports clicks (the fullscreen terminal)" | Not at `StatusLine` (refused) | index.d.ts:8446-8454; test f3 |
| `Client` with `surface.onPointer`, posted to the hooks as `ui.message` | Each `down`, `move`, `up`, `enter`, `leave`, with `button` (`left`, `middle`, `right`) and `shift`, `alt`, `ctrl` | Not at `StatusLine` (refused). Yes at `AbovePrompt` (tested) | index.d.ts:1971-2027, 2168-2172; tests f4, f5, m1 |
| `Link` (`href`, `label`) | No event. "What a click opens is the surface's" | Yes at `StatusLine` | index.d.ts:8355-8379; test f3 |
| Hook event `ui.pointer` | A click on the `Backdrop` of the desktop and mobile apps only | Not the terminal | index.d.ts:22531-22560 |
| `Box` `hover` | Style changes under the pointer; "No hook runs and nothing crosses to the plugin" | | index.d.ts:1655-1662 (`ButtonProps.hover`), 1332 (`Box` hover) |

- Not found: an `onClick`, `onMouse`, `onDoubleClick` or a click count. Searched: the type file of 2.1.334 for `click`, `mouse`, `pointer`, `double`, `dblclick`, `clickCount`, `detail`, `press`.
- A double click is no event. The engine uses a double click for itself: it selects a word in fullscreen rendering, and a `Markdown` link press "lands once no double-click followed".
- Observed with a `Button` at `AbovePrompt`: a double click with 340 ms between the two presses gave one `ui.press`. With 640 ms between them it gave two. So two `Button` presses cannot make a double click.
- Observed with a `Client` at `AbovePrompt`: a double click with 160 ms between the presses gave `down`, `up`, `down`, `up`, each with a time. A mod can time a double click from these.

### Point 2: does a click reach the `StatusLine` site?

| Renderer | Mouse modes that Claude Code turns on | Click on a mod element at `StatusLine` |
|---|---|---|
| Fullscreen | 1000, 1002, 1003, 1006 (SGR) | Only a `Link` can be there. A click gives the mod no event. Claude Code acts on the link itself (point 3) |
| Classic | None | The terminal keeps the mouse. Injected click sequences reached no hook and changed nothing |

- The refusal text, the same for each element: "ui.render hook skipped: returned the wrong shape (a tree StatusLine refuses: Button in a StatusLine, which draws only Box, Text and Link: take it out)". The same text came for `Markdown` and `Client`. Then the engine draws its own statusline.
- A double click on plain `Text` at `StatusLine` in fullscreen rendering selected the word and copied it to the clipboard ("copied 9 chars to clipboard"). That is the `copyOnSelect` setting, on by default. The later tests turned it off.

### Point 3: an OSC 8 link to a folder

- Claude Code passes the link through at this site. The raw output held `\e]8;id=1jn2hl9;file:///…/row83/proj` in both renderers.
- In fullscreen rendering Claude Code captures the mouse, and it opened the link itself with `open -R -- <path>`. `-R` reveals the folder in Finder: it shows the parent folder with this folder selected. It does not open the folder.

What Claude Code did on a click on the `Link` in fullscreen rendering (stand-in log, about 560 ms after the click):

| Click | Ghostty mode | iTerm2 mode | kitty mode | Apple Terminal mode |
|---|---|---|---|---|
| Plain left | `open -R` | nothing | nothing | nothing |
| Double | nothing (word select) | nothing | nothing | nothing |
| Ctrl + left | `open -R` | `open -R` | `open -R` | nothing |
| Shift + left, Alt + left | `open -R` | not tested | not tested | not tested |
| Right, Ctrl + right | nothing | not tested | not tested | not tested |

What each real terminal does with an OSC 8 link, from its docs (not tested by hand):

| Terminal | OSC 8 | Gesture that opens a link | Opener |
|---|---|---|---|
| Ghostty | Yes (since July 2024) | Cmd + click on macOS, Ctrl + click on Linux. Under mouse capture it sends a Cmd click to the program as a plain click, and Claude Code opens the link | System opener (`open`, `xdg-open`) |
| kitty | Yes (`allow_hyperlinks yes`) | Plain click when the program has not grabbed the mouse. Shift + click or Ctrl + Shift + click also when grabbed | `open` on macOS, `xdg-open` on Linux |
| iTerm2 | Yes (since 3.1) | Cmd + click | File scheme: semantic history rules |
| Apple Terminal | Not found in the support list or in Apple's guide | Not found | Not found |

- So in the classic renderer a `file://` link works with no mod code in Ghostty, kitty and iTerm2, by the terminal's own gesture. In fullscreen rendering it works in Ghostty, and in kitty and iTerm2 by the gestures that pass the mouse capture. That a real terminal then opens a folder in Finder is not tested by hand.

### Point 4: open a folder from the mod

- `$.process.run(argv)` runs a command "on the host, run as the user the session runs as". It has no shell. No permission dialog showed in the tests.
- It rejects "in a background session whose folder is not trusted yet".
- Test: `/r83 run=path` ran `["open", <folder>]` and gave `exitCode: 0`. The engine found `open` through the session `PATH`: the stand-in got the call. So the mod must give the full path `/usr/bin/open`.
- A `Button` press ran the stand-in through `$.process.run` 19 ms after the press.
- `open <dir>` opens the folder in Finder (`man open`: "opens that directory in the Finder"). `open -R` reveals it.
- On Linux, `xdg-open <dir>` opens it "in the preferred application for files of that type", in a desktop session only.
- Not found: a mods API call that opens a URL or a path. `$.ui.open` opens a pane of the mod only.

### Point 5: a one-shot timer

`$.clock.after(ms, fn)` "Calls `fn` once after `ms` milliseconds; `cancel()` before then stops it". It returns a `Timer` with `cancel()`. In the tests a press set the full name, and `after(3000)` set the cut name again. The timer fired at 3064 ms and 3078 ms, and the band showed the change.

### Point 6: right click and modifier keys

- At `StatusLine` no click of any kind reaches the mod (points 1 and 2).
- At `AbovePrompt` a `Client` got each kind that the harness sent: right (`button: "right"`), shift, alt and ctrl (`shift: true`, `alt: true`, `ctrl: true`), and ctrl + right.
- Cmd cannot come through: "the terminal mouse protocol has no way to encode the `Cmd` key" (Claude Code docs).

What each terminal keeps for itself when a program captures the mouse:

| Terminal | Right click | Modifier clicks |
|---|---|---|
| Ghostty | Default `right-click-action` is `context-menu`. Whether a right click goes to the program under capture: not found in the docs | Shift is not sent by default (`mouse-shift-capture false`): it extends the selection. Cmd click goes to the program as a plain click |
| kitty | Goes to the program when grabbed (kitty maps `right press` only for "ungrabbed") | Shift + click and Ctrl + Shift + click stay with kitty (selection, links) |
| iTerm2 | Not found in the docs | Option turns off mouse reporting for the click. Ctrl + click opens the context menu unless "Ctrl-click reported to apps" is on. Cmd + click opens a link |
| Apple Terminal | Not found in Apple's guide | Fn gives a native selection (Claude Code docs) |

### Point 7: a menu with choices

| Way | How the choice comes back | Tested |
|---|---|---|
| `$.ui.ask(question, options)` | It resolves to the label chosen. The engine's AskUserQuestion dialog, 2 to 4 options, plus "Type something" and "Chat about this" | Fullscreen and classic: answer `"Cursor"` |
| `$.ui.open({ id, focus, wait: true })` and a `Pane` tree with `Button`s that call `$.ui.close({ id, value })` | `{ isPlaced: true, origin: { kind: "plugin" }, value }` | Fullscreen by a click, classic by the hotkey `3`: value `"copy"` |
| A `Select` element at the band or in a pane | Event `ui.select` | Not tested |
| `ContextMenu` component | | Desktop app only |

- The pane opened at the right side of the screen. Opened from a press during a turn, it did not take the keys (point 10).
- The trigger stays the problem at `StatusLine`: no click there can open the menu. A `Button` at the band can.

### Point 8: open a folder in Cursor

Facts on this Mac:

- Cursor 3.32.7 is at `/Applications/Cursor.app`, with the bundle ID `com.todesktop.230313mzl4w4u92`.
- `~/.local/bin/cursor` links to `/Applications/Cursor.app/Contents/Resources/app/bin/cursor`. That script sends `cursor <args>` to Cursor's Electron CLI (`Contents/Resources/app/out/cli.js`). `cursor agent` goes to `cursor-agent`.

Ways to open a folder (not run, as each would start Cursor):

```
/usr/bin/open -a Cursor <dir>
/usr/bin/open -b com.todesktop.230313mzl4w4u92 <dir>
cursor <dir>
```

Ways to find out if Cursor is installed:

| Check | Result here |
|---|---|
| `mdfind "kMDItemCFBundleIdentifier == 'com.todesktop.230313mzl4w4u92'"` | `/Applications/Cursor.app` |
| `$.fs.stat("/Applications/Cursor.app")`, or `which cursor` through `$.process.run` | Path found |
| `open -a <name>` with no such app | Exit code 1, "Unable to find application named 'NoSuchAppXyz'" |

- Linux: the `cursor` command on `PATH`. UNVERIFIED: how each Linux package of Cursor installs it.
- Not found: an official Cursor doc page for the `cursor` shell command. `cursor.com/docs/...` pages redirect to `docs.grok.com`.

### Point 9: copy a text

- `$.ui.copy({ text, surface })` returned `{ isCopied: true }` in both renderers. The engine ran `pbcopy` (the stand-in got the path on stdin) and also wrote OSC 52 (`\e]52;c;<base64>`) to the terminal.
- The type file warns: OSC 52 "does not report back". A terminal that drops it, with no clipboard tool on the machine, "still reads true".
- On a local session Claude Code uses `pbcopy` on macOS, and `wl-copy`, `xclip` or `xsel` on Linux. Over SSH it falls back to OSC 52. So a local copy does not need OSC 52.
- A mod can also run `pbcopy` or `wl-copy` itself through `$.process.run` with `stdin`.

| Terminal | OSC 52 write by default |
|---|---|
| Ghostty | Yes: "allow writing unconditionally" (`clipboard-write`) |
| kitty | Yes: `clipboard_control` allows `write-clipboard` |
| iTerm2 | No: blocked until "Applications in terminal may access clipboard" is on. `/terminal-setup` turns it on |
| Apple Terminal | Not found in Apple's guide |

### Point 10: the clicks and a running turn

Test: a local stub answered the turn with 20 text deltas, one each second. During the turn the harness typed `DRAFT` into the prompt, then:

1. Clicked the `Link` at `StatusLine`. Claude Code ran `open -R`.
2. Double clicked and right clicked the `Link`.
3. Clicked the band `Button`: a 5 s child process (`/bin/sleep 5`), the stand-in `open`, and a 3 s `clock.after`. Typed `X`.
4. Clicked the band `MENU` Button: the pane opened. Typed `Y`. Clicked "Copy the path" in the pane. Typed `Z`.

| Check | Run with clicks (t1, t3) | Control run, no clicks (t2c) |
|---|---|---|
| Turn end seen on screen after submit | 20934 ms, 20931 ms | 20991 ms |
| Spinner shown from 2 s to the end | Yes | Yes |
| Interrupt mark | None | None |
| Deltas of the stub | 20, 1 s apart, no gap | 20 |
| Prompt text at the end | `DRAFTXYZ` | |
| Mod events in the turn | `ui.press` 42 ms after the click; process done at 5057 ms; timer at 8086 ms; menu value `"copy"`; `ui.copy` true | |

- The keys typed after a band click, and while the pane was open, went into the prompt. The prompt text stayed.
- The one key that can interrupt a turn is Escape. A design that needs Escape to close a menu during a turn can cancel the turn. Not tested.
- `$.ui.ask` during a turn was not tested. Its dialog takes the keyboard while it shows.

## Findings

Capability check:

- The Skill tool loaded `brain:source-driven-development`. Its source hierarchy, retrieval safety and citation rules are applied. Source: /Users/peterkloss/.claude/plugins/cache/acmelabs/brain/0.13.0/skills/source-driven-development/SKILL.md, checked 2026-12-02.
- The installed Claude Code is 2.1.334, and the type file names it: "Written by Claude Code 2.1.334". Source: local run of `claude --version`; /Users/peterkloss/Dev/ACMElabs/brain-statusline-mod/.claude-plugin/types/claude-code/index.d.ts:1, checked 2026-12-02.
- `curl` fetched the Claude Code docs pages `fullscreen.md`, `statusline.md`, `settings-reference.md` and `terminal-config.md` with HTTP 200, last-modified Wed, 02 Dec 2026 05:07 to 05:22 GMT. Source: /Users/peterkloss/Dev/ACMElabs/brain-statusline-scratch/session-5/row83/docs/*.headers, checked 2026-12-02.

The type file (Claude Code 2.1.334):

- The `StatusLine` site: "A hook rewrites `text` alone, answers an empty Box to hide it, or draws its own Box, Text and Link; it never takes the keys." The 2.1.333 copy has the same text at line 15333. Source: /Users/peterkloss/Dev/ACMElabs/brain-statusline-mod/.claude-plugin/types/claude-code/index.d.ts:15370-15372, checked 2026-12-02.
- The `StatusLine` `text` prop: "It alone may hold escape sequences: SGR styles and OSC 8 links are drawn, any other is dropped". Source: index.d.ts:15388-15389, checked 2026-12-02.
- `Button`: "a click, a `hotkey`, the chord for its `action`, or Enter under the focus raises `ui.press`, its bottom `onPress`". Source: index.d.ts:1562-1567, 1677, checked 2026-12-02.
- `Link`: "an OSC 8 span on the terminal (else its text then the URL in dim) … What `href` spells is the plugin's own; what a click opens is the surface's". Source: index.d.ts:8355-8362, checked 2026-12-02.
- `Markdown` `onLinkPress`: "A press is a plain single click where the surface reports clicks (the fullscreen terminal): it opens nothing and lands once no double-click followed; a ctrl, alt or terminal-kept cmd click opens it as before". Source: index.d.ts:8446-8454, checked 2026-12-02.
- `Client` pointer events: types `down`, `move`, `up`, `enter`, `leave`, with `button` and `shift`, `alt`, `ctrl`. "After a `down` in the region the instance holds the pointer until the `up`". Source: index.d.ts:1971-2027, checked 2026-12-02.
- `surface.onPointer`: "Sets the instance's pointer listener (one; a later call replaces it)". Source: index.d.ts:2168-2172, checked 2026-12-02.
- `ui.pointer`: "what the pointer did on the backdrop", `surface` "`desktop` or `mobile`", `component: 'Backdrop'`, `type: 'click'`. Source: index.d.ts:22531-22560, checked 2026-12-02.
- The band takes a click: "The person collapses the band (ctrl+x ctrl+a, `[-]`) or focuses it (a click, ctrl+x tab): an Input types, a Button arms the hotkeys". Source: index.d.ts:15466-15468, checked 2026-12-02.
- `ContextMenu`: "Raised on the desktop surface only". Source: index.d.ts:15802, checked 2026-12-02.
- `$.ui.ask`: "Asks the user `question` in the engine's own AskUserQuestion dialog and resolves to the label they chose, or the text typed under 'Other'". Source: index.d.ts:3182-3196, checked 2026-12-02.
- `$.ui.open` `wait`: "The call resolves once the pane has closed, with whose close it was and the `value` it carried". Source: index.d.ts:10806-10825; `UiOpenResult` at 22408-22423, checked 2026-12-02.
- `$.ui.copy`: "Puts `text` on the clipboard of a surface the session draws on … The terminal writes as `/copy` does". `UiCopyResult`: "OSC 52 does not report back: a terminal that drops it, with no tool on the machine (pbcopy, wl-copy, xclip, PowerShell, tmux's buffer), still reads true". Source: index.d.ts:3390-3402, 21915-21923, checked 2026-12-02.
- `$.process`: "Commands on the host, run as the user the session runs as. CLI only." `run` "Runs a command on the host by its argument vector (no shell)". Source: index.d.ts:4954-4976, checked 2026-12-02.
- "In a background session whose folder is not trusted yet, a call rejects where it would start a program". Source: index.d.ts:3053-3054, checked 2026-12-02.
- `$.clock.after`: "Calls `fn` once after `ms` milliseconds; `cancel()` before then stops it." `TimerCall = (ms, fn) => Timer`, `Timer = { cancel }`. Source: index.d.ts:4860-4865, 20282-20295, checked 2026-12-02.
- The hooks module rule found in the first test run: the engine refused the module because `$` was passed to a function that was not declared at the top of the file. Source: test f1 screen, /Users/peterkloss/Dev/ACMElabs/brain-statusline-scratch/session-5/row83/out/f1-02-160x30-sl=text.txt, checked 2026-12-02.

Test runs (Claude Code 2.1.334, Bun harness of RES-289 with `@xterm/headless`, 160 by 30, throwaway `CLAUDE_CONFIG_DIR`, dummy `ANTHROPIC_API_KEY`, `ANTHROPIC_BASE_URL` set to a closed local port or to the local stub). Tools and outputs are in /Users/peterkloss/Dev/ACMElabs/brain-statusline-scratch/session-5/row83/.

- Run f2 (`bun run.ts f2 full ghostty sl=text sl=button`): `StatusLine` refused `Button` with the text quoted in point 2. A double click on `PLAINTEXT` showed "copied 9 chars to clipboard". `/r83 run=path` ran `["open", <folder>]` with exit code 0 and the stand-in got it. Source: out/f2-actions.txt, out/f2-04-160x30-sl_text-after-dblclick.txt, log/open-calls.txt, checked 2026-12-02.
- Run f3 (`bun run.ts f3 full ghostty sl=md sl=link sl=client ap=button`): `StatusLine` refused `Markdown`. The `Link` drew with an OSC 8 `file://` span. A plain click on it made Claude Code run `open -R -- <folder>` after 558 ms; a double click ran nothing; a ctrl click ran `open -R` after 562 ms. No mod event came for any `Link` click. The band `Button` gave `ui.press` 43 ms after a click; a double click with 120 ms gave one press; `clock.after(3000)` fired at 3064 ms. Source: out/f3-actions.txt, log/open-calls.txt, log/events-f3.json, checked 2026-12-02.
- Run f4 (`bun run.ts f4 full ghostty sl=client`): "a tree StatusLine refuses: Client in a StatusLine, which draws only Box, Text and Link: take it out". Source: out/f4-actions.txt and its snapshots, checked 2026-12-02.
- Run f5 (`bun run.ts f5 full ghostty ap=client`): a single click gave `down` and `up`; a double click with 120 ms gave `down`, `up`, `down`, `up` at 19, 59, 180 and 221 ms. Source: out/f5-actions.txt, checked 2026-12-02.
- Runs f6g300 and f6g600 (`GAP=300` and `GAP=600`, `ap=button`): one press for 340 ms between the presses; two presses (42 ms and 684 ms) for 640 ms. Source: out/f6g300-actions.txt, out/f6g600-actions.txt, checked 2026-12-02.
- Run c1 (`bun run.ts c1 classic ghostty sl=text sl=link ap=button ap=client`): the DEC modes in the output were only 1004, 2004, 2026, 2031 and 25: no mouse mode. No `ui.press`, no `ui.message`, no `open` call came from a click. The OSC 8 `file://` span was in the output. `viewport.isFullscreen` was false. Source: out/c1-actions.txt, log/events-c1.json, checked 2026-12-02.
- Runs f7 (`bun run.ts f7-<mode> full <mode> sl=link` for `iTerm.app`, `Apple_Terminal`, `kitty`): a plain click and a double click ran nothing; a ctrl click ran `open -R` in iTerm2 mode (563 ms) and kitty mode (561 ms), and nothing in Apple Terminal mode. Each session turned on mouse modes 1000, 1002, 1003 and 1006. Source: out/f7-*-actions.txt, log/open-calls.txt lines 24 and 29, checked 2026-12-02.
- Run m1 (`bun run2.ts m1 full ghostty`): on the `Link`, shift, alt and ctrl left clicks each ran `open -R`; right and ctrl right ran nothing. The band `Client` got right, shift, alt, ctrl and ctrl right with the flags. `$.ui.ask` returned `"Cursor"`. The pane menu returned `{ isPlaced: true, origin: { kind: "plugin" }, value: "copy" }`. `$.ui.copy` returned `{ isCopied: true }`; the `pbcopy` stand-in got the path; the output held 2 OSC 52 writes. Source: out/m1-actions.txt, log/pbcopy-calls.txt, checked 2026-12-02.
- Run m2 (`bun run2.ts m2 classic ghostty`): no click event; `$.ui.ask` returned `"Cursor"`; the pane menu, picked by its hotkey `3`, returned `value: "copy"`; `$.ui.copy` gave `isCopied: true`, `pbcopy` and 2 OSC 52 writes. Source: out/m2-actions.txt, checked 2026-12-02.
- Runs t1, t3 and t2c (`bun stub.ts`, then `bun run3.ts t1 full clicks`, `t2c full control`, `t3 full clicks`): the results in the point 10 table. The prompt row read `❯ DRAFTXYZ` at the end of t1. Source: out/t1-actions.txt, out/t1-04-160x30-end.txt, out/t2c-samples.txt, out/t3-samples.txt, log/stub-log.txt, checked 2026-12-02.

The Claude Code docs:

- "Some macOS terminals forward `Cmd`+click to the running app instead of opening the link themselves, and the terminal mouse protocol has no way to encode the `Cmd` key, so Claude Code receives a plain click. In Ghostty, and in Warp on macOS, Claude Code detects this and lets a plain click on a link open it". Source: https://code.claude.com/docs/en/fullscreen.md#use-the-mouse, checked 2026-12-02.
- "When Claude Code handles the click, file paths in tool output … open in your file manager with the file selected." "On Linux and WSL, clicking a file path needs a file manager that provides the `org.freedesktop.FileManager1` D-Bus interface". Source: https://code.claude.com/docs/en/fullscreen.md#use-the-mouse, checked 2026-12-02.
- "Double-click selects a word". Source: https://code.claude.com/docs/en/fullscreen.md#use-the-mouse, checked 2026-12-02.
- The native-selection keys: "Terminal.app: `Fn`", "iTerm2: `Option`", "Most other terminals: `Shift`". Source: https://code.claude.com/docs/en/fullscreen.md, checked 2026-12-02.
- Clipboard: "macOS: `pbcopy`", "Linux: `wl-copy` on Wayland, or `xclip` or `xsel` on X11", "Over SSH it falls back to OSC 52 escape sequences." "iTerm2 blocks it until you turn on Settings → General → Selection → Applications in terminal may access clipboard; running `/terminal-setup` in iTerm2 enables this for you". Source: https://code.claude.com/docs/en/fullscreen.md, checked 2026-12-02.
- `copyOnSelect`: "Copy text to your clipboard automatically when you finish selecting it with the mouse in fullscreen rendering". Source: https://code.claude.com/docs/en/settings-reference.md#copyonselect, checked 2026-12-02.
- Statusline links: "use OSC 8 escape sequences to make text clickable (Cmd+click on macOS, Ctrl+click on Windows/Linux)". Source: https://code.claude.com/docs/en/statusline.md#what-your-script-can-output, checked 2026-12-02.

The terminal docs:

- Ghostty `link-url`: "URLs are matched on hover with control (Linux) or command (macOS) pressed and open using the default system application". Source: https://ghostty.org/docs/config/reference#link-url, etag "fdb856f7f55a691fb585ce39405f2ee6", checked 2026-12-02.
- Ghostty `mouse-shift-capture`: "The default value of `false` means that the shift key is not sent with the mouse protocol and will extend the selection". Source: https://ghostty.org/docs/config/reference#mouse-shift-capture, checked 2026-12-02.
- Ghostty `right-click-action`: "The default value is `context-menu`". Source: https://ghostty.org/docs/config/reference#right-click-action, checked 2026-12-02.
- Ghostty `clipboard-write`: "The default is to allow clipboard reading after prompting the user and allow writing unconditionally". Source: https://ghostty.org/docs/config/reference#clipboard-write, checked 2026-12-02.
- kitty: "grabbed refers to when the program running in the terminal has requested mouse events." `mouse_map shift+left click grabbed,ungrabbed mouse_handle_click selection link prompt`; `mouse_map ctrl+shift+left release grabbed,ungrabbed mouse_handle_click link`; `mouse_map right press ungrabbed mouse_selection extend`. Source: https://sw.kovidgoyal.net/kitty/conf/#mouse-actions, last-modified Fri, 27 Nov 2026 16:03:16 GMT, checked 2026-12-02.
- kitty `allow_hyperlinks yes`: "Process hyperlink escape sequences (OSC 8)". `open_url_with default` uses "the Operating System's default URL handler (open on macOS and xdg-open on Linux)". `clipboard_control write-clipboard write-primary read-clipboard-ask read-primary-ask`: "The default is to allow writing to the clipboard". Source: https://sw.kovidgoyal.net/kitty/conf/, checked 2026-12-02.
- iTerm2 "Enable mouse reporting": "applications may choose to receive information about the mouse. This can be temporarily disabled by holding down Option". Source: https://iterm2.com/documentation-preferences-profiles-terminal.html, last-modified Wed, 25 Nov 2026 20:45:01 GMT, checked 2026-12-02.
- iTerm2 "Ctrl-click reported to apps, does not open menu: If enabled, ctrl-click will be sent to applications that support Xterm mouse reporting". "Cmd-Click Opens Filename/URL". Source: https://iterm2.com/documentation-preferences-pointer.html, checked 2026-12-02.
- iTerm2 OSC 8: "VTE and iTerm2 support OSC 8 for defining hyperlinks … To open a link, hold Command and click the link". Source: https://iterm2.com/documentation-one-page.html (Anchor (OSC 8)), checked 2026-12-02.
- iTerm2 "Applications in terminal may access clipboard: If enabled, clipboard access will be granted via escape code to programs running in iTerm2". Source: https://iterm2.com/documentation-preferences-general.html, checked 2026-12-02.
- Apple Terminal: "By default, each new Terminal window has the Allow Mouse Reporting option selected. When Allow Mouse Reporting is selected in Terminal and mouse reporting is enabled in an app running in Terminal, mouse events are reported to that app". Source: https://support.apple.com/guide/terminal/trmlc69728a5/mac (macOS 27), checked 2026-12-02.
- The community list of OSC 8 support names Ghostty (PR 1928, 2024-07-07), iTerm2 3.1 and kitty 0.19, and does not name Apple Terminal. This is a secondary source, not the vendor's. Source: https://github.com/Alhadis/OSC8-Adoption/ (README etag 5dda3bc1…), checked 2026-12-02.

The system tools:

- `man open`: "open '/Volumes/Macintosh HD/Applications/'" "opens that directory in the Finder"; "-R Reveals the file(s) in the Finder instead of opening them"; "-a application Specifies the application to use"; "-b bundle_identifier". Source: local `man open`, macOS 27.2.1, checked 2026-12-02.
- `/usr/bin/open -a NoSuchAppXyz /tmp` printed "Unable to find application named 'NoSuchAppXyz'" and exited 1. Source: local run, checked 2026-12-02.
- `xdg-open` "opens a file or URL in the user's preferred application … If a file is provided the file will be opened in the preferred application for files of that type … xdg-open is for use inside a desktop session only". Source: https://portland.freedesktop.org/doc/xdg-open.html, last-modified Sun, 04 Oct 2015, checked 2026-12-02.
- Cursor on this Mac: `/Applications/Cursor.app`, `CFBundleIdentifier` `com.todesktop.230313mzl4w4u92`, `CFBundleShortVersionString` 3.32.7; `~/.local/bin/cursor` links to `Contents/Resources/app/bin/cursor`, which runs `ELECTRON_RUN_AS_NODE=1 Cursor cli.js "$@"`. `mdfind` with the bundle ID found the app. Source: local `PlistBuddy`, `ls -la`, `mdfind` and the script text, checked 2026-12-02.
- Not found: an official Cursor doc page for the `cursor` shell command. `https://cursor.com/docs/configuration/shell` and `https://docs.cursor.com/en/configuration/shell` redirected to `docs.grok.com`. Source: `curl -L`, checked 2026-12-02.

Side effects of the tests:

- Run f2 copied the word `PLAINTEXT` to the real macOS clipboard by a double click, before `copyOnSelect` was off. No other test touched the clipboard, Finder or Cursor: the stand-ins took each `open` and `pbcopy` call. Source: /Users/peterkloss/Dev/ACMElabs/brain-statusline-scratch/session-5/row83/out/f2-04-160x30-sl=text-after-dblclick.txt, log/open-calls.txt and log/pbcopy-calls.txt, checked 2026-12-02.

## Follow-ups
- Peter's hand test in each real terminal: does a Cmd click (Ghostty, iTerm2), a plain or Shift click (kitty) on a `file://` link at `StatusLine` open the folder in Finder, in each renderer? The harness cannot show what the real terminal does.
- Does a right click reach the program under mouse capture in Ghostty, iTerm2 and Apple Terminal, or does the terminal show its context menu? The docs do not say.
- If rows 84 and 85 want a click on a name, where does the clickable name go: the band (`AbovePrompt`), or `BesidePrompt` with a floating `Client`? Both are fullscreen only. `BesidePrompt` was not tested.

## Next action
None.
