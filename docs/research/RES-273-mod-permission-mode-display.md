---
id: RES-273
status: resolved # in-progress | resolved
kind: task
from: IDEA-022#15 # a row (IDEA-NNN#NN, SPEC-NNN#NN), an idea or spec (IDEA-NNN, SPEC-NNN), or user
date: 2026-12-01
outcome: answered
---
# RES-273: Test: the permission mode in the statusline, and hiding it in the hint line

## Question
Can a mod show the permission mode (such as "auto mode on") in the statusline row, and can it stop Claude Code from drawing the mode where it draws it now, in the hint line under the statusline (`⏵⏵ auto mode on (shift+tab to cycle)`)? Peter wants the mode in the statusline only if it then shows in one place only. This is for IDEA-022#16 and the spec that follows.

## Answer
The completion condition was: each part below is observed on the screen of a real interactive session of Claude Code, with a throwaway mod loaded by `--plugin-dir`, or it is marked UNVERIFIED. All four parts are observed, on Claude Code 2.1.334, at 200 by 50. The installed Claude Code was 2.1.334, not the 2.1.333 of RES-270.

**Conclusion (part 4): yes, but only with a workaround, and only in fullscreen rendering.** The mod can show the mode in the statusline row. No prop, site or setting removes Claude Code's own mode label from the hint line. A cover does hide it: the `PromptHint` hook draws a `Box` out of the flow and paints it over the label. With the cover, the label was on the screen only for 102 ms at the session start. In the classic renderer the cover does not work and the label stays.

The exact hooks:

1. `on("ui.render", { component: "StatusLine" }, ...)` draws the pill row. It calls `$.state.get({ plugin: "engine", key: "mode" })` while it draws. That call makes Claude Code draw the row again on each mode change.
2. `on("ui.render", { component: "PromptHint" }, ...)` answers a tree with the cover (the code is below).
3. `on("state.set", { plugin: "engine", key: "mode" }, ...)` is not necessary for the display. It is the way to hear a change outside a draw.

The cover that passed all tests (variant `cover3` of the probe):

```tsx
// LABELS: default '⏸ manual mode on', acceptEdits '⏵⏵ accept edits on',
//         plan '⏸ plan mode on', auto '⏵⏵ auto mode on'
on('ui.render', { component: 'PromptHint' }, async ($, e, next) => {
  const { Box, Text } = $.ui.resolve(e)
  const { value: mode } = await $.state.get({ plugin: 'engine', key: 'mode' })
  const label = LABELS[mode]
  // hints: e.props.hint without the mode words and '(shift+tab to cycle)'
  const cover = (
    <Box position="absolute" top={0} left={-60} width={60}>
      <Text>{' '.repeat(60)}</Text>
    </Box>
  )
  // Shell mode, or a mode with an unknown label: the hints stay in the flow.
  if (!label || e.props.hint.startsWith('! '))
    return <Box>{cover}<Text dimColor>{hints}</Text></Box>
  // Else: the hints at column 2, where the label was.
  return (
    <Box>
      {cover}
      <Box position="absolute" top={0} left={-(label.length + 3)} width={Math.max(1, hints.length)}>
        <Text dimColor>{hints}</Text>
      </Box>
    </Box>
  )
})
```

**Part 1, read.** A mod reads the mode with `$.state.get({ plugin: "engine", key: "mode" })`, which answers `{ value, version }`. It hears each change with `on("state.set", { plugin: "engine", key: "mode" }, ...)`, with `value` and `previous`. The mod declares nothing for this; `claude plugin validate` lists the read from the source. A row that reads the mode while it draws showed the new mode 300 ms after shift+tab, with no call to `$.ui.invalidate`. The cycle of the test session was `default`, `acceptEdits`, `plan`, `auto`, then `default` again.

**Part 2, hide.** Each result below was the same in the idle state, with a draft in the prompt box, and 300 ms after a shift+tab.

| Way | Label `<symbol> <mode> on` | `(shift+tab to cycle)` | What else |
|---|---|---|---|
| `PromptHint`: empty `Box` | stays | gone | The hints are gone. The line reads `⏸ manual mode on · `. |
| `PromptHint`: own tree | stays | gone | The tree draws after the label and ` · `. |
| `PromptHint`: `hint` as an empty string or one space | stays | gone | Same as the empty `Box`. |
| `PromptHint`: `hint` as own text | stays | gone | Same as the own tree. |
| `PromptHint`: tree with a `Box` out of the flow, moved left (the cover) | gone | gone | The hook draws the hints itself. Fullscreen only. |
| `PromptHint`: the cover around the engine's own drawing (`next(e)`) | stays | stays | The line is unchanged. |
| `SessionMode`: empty `Box`, own tree, changed `modes` | stays | stays | This site draws at the right end of the statusline row. |
| `StatusLine`: a `Box` out of the flow, moved one row down | stays | stays | The `Box` does not show. |
| `BesidePrompt`: a floating `Box` | stays | stays | The float reaches only the 40 columns at the right end. |
| A setting or an environment variable | none found | none found | The docs name none. `statusLine.hideVimModeIndicator` does this for the vim mode only. This row is from the docs, not from a screen. |

`Underlay` is UNVERIFIED by test. The type file says "The interface always wins, whatever the tree says", so it cannot cover text.

**Part 3, cost of the cover.**

- The hints do not disappear if the hook draws them from the `hint` prop. `? for shortcuts`, `← for agents`, `esc to interrupt` and `1 shell · ↓ to manage` all showed, at column 2.
- The pill for a background task loses its look. Claude Code draws `1 shell` in cyan and inverts it when the down arrow selects it. Under the cover it is plain gray text. The down arrow still works: the text changed to `enter to view tasks`.
- `(shift+tab to cycle)` is in the `hint` prop. The hook keeps it or drops it.
- The row keeps its height: with an empty cover, row 49 was blank and the statusline row did not move. One exception: in shell mode Claude Code draws no label, and a tree with nothing in the flow made the row disappear. The code above keeps the hints in the flow there.
- `Press Ctrl-C again to exit` and `! for shell mode` are not changed.
- The label shows for a short time in three cases. At the session start it showed for 102 ms. A cover with the exact width of the label showed `⏵⏵` for 15 ms on a mode change; the wide cover above showed nothing. A hook that passes (`next(e)`) in shell mode showed the label for 10 to 13 ms when shell mode ended; the code above does not pass.
- The cover depends on three things that the type file does not promise: Claude Code paints its label before the hook's tree; the width of each label (only for the hints at column 2); and the text `! for shell mode`. A new Claude Code version can change each of them.
- In the classic renderer the cover is cut at the site. The label stayed and the hints were lost. A mod must pass there. `e.viewport.isFullscreen` tells the renderer; the probe did not test a hook with that check.

**What stays unknown.** No session ran a model turn, so the hint line during a turn is not observed under the cover; `esc to interrupt` was observed while a shell command ran. The labels of `bypassPermissions` and `dontAsk` are not observed. A dialog over the footer is not tested. The terminal was an emulator, as in RES-270.

## Findings
- Method: the pseudo-terminal harness of RES-270 started `claude --plugin-dir <throwaway mod> --model haiku` at 200 by 50, in fullscreen rendering (`"tui": "fullscreen"`, `CLAUDE_CODE_NO_FLICKER=1`), with a throwaway `CLAUDE_CONFIG_DIR`, a dummy `ANTHROPIC_API_KEY` and no `statusLine` command. Shift+tab was the key sequence ESC `[` `Z`. A command of the probe (`/mv`) changed the variant inside a session. 11 sessions ran. No session made a model call. Source: local test on Claude Code 2.1.334, checked 2026-12-01.
- The type file names the engine state key `mode`: "The permission mode, as settings spell it (`default`, `plan`)". The engine's values are "read-only under `{ plugin: "engine", key }`". A hook hears a change "by naming `state.set`, `plugin: "engine"` and the `key` by literals, if its mod may read the value". Source: `claude-code/index.d.ts` written by Claude Code 2.1.334 lines 7113-7135, checked 2026-12-01.
- The read call is `$.state.get(ref)`, which resolves to `{ value, version }`. The type file says: "A `get` made while a `ui.render` hook draws subscribes that instance: a later `set` draws it again, nobody calling `$.ui.invalidate`". Source: `claude-code/index.d.ts` written by Claude Code 2.1.334 lines 4782-4808, checked 2026-12-01.
- The mods docs pages do not describe the engine's `mode` value. A search of the interface, reference and API pages for the engine's state values and for the permission mode found only the row of the sites `InfoNotice`, `SessionMode` and `PromptHint`. Source: https://code.claude.com/docs/en/plugins/mods/interface.md , https://code.claude.com/docs/en/plugins/mods/reference.md and https://code.claude.com/docs/en/plugins/mods/api.md , checked 2026-12-01.
- The mod needs no declaration to read the mode. The probe's `plugin.json` holds only a name, a version and a description. `claude plugin validate` passed and listed `state reads: engine.mode` by itself, from the literals in the source. Source: local run on Claude Code 2.1.334, checked 2026-12-01.
- `$.state.get({ plugin: "engine", key: "mode" })` in the `session.start` hook answered `{ "value": "default", "version": 1 }`. Source: local test on Claude Code 2.1.334, run `mode-read`, checked 2026-12-01.
- Each shift+tab raised one `state.set` event to the mod, with `value` and `previous`: `acceptEdits` from `default`, `plan` from `acceptEdits`, `auto` from `plan`, `default` from `auto`. A `$.state.get` inside that hook answered the new value, and the version went up by one each time. Source: local test on Claude Code 2.1.334, run `mode-read`, checked 2026-12-01.
- The cycle of the test session has four modes. The values and Claude Code's own labels in the hint line are: `default` with `⏸ manual mode on`, `acceptEdits` with `⏵⏵ accept edits on (shift+tab to cycle)`, `plan` with `⏸ plan mode on (shift+tab to cycle)`, `auto` with `⏵⏵ auto mode on (shift+tab to cycle)`. Source: local test on Claude Code 2.1.334, run `mode-read`, checked 2026-12-01.
- The type `PermissionMode` also names `bypassPermissions` and `dontAsk`. The test session did not offer them in the cycle. Source: `claude-code/index.d.ts` written by Claude Code 2.1.334 line 10857, and the run `mode-read`, checked 2026-12-01.
- A `StatusLine` hook that calls `$.state.get` while it draws showed the new mode with no `$.ui.invalidate`. The row read `MODEPILL get=acceptEdits@v2` after the first shift+tab and followed each later change. The hook ran one time for each change (8 draws for 6 changes and 2 at the start). Source: local test on Claude Code 2.1.334, run `mode-read`, checked 2026-12-01.
- The change is on the screen fast. A snapshot 300 ms after a shift+tab showed the new mode in the mod's row and in the hint line. The same held with a draft in the prompt box. Source: local test on Claude Code 2.1.334, snapshot `mode-read-draft-tab-300ms`, checked 2026-12-01.
- A `StatusLine` hook that does not call `$.state.get` while it draws is not drawn again on a mode change. With no `$.ui.invalidate`, its row kept the old text through four changes. With `$.ui.invalidate('ui.render')` in the `state.set` hook, the row showed the new mode 300 ms after the shift+tab. Source: local test on Claude Code 2.1.334, runs `mode-other1` (snapshots `bp_none_sl_heard-*`) and `mode-pill1` (snapshots `heard-inv-*`), checked 2026-12-01.
- No `config.set` event came with a shift+tab. Source: local test on Claude Code 2.1.334, run `mode-read`, checked 2026-12-01.
- The `hint` prop of `PromptHint` does not hold the mode label in the steady state. In `default` mode it was `? for shortcuts · ← for agents` while the screen showed `⏸ manual mode on · ? for shortcuts · ← for agents`. In the other modes it was `(shift+tab to cycle)` while the screen showed `⏵⏵ accept edits on (shift+tab to cycle)`. At the moment of a shift+tab one draw got the words of the label in `hint` (`accept edits on (shift+tab to cycle)`), 1 ms before the next draw. Source: local test on Claude Code 2.1.334, run `mode-read`, checked 2026-12-01.
- The type file says of `PromptHint`: "On the terminal, until a new answer lands the last keeps its row; before any, the permission mode alone, or the line already on screen". Source: `claude-code/index.d.ts` written by Claude Code 2.1.334 lines 15332-15333, checked 2026-12-01.
- Five answers of a `PromptHint` hook kept the label. An empty `Box` drew `⏸ manual mode on · ` and `⏵⏵ accept edits on · `. A tree with the text `MYHINT` drew `⏵⏵ accept edits on · MYHINT`. A `hint` rewritten to an empty string or to one space drew the same as the empty `Box`. A `hint` rewritten to `MYHINT` drew the same as the tree. This held in the four modes, with a draft, and 300 ms after a shift+tab. Source: local test on Claude Code 2.1.334, run `mode-hint1`, checked 2026-12-01.
- Each of the five answers removed `(shift+tab to cycle)`, `? for shortcuts` and `← for agents`, because these are the `hint` prop. The engine put ` · ` after its label in their place. Source: local test on Claude Code 2.1.334, run `mode-hint1`, checked 2026-12-01.
- A `SessionMode` hook does not change the label. An empty `Box`, an own tree, an empty `modes` list and an added mode all left `⏵⏵ accept edits on (shift+tab to cycle)` as it was. The own tree and the added mode drew at the right end of the statusline row (`MYSM`, `MYMODE`), not in the hint line. The `modes` prop was an empty list in the test session. Source: local test on Claude Code 2.1.334, run `mode-other1`, checked 2026-12-01.
- The type file says of `SessionMode`: "The dim mode labels at the right of the prompt footer (`focus`, `memory paused`), joined by ` & `". Source: `claude-code/index.d.ts` written by Claude Code 2.1.334 lines 15309-15323, checked 2026-12-01.
- A `Box` with `position: "absolute"`, `top: 0`, `left: -22` and `width: 30` in the `PromptHint` tree painted over the label. Row 49 showed only the 30 `X` characters of the `Box`; the label and the tree's own `MYHINT` were gone from the screen. Source: local test on Claude Code 2.1.334, run `mode-other1`, snapshots `sm_none_hint_absLeft-*`, checked 2026-12-01.
- The type file says of `position: "absolute"`: "leaves the flow, as in CSS: placed against its parent by the offsets, no room among its siblings, painted over those before it", and "Clipped, pointer and paint, by the region its site is in (viewport, pane, band), by the site itself on the main screen or export and, on the terminal, while a dialog is open". Source: `claude-code/index.d.ts` written by Claude Code 2.1.334 lines 1338-1344, checked 2026-12-01.
- A cover of plain spaces hides the label. A `PromptHint` tree that held only a `Box` with `position: "absolute"`, `top: 0`, `left: -60`, `width: 60` and a `Text` of 60 spaces left row 49 with no character in the four modes, with a draft, and 300 ms after a shift+tab. The mod's row stayed on row 48, so the hint line kept its height. Source: local test on Claude Code 2.1.334, run `mode-cover1`, snapshots `hint_absBlank-*`, checked 2026-12-01.
- The cover can put its own text at column 2. With `left` set to minus the width of the label and its ` · ` (19 columns for `default`, 21 for `acceptEdits`, 17 for `plan`, 18 for `auto`), the text `OWNHINTS mode=<mode>` started at column 2 in each mode. Source: local test on Claude Code 2.1.334, run `mode-cover1`, snapshots `hint_absShift-*`, checked 2026-12-01.
- A tree that holds the cover and the engine's own drawing (the answer of `next(e)`) did not hide the label: the screen showed the engine's line unchanged. No `ui.fault` event came. Source: local test on Claude Code 2.1.334, run `mode-cover1`, snapshots `hint_absNext-*`, checked 2026-12-01.
- A `Box` with `position: "absolute"` and `top: 1` in the `StatusLine` tree did not reach the hint line. Row 49 kept the label and no `Y` character of the `Box` was on the screen. Source: local test on Claude Code 2.1.334, run `mode-other1`, snapshots `hint_none_sl_absDown-*`, checked 2026-12-01.
- A floating `Box` of a `BesidePrompt` cell painted on rows 48 and 49, but only in the 40 columns at the right end (`floatColumns: 40`). The label is at the left end, so the float does not reach it. Source: local test on Claude Code 2.1.334, run `mode-other1`, snapshots `sl_get_bp_float-*`, checked 2026-12-01.
- The type file says of `Underlay`: "The interface always wins, whatever the tree says". No run tested this site. Source: `claude-code/index.d.ts` written by Claude Code 2.1.334 line 16019, checked 2026-12-01.
- The settings reference names no setting that hides the mode label or the hint line. Two keys are about the footer, and both only add or remove a badge with a link: `footerLinksRegexes` and `prStatusFooterEnabled`. A search for `shift+tab`, `hint line`, `mode label` and `mode indicator` found three lines: `disableAutoMode` (it removes auto mode from the cycle), the spinner tips, and `statusLine`. Source: https://code.claude.com/docs/en/settings-reference.md , checked 2026-12-01.
- The environment variables page names no variable for the mode label. The same search found no line, and the one line with `footer` is about links (`FORCE_HYPERLINK`). Source: https://code.claude.com/docs/en/env-vars.md , checked 2026-12-01.
- The `statusLine` setting has an option of this kind, but only for the vim mode: "The optional `hideVimModeIndicator` field suppresses the built-in `-- INSERT --` text below the prompt. Set this to `true` when your script renders `vim.mode` itself, so the mode is not shown twice". The page names no such field for the permission mode. Source: https://code.claude.com/docs/en/statusline.md , checked 2026-12-01.
- The statusline JSON still has no field for the permission mode: the table of the available data names none. The page says that the script runs again when "The permission mode changes". Source: https://code.claude.com/docs/en/statusline.md , checked 2026-12-01.
- In shell mode (a `!` in the prompt box) the engine draws no mode label: the hint line was `! for shell mode` and the `hint` prop was the same text. A cover tree with no content in the flow then made the hint line disappear, and the mod's row moved to row 49. Source: local test on Claude Code 2.1.334, run `mode-states1`, snapshots `none-2-bash-mode` and `cover-2-bash-mode`, checked 2026-12-01.
- A cover with the exact width of the label shows a part of the label for a short time on a mode change. The raw terminal output had `⏵⏵` written 15 ms before the hook's new answer landed, after a shift+tab from `default` to `acceptEdits`. The snapshot at 300 ms showed no label. Source: local test on Claude Code 2.1.334, run `mode-states1`, scan of the raw output, checked 2026-12-01.
- A cover hook that passes (`next(e)`) in shell mode shows the label when shell mode ends. A replay of the raw output had `⏸ manual mode on` on the screen three times, for 10 to 13 ms each. The four mode changes of that run showed no label. Source: local test on Claude Code 2.1.334, run `mode-states2`, replay of the raw output, checked 2026-12-01.
- The variant `cover3` (a cover of 60 columns, the hints in a second `Box` at column 2, the hints in the flow in shell mode) showed no label in any state after the session start. The states were: idle in the four modes, 300 ms after each shift+tab, shell mode, a draft, Esc on a draft, a shell command that runs, a shell command in the background with four mode changes, and Ctrl+C. Source: local test on Claude Code 2.1.334, run `mode-states3`, snapshots and replay of the raw output, checked 2026-12-01.
- At the session start the label is on the screen before the hook's first answer. With the cover as the hook's answer from its first draw, the label showed for 102 ms. Source: local test on Claude Code 2.1.334, run `mode-start1`, replay of the raw output, checked 2026-12-01.
- While a shell command ran (`!sleep 4`), `isWorking` was true and the hint line was `⏸ manual mode on · esc to interrupt`. With `cover3` it was `esc to interrupt` at column 2. Source: local test on Claude Code 2.1.334, runs `mode-states2` and `mode-states3`, checked 2026-12-01.
- With a shell command in the background the hint line was `⏸ manual mode on · 1 shell · ↓ to manage`. With `cover3` it was `1 shell · ↓ to manage` at column 2, and it stayed through four mode changes. Source: local test on Claude Code 2.1.334, runs `mode-states3` and `mode-pill1`, checked 2026-12-01.
- The cover takes the color and the selection mark from the pill. Claude Code drew `1 shell` in `#00cccc` and inverted it after the down arrow. With `cover3` the same words were `#999999` and not inverted. The down arrow still worked: the hint changed to `1 shell · enter to view tasks` in both cases. Source: local test on Claude Code 2.1.334, run `mode-pill1`, cells of row 49, checked 2026-12-01.
- The type file says that only `tail` keeps the pills: "The terminal keeps the engine's line (its pills stay live) and draws `tail` dim at its end". It also says that a rewrite hides the hint for selected text. Source: `claude-code/index.d.ts` written by Claude Code 2.1.334 lines 15347-15364, checked 2026-12-01.
- After one Ctrl+C the hint line was `Press Ctrl-C again to exit`, with no mode label, with and without the cover. No `PromptHint` draw got this text, so the engine draws this line itself. Source: local test on Claude Code 2.1.334, run `mode-states3`, snapshots `none-10-ctrl-c` and `cover3-10-ctrl-c`, checked 2026-12-01.
- After Esc on a draft the `hint` prop was empty and `esc again to clear` drew at the right end of row 44, not in the hint line. Source: local test on Claude Code 2.1.334, run `mode-states1`, snapshot `none-4-esc-on-draft`, checked 2026-12-01.
- In the classic renderer (`"tui": "default"`) the cover does not work. With `cover3` the hint line was `⏸ manual mode on · ` in each state: the label stayed and the hints were lost. Source: local test on Claude Code 2.1.334, run `mode-classic1`, checked 2026-12-01.
- A hook can tell the renderer: the render input has `viewport.isFullscreen`, with the example `if (e.viewport?.isFullscreen === true)`. Source: `claude-code/index.d.ts` written by Claude Code 2.1.334 lines 16114-16139, checked 2026-12-01.
- At 60 columns `cover3` gave the same results as at 200 columns, in the same states. Source: local test on Claude Code 2.1.334, run `mode-narrow1`, checked 2026-12-01.
- The shell commands made no model call. `respondToBashCommands` was `false` in the throwaway settings, because its default makes Claude reply to a `!` command. The transcript showed only `(Bash completed with no output)` after each command. Source: https://code.claude.com/docs/en/settings-reference.md section `respondToBashCommands`, and the runs `mode-states1` to `mode-narrow1`, checked 2026-12-01.
- The comment in Peter's script is out of date for 2.1.334. It says that no mod event sees a shift+tab change, tested on 2.1.322. Source: `~/.claude/statusline.ts` lines 261-263, and the run `mode-read`, checked 2026-12-01.

## Follow-ups
- A decision for Peter and the spec: is a cover that depends on the paint order of Claude Code acceptable, or does the mode stay only in the hint line until Claude Code has a prop for it?
- A request to Anthropic for a supported way: an option like `hideVimModeIndicator` for the permission mode, or a prop of `PromptHint` for the label. With it the cover is not necessary.
- The hint line during a model turn, under the cover. No session here ran a turn.
- The labels of `bypassPermissions` and `dontAsk`, and what the cover shows there. For an unknown label the code hides the label and draws the hints after the place of the label.
- The cover with a dialog over the footer, and after a change of the terminal size. Not tested.
- A look by Peter in Ghostty at the hint line with the cover.
- The minimum Claude Code version for the engine state key `mode`. The 2.1.333 type file has it; the tests ran only on 2.1.334.
- The comment in `~/.claude/statusline.ts` lines 261-263 needs a correction when the script moves into the mod.
- Side effects: none in `~/.claude` or `~/.claude.json` from the test sessions. `claude plugin validate` and `claude --version` ran with the normal config, as the brief said. The sessions ran `sleep` commands in the empty folder `slprobe-proj`: `sleep 4` or `sleep 5` (9 times), `sleep 60` (5 times, in the background) and `sleep 90` (stopped by Ctrl+C). One command was a mistake of the plan, `sleep 90/mv hint=none`, and it ended with an error. No `sleep` process is left. The runs wrote only under the session scratchpad: `res-mode/`, `harness/mode-*` and `harness/out/mode-*`. `curl` fetched seven docs pages from `code.claude.com`. Each session showed "Remote managed settings failed to load (authentication rejected (401))" because of the dummy key.

## Next action
None.
