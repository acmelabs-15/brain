---
id: RES-308
status: resolved # in-progress | resolved
kind: research
from: SPEC-010 # a row (IDEA-NNN#NN, SPEC-NNN#NN), an idea or spec (IDEA-NNN, SPEC-NNN), or user
date: 2026-12-02
outcome: answered
---
# RES-308: Each value of the statusline, its source today and the events that can update it

## Question
For each value that the statusline draws or acts on: how does the mod get it today, where does it live, which native event or draw tells a change of it, and which read must stay?

Peter decided the direction on 2026-12-02. For each value, the mod names the events that change it. The draw reads the value, and it does not ask Claude Code for it again where an event tells the change. Each thing uses native mods events. Only the git changes keep the classic file watch (`classic.SessionStart` with the watch paths, and `classic.FileChanged`). The statusline shows what Claude Code holds, never what the mod only asked for. RES-307 has the facts for the effort level, for `$.state`, `$.store` and atoms, and for the native events of git and of the session. This record gives the inventory of all values, for the new requirement R16 of SPEC-010.

## Answer
The done condition: each value has one row with the four answers, each claim has a source, and each claim that is not verified has that mark. The inventory has 30 rows. The sources are the code of the mod at `17e90be0`, the type file of Claude Code 2.1.334, RES-272, RES-282, RES-283, RES-302 and RES-307, and 13 new dry runs of Claude Code 2.1.334 (runs a1, b1, b2, c1, d1, e1, e2, e3, k1 to k4 and s1). No session used a login, and no request went to a model.

The short answer:

1. **Today the draw asks.** Each draw makes 6 calls: the directory, the model id, the clock, the usage, the `/config` rows and one state value. A 1-second timer starts a draw each second. Three reads run beside the draws: one each 5 seconds (7 calls and the git reads), one each minute (the account facts) and one each 5 minutes (the pull request number).
2. **An event carries the value for four kinds of value.** The effort level: the `Welcome` draw and `turn.step` (RES-307). The context and the usage limits: `session.measure`. Fast mode and the model alias: the `config.set` hook, but not for the mod's own call. The site props: each draw.
3. **An event tells the time, and a read gives the value, for three kinds.** The model: a `Welcome` draw with a new text. The directory: `turn.step` after a `cd` of a tool, and `session.state` after a command. The conversation: `session.load` for `/clear`, a resume, a branch and a rewind.
4. **No event tells these changes.** The token count that goes 8 to 59 ms after a compaction. A git change where the classic hooks do not run. A new pull request. A write of another session to the shared account file. The clock. A settings file that another program writes. One read each 5 seconds must stay for them, and the slower reads of today.
5. **`session.measure` cannot be the one source of the context and the usage limits.** It gives the same figures as `$.session.usage()`, but only after a turn of the main conversation. It misses the figures before the first turn, each new copy of the mod, the count between the requests of a turn, `/clear` and a compaction. One read at `session.start`, at `turn.step` and after `session.load` closes each gap but the compaction.
6. **No clock value shows a second.** The time to a reset shows minutes, or hours from one day on. A draw is necessary only when such a text changes. The timer can slow down to 5 seconds, and it cannot go: it starts each read that stays.
7. **The focus state in a `$.state` value passes the 50 ms bound in the runs.** In 360 keys with one `$.state.get` and one `$.state.set`, the slowest took 25.2 ms, and no key went on to the prompt. A state value is fast enough for the keys. The facts against that place are others: four writes of the focus state come from render hooks, where a `$.state.set` is refused, and no key of the person can reload the mod while the focus is on.
8. **A `$.state` value is the wrong place for a value that Claude Code owns.** `/clear` removes each state value, and the session keeps its model, its effort level, its fast mode and its directory through `/clear`. No `session.start` comes after `/clear`. The memory of the mod stays through `/clear`, and a reload reads each value again in `session.start`. A state value is the correct place for a value that the person set for the session and that no read gives back.

Peter decided the place of the values on 2026-12-02, after the first form of this record: each UI value is a `$.state` value, and the store keeps what must stay over sessions (DEC-195). The facts of this record stay as they are, and SPEC-010 R16 has a rule for each one. The part "State values and the store after DEC-195" gives the facts that those rules need and that no older record has.

Words in this record:

- "Dry session", "probe", "star probe" and "stand-in": as in RES-307. The probe of this record is the throwaway mod `sv`. Its stand-in is on 127.0.0.1:38411.
- "A copy of the mod": the code of the mod as Claude Code loaded it one time. A reload makes a new copy, with new module variables.
- "Module variable": a value in the memory of one copy of the mod.
- "Carries": the event has the value in its input or in its result.
- "P" before a run name: a probe showed it. "T": only the type file says it.

### The reads of a draw today

| When | Calls | Place in the code |
|---|---|---|
| Each draw (each second, and each draw that Claude Code asks for) | `$.session.cwd()`, `$.session.model()`, `$.clock.now()`, `$.session.usage()`, `$.config.list()`, `$.state.get` of the cut of key `t` | `mod/statusline/draw.ts:297-318` |
| Each 5 seconds, beside the draws; the first draw and a draw after a change of the directory or of the model wait for it | `$.settings.read` of `statusLine`, `$.session.info()` two times, `$.env.get`, `$.session.version()`, `$.session.usage` with a summary, `$.settings.read` of `modelSettings`, `$.vcs.detect`, and 7 to 11 `$.fs` calls for the git folder | `mod/statusline/draw.ts:186-227`, `mod/statusline/git.ts:152-170` |
| Each minute, beside the draws, and after each round of the account data | The token variables, `$.session.authorize()`, the config file of Claude Code, the shared account file | `mod/statusline/account-facts.ts:101-150` |
| Each 5 minutes, beside the draws, and at a new branch | `git rev-parse` and `git ls-remote` with `$.process.run` | `mod/statusline/pull-request.ts:184-208` |
| One time for each copy of the mod | The name list and the font record | `mod/statusline/draw.ts:248-256` |

The 1-second timer of `mod/statusline/start.ts:67` calls `$.ui.invalidate("ui.render")` at each tick. The draw is the only thing that starts a read: no read runs when no draw runs.

### The inventory

"Today" is the code at `17e90be0`. The file names are in `mod/statusline/`.

| # | Value | How the mod gets it today | Where it lives today | Events that tell a change, and what they carry | Changes that no event tells, and the read that must stay |
|---|---|---|---|---|---|
| 1 | The directory of the session: the directory pill, the key `c`, the Directory dialog | `$.session.cwd()` at each draw (`draw.ts:298`) | Not kept. The focus keeps a copy (`focus.ts:77`). | `session.start` carries `cwd` (P a1). After that no event carries it. A read gave the new folder: at the `turn.step` after a `cd` of a Bash tool call, 20 to 24 ms after the tool ended, and at `turn.complete` (P a1, b1); in a `Welcome` draw with a new `props.cwd` after `/cd` (P c1; RES-307 run g2 got the old folder there); in the `session.state` hook at `idle`, after a turn with a tool `cd`, after `/cd` and after `!cd` (P b2). `classic.CwdChanged` did not come for a tool `cd`, for `/cd` or for `!cd` (P a1, b1). | No event carries the folder, so each event needs a read. Two reads at an event gave the old folder: at the end of the `command.run` hook for `cd` (the new folder came 8 ms later), and at the end of a `tool.call` hook (P a1, b1). A `!cd` raised only `session.state` `busy` and `idle` (P b1). **The read:** `$.session.cwd()` at `turn.step`, at `session.state` `idle`, and each 5 seconds. |
| 2 | The git facts: the project on its host, the branch, a linked worktree, a detached HEAD, an unfinished operation | `$.vcs.detect` and `$.fs` calls in the 5-second read; also after a change of the directory, and after `classic.FileChanged` (`draw.ts:186-227`, `api.ts:640-646`) | Module, `drawState.slow` | `classic.FileChanged` for `HEAD` and the six marker files, 0.6 s after a change from outside; it carries `file_path` and `event` (P c1). It came to the new copy after a reload, after `/clear` and after `/cd` (P c1; RES-307 runs f1, f2). No native event tells a git change (RES-307). | Where the built-in guard loads, no classic hook of the mod runs (docs). A file that is not watched: the remote URL, a marker that is a folder (not verified). A move to another repo: the watch paths are those of the start. **The read:** the git read each 5 seconds, and at a change of the directory. |
| 3 | The pull request number | `git rev-parse` and `git ls-remote`: at the first draw of a branch, at a new branch, each 5 minutes (`pull-request.ts:184-208`). A draw starts each read. | Module, `drawState.pullRequest` | None of Claude Code. A new branch comes with row 2. | A pull request that opens or closes on GitHub. **The read:** as today, each 5 minutes. |
| 4 | The model id: the weekly limit of the model, the key of the saved effort level, the Model dialog, the hint `f` | `$.session.model()` at each draw (`draw.ts:299`) | Not kept. The focus keeps a copy. | A `Welcome` draw with a new `props.model`: 55 ms after the mod's own `$.config.set`, and after a typed `/model`. A read of `$.session.model()` in that draw gave the new id (P a1, d1). The `config.set` hook, `{ key: "model", value: <alias>, previous, origin }`: for the typed command and the picker, not for the mod's own call (P a1; RES-307 run m1). `classic.PostModelSwitch` carries both ids (P a1); it is classic. | A model change that Claude Code makes itself, such as a fallback model: not verified. **The read:** `$.session.model()` at each `Welcome` draw with a new text, and each 5 seconds. |
| 5 | The model name of the model pill | `modelLabel` of `$.session.usage({ breakdown: "summary" })` in the 5-second read (`draw.ts:196`) | Module, `drawState.slow` | As row 4. The read in the `Welcome` draw gave the new name (P a1). The `Welcome` text started with the same name in each run. | **The read:** one read at each new model id. |
| 6 | The effort level of the model pill | Three sources: `e.effort` of the last `turn.step`; the text of the live `Welcome` site; the saved setting, in the 5-second read (`register.ts:103-131`, `draw.ts:152-165`, `effort.ts:48-54`) | Module: `drawState.turnStep`, `drawState.welcomeText`, `drawState.slow` | The `Welcome` draw, 4 to 24 ms after each change of the effort level that Claude Code holds; its text names the set effort level. `turn.step` carries the effort level of the request (RES-307). | No change of the effort level of the session is without a `Welcome` draw in the runs of RES-307. The text names no effort level in three cases (RES-307). **The read:** none for the effort level. The saved setting stays in the 5-second read. The variable `CLAUDE_CODE_EFFORT_LEVEL`: one read at the start, if Peter wants it. |
| 7 | The effort level that the Model dialog asked for | The focus notes it when the effort call resolves, and removes it at the next `turn.step` (`focus.ts:114-122`, `draw.ts:157`) | Module, `drawState.focus.effortSet` | With row 6 the `Welcome` draw comes 19 to 24 ms after the call at idle, and the call resolves 33 to 39 ms after it starts (RES-307). | Under a limit the kept value is the asked effort level, and no `Welcome` draw comes (RES-307 run k1). **The value goes:** the dialog reads row 6. |
| 8 | Fast mode: the fast segment, the hint `f`, the FAST MODE control | The `fast` row of `$.config.list()` at each draw (`draw.ts:314`, `api.ts:316-320`) | Not kept. The focus keeps a copy. | The `config.set` hook, `{ key: "fast", value, previous, origin: { kind: "composer" } }`, 17 to 34 ms after a typed `/fast on` or `/fast off` started. When `next(e)` resolved to `{ value }`, the row had the new value (P a1). The mod's own `$.config.set`: its own hook is not called; the call resolves to `{ value }`, and a read then gives the new value (P a1). The `/config` menu: T only. | Fast mode that Claude Code turns off itself, and a `fast` row that comes or goes: not verified, both need a login. No `Welcome` draw came for fast mode (P a1). **The read:** the `fast` row each 5 seconds. |
| 9 | The context tokens and the window: the context pill, the session-end message | `$.session.usage().context` at each draw (`draw.ts:313`) | Not kept | `session.measure` carries `context` and `changed`, 1 to 2 ms after the `turn.complete` of each turn in which the count moved (P a1, b1). It does not come between the requests of a turn (RES-283). `turn.step` carries no count: a read in the hook gave the count of the request before (P b1). `session.load` for `/clear`: the read after `next(e)` gave no `tokens` (P a1, c1). `session.compact`: `next(e)` resolves to `{ tokensBefore, tokensAfter }` (P a1, b1). | **A compaction:** the read gave the old count 0 and 8 ms after `session.compact` resolved, and no `tokens` from 59 ms on. No `session.measure` came (P b1; a1). The type file says that `tokens` is absent for a session "just compacted, until its next response". **The read:** `$.session.usage()` at each `turn.step`, after `session.load`, and each 5 seconds. After a compaction the count is absent with no read. |
| 10 | The usage limits: the usage pills `5h`, `7d` and `spend`, the weekly limit for all models | `$.session.usage().rateLimits` at each draw (`draw.ts:313`, `draw.ts:322`) | Not kept | `session.measure` carries `rateLimits`. `changed` names them when "a window moved a whole point, appeared or left, or the account's limit status changed" (T). Each dry run had `rateLimits: []`. | Not verified: the event on a login. **The read:** with row 9. |
| 11 | The time to a reset, in each reset segment | The draw works it out from `resetsAt` and `$.clock.now()` (`pills-right.ts:222-233`, `draw.ts:300`) | Not kept | None. The text changes one time each minute at most. | The clock. **A draw each minute.** |
| 12 | The account data: the figures of the usage credits pill, the usage pills in fast mode, the weekly limit of the model | The round asks the two addresses when the shared file says that one is due, each 60 ticks (`start.ts:24`, `account.ts:494`). The draw reads the file each minute and after each round of its own (`account-facts.ts:140-150`, `draw.ts:180-184`). | The shared file `statusline-account.json` (R6.5). A copy in the module, `drawState.account`. | The end of a round of this session: the mod's own event. | A write of another session to the file. The age limits of R6.6 follow the clock. **The read:** the file each minute, as today. |
| 13 | The account facts: the login, the token variables, `cachedExtraUsageDisabledReason` | `$.session.authorize()`, `$.env.get`, and the config file of Claude Code, in the 1-minute read (`account-facts.ts:101-133`) | Module, `drawState.account` | None. No event is named for a login (RES-307). | A login, a logout, a write of the config file. **The read:** each minute, as today. |
| 14 | The 85 options | The second argument of `register` (`register.ts:26`) | Fixed for one copy of the mod | A change of an option reloads the mod: the new copy heard `register` 51 ms after the write, and `session.start` (P c1; RES-307 run h1). | None. No read. |
| 15 | The fixed cut of the directory name for this session, which the key `t` sets | `$.state.get` at each draw (`draw.ts:317`, `api.ts:321-324`); the key writes it (`api.ts:381`) | `$.state`, `statuslineSessionDirectoryCut`, no `lasts` | The mod's own write. A `get` in a draw subscribes the site (T). It stays through a reload, and `/clear` removes it (RES-307 runs s1, s2). | None. |
| 16 | The gate "no `statusLine` command" | `$.settings.read({ key: "statusLine" })` in the 5-second read; `props.text` and `props.isManaged` at each draw (`draw.ts:190`, `draw.ts:397`) | Module, `drawState.slow`; the props come with the draw | The props: each draw. The setting: the engine's `settings.read` and `classic.ConfigChange` tell a write (RES-307); both do not run where the guard loads, and a `settings.read` hook answers for each reader of the settings. | A settings file that the person edits. **The read:** each 5 seconds, as today. |
| 17 | The gate "not in screen reader mode" | `$.session.info().isScreenReader` in the 5-second read (`draw.ts:191`) | Module, `drawState.slow` | None. The type file says: "It can change: read it at each use, and do not keep it." | **The read:** each 5 seconds, as today. |
| 18 | The version of Claude Code, the platform, the variable of the test dialog | `$.session.version()`, `$.session.info().platform`, `$.env.get`, in the 5-second read (`draw.ts:192-194`) | Module, `drawState.slow` | None is necessary: each one is fixed for a process. | **The read:** one time for each copy of the mod. |
| 19 | The site props `columns` and `maxRows` | `e.props` of each draw (`draw.ts:366`) | Not kept | Claude Code asks for a draw "once per input value (props, viewport width)" (T; RES-272: within 20 ms of a resize). | None. |
| 20 | The name list of the icons and the font record | Two `$.fs.read` calls at the first draw (`draw.ts:232-256`) | Module, `drawState.icons`, as a map and a set | None. The font build writes the record, outside a session. | **The read:** one time for each copy of the mod. |
| 21 | The keyboard focus: the focus stop, the focus stops that show, "the mod draws" | The command `statusline-focus`, each key, each draw (`focus.ts:200-212`, `focus.ts:380-384`, `focus.ts:416-438`) | Module, `drawState.focus` | The mod's own events: `command.run` for its command, `ui.key`, the draw. A `ui.key` hook must answer in 50 ms, "`$` calls included" (T). A hook with one `$.state.get` and one `$.state.set` took 0.4 to 25.2 ms (P k1 to k4). | None. A reload ends the focus. |
| 22 | The facts of the last draw that the keys read: the directory, the cut, fast mode, the model id, the effort level, the account rule | Each draw writes them (`draw.ts:367-377`, `focus.ts:428-438`) | Module, `drawState.focus.facts`: a second copy of rows 1, 4, 6, 8, 12 and 15 | Each draw | None. With one place for each value, this copy is not necessary. |
| 23 | The hints of the hint row | Worked out at each draw from rows 21 and 22 (`focus.ts:444-458`) | Not kept | – | None. |
| 24 | The open dialog and its values: the chosen value of each control, the chosen item, the cursor | Each key; a collapse of the band; a close of the pane (`dialogs.ts:33-64`, `focus.ts:152-174`, `focus.ts:320-338`) | Module, `drawState.focus.dialog` | The mod's own events: `ui.key`, the draw of the band, `ui.close` | None. |
| 25 | The band: `isCollapsed`, `hasSurvey`, `bodyColumns`, `maxRows` | The props of each draw of the `AbovePrompt` site (`api.ts:412-413`); the focus keeps "the band cannot show a dialog" (`focus.ts:152-159`) | The props; module, `drawState.focus.bandHidden` | The draw of the band carries each one | None. |
| 26 | The pane: "the dialog is in the pane", "the mod opened the pane" | The mod's own `$.ui.open` and `$.ui.close`, and the `ui.close` hook (`focus.ts:167-193`) | Module, `drawState.focus` | The mod's own calls; `ui.close` carries the id and who closed the pane | None. |
| 27 | The flag of the session-end message | `$.state.get` and `$.state.set` in the check, at `turn.step` and at `session.measure`; `session.compact` makes the message ready again (`session-end.ts:87-148`, `api.ts:519-603`) | `$.state`, `statuslineSessionEnd`, `lasts: "transcript"` | Each one is native. `/clear` removes the flag; a resume brings it back as a `state.set` of the engine (RES-307 run h1). | None. The docs list `session.compact` among the hooks that do not run where the guard loads (RES-307). |
| 28 | The 1-second timer and its count of ticks | `$.clock.every(1000, fn)` in the start function (`start.ts:39-90`, `api.ts:227-247`) | Module, `starter` | It stops at a reload; `session.start` starts a new one. | – |
| 29 | The clock time of a draw | `$.clock.now()` at each draw (`draw.ts:300`) | Not kept | – | The clock. |
| 30 | The flag "this copy watches git files" | Only `classic.SessionStart` sets it (`api.ts:606-633`) | Module, `watchesGit` | `classic.SessionStart` does not come at a reload (P c1; RES-307). | After a reload the flag is `false`, and `noteStatuslineFileChanged` ignores each `classic.FileChanged`. **The flag goes.** |

### What the new probes showed

**Fast mode** (run a1; the session had a `fast` row, with `CLAUDE_CODE_SKIP_FAST_MODE_ORG_CHECK=1` as in RES-302):

| Step | What the probe heard | When |
|---|---|---|
| Typed `/fast on` | `command.run` (`fast`, `on`); `config.set` `{ key: "fast", value: true, previous: false, origin: { kind: "composer" } }` in the probe's own hook | `config.set` 34 ms after the command started |
| `next(e)` of that hook | `{ value: true }`; the `fast` row then had `value: true` | 52 ms later, with 6 reads of the probe in that time |
| Typed `/fast off` | The same, with `value: false`, `previous: true` | `config.set` 17 ms after the command started |
| The probe's own `$.config.set({ key: "fast", value: true })` | No call of the probe's own `config.set` hook. The star probe heard it with `origin: { kind: "plugin", name: "sv" }`. The call resolved to `{ value: true }`, and the row then had `value: true`. | – |

- Claude Code asked for a `StatusLine` draw at the start and at the end of each typed command, with `isWorking` `true` and then `false`. It asked for none after the probe's own call.

**The model** (runs a1 and d1):

- The probe's own `$.config.set({ key: "model", value: "sonnet" })`: `classic.PostModelSwitch` 19 ms after the call, and a `Welcome` draw with the text "Sonnet 5.5" 55 ms after the call. Three reads in that draw took 33 ms and gave `claude-sonnet-5-5` and the name "Sonnet 5.5".
- A typed `/model haiku` opened the question "Switch model?", because the conversation was in the cache of the old model. After Enter: `config.set` `{ key: "model", value: "haiku", previous: "sonnet", origin: { kind: "composer" } }` in the probe's own hook, `classic.PostModelSwitch` 6 ms later, and the `Welcome` draw 49 ms after `config.set`. The reads in that draw gave the new model.
- After the probe's own model change, Claude Code asked for no `StatusLine` draw (run d1, first step).
- A `$.ui.invalidate("ui.render")` in the `Welcome` hook was not refused. The `StatusLine` draw came 5 ms after the `Welcome` draw. The same call from `$.clock.after(0, fn)` gave the draw 12 ms after the `Welcome` draw (run d1).

**The directory** (runs a1, b1, b2 and c1):

| Change | Events | What a read of `$.session.cwd()` gave |
|---|---|---|
| A `cd sub` of a Bash tool call | `tool.call`, then `turn.step` with index 1. No `classic.CwdChanged`, no `Welcome` draw. | The old folder at the end of the `tool.call` hook. The new folder at `turn.step`, 20 to 24 ms later, and at `turn.complete`. |
| A typed `/cd <folder>` to another folder of the repo | `command.run` (`cd`); a `Welcome` draw with the new `props.cwd` | The new folder in that draw (c1). RES-307 run g2 got the old folder there. |
| A typed `/cd <repo>` after the tool `cd` | `command.run` (`cd`); a `Welcome` draw with the same text | The old folder at the end of the `command.run` hook; the new folder 8 ms later (b1) |
| A typed `!cd sub` | `session.state` `busy`, then `idle` 43 to 50 ms later. No `tool.call`, no `classic.CwdChanged`, no `Welcome` draw. | The new folder in the `session.state` hook at `idle` (b2) |

- `props.cwd` of the `Welcome` site did not follow the `cd` of the tool. So that prop is the folder that `/cd` sets, not the directory of the session.
- A read of `$.session.cwd()` in the `session.state` hook at `idle` gave the new folder in each of the three cases: after the turn with the tool `cd`, after `/cd` and after `!cd` (run b2). The two reads of that hook took 6 to 17 ms.

**The context** (runs a1, b1 and b2; the stand-in counts 1000 more input tokens at each request):

- `session.measure` came 1 to 2 ms after `turn.complete`, with `context: { tokens, window, percent }`, `rateLimits: []` and `changed: ["context", "cost", "promptCache"]`.
- In a turn of two requests, the read at `turn.step` with index 1 gave the tokens of the first request. `session.measure` came one time, after the turn.
- `/compact`: `session.compact` with `trigger: "manual"`; `next(e)` resolved 1.3 s later to `{ messages, tokensBefore, tokensAfter, usage }` (8240 and 2855 in run b1). Reads of `$.session.usage().context` after that: 8200 tokens at 0 ms and at 8 ms; no `tokens` at 59 ms, 206 ms, 1.0 s and 3.0 s. No `session.measure` came. `classic.SessionStart` came with `source: "compact"`.
- In run b2 the `session.state` hook at `idle` came 56 ms after `session.compact` resolved, and its read gave no `tokens`. The time is close to the reset, so this read is no proof for each case.
- `/clear`: the read at the end of the `session.load` hook gave no `tokens`. No `session.measure` came. The first turn after it raised `session.measure` again.

**`/clear` and a reload** (runs a1 and c1; they agree with RES-307 run h1):

- `/clear`: `command.run` (`clear`), `session.load` with no messages, `session.end` with `reason: "clear"`, `classic.SessionStart` with `source: "clear"`, then `session.load` resolved to the new session id, 46 ms after it started. The `Welcome` hook was not called. `session.state` went to `idle` 47 ms after `session.load` resolved.
- A reload: `register` 51 ms after the option write, a `Welcome` draw 60 ms later, `session.start` 8 ms after that. No `classic.SessionStart`, no `session.measure`.

**The file watch** (run c1; the probe returned the path of `HEAD` in `watchPaths` at each `classic.SessionStart`):

| When the outside `git checkout` ran | `classic.FileChanged` |
|---|---|
| Before a reload | 0.61 s later |
| After the reload, in the new copy | 0.60 s later |
| After `/clear` | 0.61 s later |
| After `/cd` to a folder of the same repo | 0.61 s later |

**The draws that Claude Code asks for** (run a1): the probe never called `$.ui.invalidate`, and its `StatusLine` hook ran 20 times in 190 s. 19 of them were at a change of `isWorking`: the start and the end of each turn, each typed command and each `!` command. So a value that changes in a command or in a turn gets a draw from Claude Code within about 50 ms. A value that the mod changes by its own call gets none.

**The time of the reads** (run a1): the 6 reads of the probe (`$.session.usage()` two times, one with a summary, `$.config.list()`, `$.session.cwd()`, `$.session.model()`, `$.session.id()`) took 16 to 51 ms together in 17 measurements, and 114 ms in `session.start`.

### `session.measure` as the source of the context and of the usage limits

A text that Peter sent proposes `session.measure` as the one source: the type file says "`$.session.usage()`'s figures, pushed, not polled". Run e1 checks it, with a read of `$.session.usage()` beside each event.

| Case | `session.measure` | What `$.session.usage()` gave |
|---|---|---|
| Before the first turn | Did not come | `context: { window }`, `rateLimits: []` |
| After each turn of the main conversation | Came 1 to 6 ms after `turn.complete`, with the same `context` | The same figures: 2200, 3200, 4200, 6200, 9200 and 10200 tokens |
| In a request that runs (a read 2.5 s into a turn of 6 s) | Did not come | The count of the turn before |
| Between the requests of a turn | Did not come (RES-283) | The count of the request before (run b1) |
| A new copy of the mod after a reload | Did not come | In `session.start` of the new copy: the same figures as the last `session.measure`, 4200 tokens, and 10200 after the second reload |
| A turn of a sub-agent | Did not come at the `turn.complete` of the sub-agent. It came after the next turn of the main conversation. | The requests of the sub-agent did not move the count of the main conversation |
| `/compact`, `/clear` | Did not come (runs a1, b1, h1 of RES-307) | No `tokens`, 8 to 59 ms after the compaction; no `tokens` when `session.load` resolved |
| A model change | Did not come (RES-282) | The window of the new model: not verified, each model had 1,000,000 in the runs |

- **The usage limits on a login** (RES-271, RES-305; no run of this record had a login). At the session start a mod got `rateLimits: []`, and the `session.measure` after the first turn carried `{ kind: "seven_day", percentUsed: 6, resetsAt: "2026-12-07T07:00:00.000Z" }`. In another run the usage pill showed a figure of `rateLimits` before the first answer; that is an inference of RES-305. So the first figures can be there before any `session.measure`.
- **Fast mode.** After an answer in fast mode the answer named no window, and the list was empty (RES-271). So the event then carries an empty list, and the usage pills take the account data (R6), as today.
- **The account data** of the two addresses is not in this event. It has its own rates and its own file (R6.3, DEC-156).
- **What the event gives that a read does not:** the time of a change. So it stays an event of the two values, beside three reads: at `session.start`, at `turn.step` and after `session.load`.
- Not verified, because each needs a login: an event when "a rate-limit window moves a whole point" with no turn, and `rateLimits` in a turn of a sub-agent.

### The values that follow the clock

| Value | The shown unit | A draw is necessary |
|---|---|---|
| The time to a reset, in the reset segment of the usage pills `5h`, `7d` and `spend` | Minutes below one day (`2h 30m`, `45m`); hours from one day on (`5d 19h`). No seconds. | When the text changes: one time each minute below one day, one time each hour above it. The segment goes when less than one minute is left. |
| The age limits of R6.6: the saved credits amounts show for 2 hours, the saved usage figures for 9 hours | None: a figure shows or does not show | One time, when a limit passes |
| The same age limits in the rule "the account can run fast mode" (the hint `f`, the FAST MODE control) | None | The same |

- The draw works out each of these from a kept target time (`resetsAt`, `answeredAt`) and the clock. That is so today (`pills-right.ts:222-233`, `account-file.ts`). No value of the statusline counts seconds.
- So a timer does not need a draw at each tick. It can work out the clock texts at each tick with no mods API call, and ask for a draw only when one differs from the text of the last draw.
- **What the timer is necessary for after R16:** it starts each read that stays (the session read, the git read and the two gates each 5 seconds; the account facts and the round of the account data each minute; the pull request read each 5 minutes), and it finds the change of a clock text. Today a draw starts each read, and the timer starts the draws.
- **It cannot go.** With no timer, no read starts in a session where no event comes, and a reset text stays as it is.
- **It can slow down to 5 seconds.** The shortest period of a read is 5 seconds, and a clock text changes one time each minute at most. A text is then up to 5 seconds late. One tick is one `clock.every` event; a tick with five calls took 4.1 to 7.3 ms (RES-272).
- The mods API has no `$.timer.interval`: the timers are `$.clock.every` and `$.clock.after` (T).

### The focus state in a `$.state` value: the time of a key

A text that Peter sent says that `$.state` has the speed of memory, and that the focus then stays through a reload. Runs k1 and k2 measure a `ui.key` hook of a throwaway mod `sk` that keeps a stand-in for the focus state in a `$.state` value. The hook takes three keys. The time is from the start of the hook to its answer. A key that the hook answers too late goes on to the prompt, where the harness counts it.

| Condition | Mods loaded | `x`: one `$.state.get`, one `$.state.set` with `ifVersion` | `y`: one `update` of an atom | `z`: no call |
|---|---|---|---|---|
| At idle, 30 keys each | `sk` only | 0.41 to 1.43 ms, median 0.91 | 0.48 to 1.62 ms, median 0.69 | 0.00 to 0.01 ms |
| In a running turn, 30 keys each | `sk` only | 0.42 to 2.61 ms, median 0.60 | 0.40 to 2.27 ms, median 0.62 | 0.00 to 0.01 ms |
| In the first 200 ms of a turn, 30 turns | `sk` only | 0.65 to 24.02 ms, median 10.10 | 0.34 to 5.37 ms, median 0.43 | 0.00 to 0.02 ms |
| At idle | `sk` and a mod with a `*` hook | 2.22 to 11.32 ms, median 3.44 | 1.96 to 15.85 ms, median 3.75 | 0.00 to 0.04 ms |
| In a running turn | `sk` and a mod with a `*` hook | 2.16 to 9.42 ms, median 3.41 | 1.82 to 9.96 ms, median 2.93 | 0.00 to 0.01 ms |
| In the first 200 ms of a turn | `sk` and a mod with a `*` hook | 1.61 to 25.24 ms, median 2.94 | 1.68 to 22.60 ms, median 3.07 | 0.00 to 0.03 ms |

Runs k3 and k4 are the same test again, and the key `z` there keeps the same state in a module variable: the comparison.

| Condition | Mods loaded | `x`: one `$.state.get`, one `$.state.set` | `y`: one `update` of an atom | `z`: the state in a module variable |
|---|---|---|---|---|
| At idle, 30 keys each | `sk` only | 0.41 to 1.47 ms, median 0.69 | 0.49 to 1.25 ms, median 0.69 | 0.00 to 0.01 ms, median 0.00 |
| In a running turn, 30 keys each | `sk` only | 0.42 to 2.83 ms, median 0.55 | 0.44 to 1.61 ms, median 0.55 | 0.00 to 0.01 ms, median 0.00 |
| In the first 200 ms of a turn, 30 turns | `sk` only | 0.37 to 25.14 ms, median 0.54 | 0.34 to 24.42 ms, median 0.49 | 0.00 to 0.01 ms, median 0.00 |
| At idle | `sk` and a mod with a `*` hook | 2.02 to 6.20 ms, median 3.57 | 2.04 to 5.91 ms, median 3.73 | 0.00 to 0.01 ms, median 0.00 |
| In a running turn | `sk` and a mod with a `*` hook | 1.85 to 5.97 ms, median 3.14 | 2.03 to 7.45 ms, median 3.36 | 0.00 to 0.01 ms, median 0.00 |
| In the first 200 ms of a turn | `sk` and a mod with a `*` hook | 1.56 to 20.84 ms, median 2.71 | 1.65 to 24.89 ms, median 2.18 | 0.00 to 0.03 ms, median 0.00 |

- **No key passed the 50 ms bound.** Of 1080 keys in the four runs, each one reached the hook, none took more than 25.24 ms, and none was in the prompt. **A state value is fast enough for the keys.**
- In run k1 the key `x` was the first key after Enter in each turn, and it was the slow one. In runs k2 to k4 the first key changed from turn to turn, and each key with calls then had slow cases. So the first call after a turn starts is the slow one: up to 25 ms.
- A second mod with a `*` hook made a key with calls about 2.5 ms slower. Each mod that hooks `state.get`, `state.set` or `*` adds to the time of each key.
- So `$.state` is not at the speed of memory (0.00 ms), and it fits the 50 ms bound in a dry session, with half of the bound left in the slowest key. Not tested: a session with the plugins of Peter, a long conversation, a key that makes more than two calls.

**When a reload can come while the focus is on:**

- A change of a Brain option in the `/config` menu reloads the mod. A person cannot get there with the focus on: each key that is no focus key ends the focus (R15.3), and the type file says of `ui.key`: "Never raised under the engine's own question, dialog, menu or search".
- A write of the settings file from outside the session reloads the mod about 1 second later (run e1: `register` 1.1 s after the write; RES-290: 1.0 s). The setup of the statusline writes that file, and a person can edit it.
- The type file names two more causes of a new load: "an enable, a worker respawn". Not tested.
- Today a reload then ends the focus and closes an open dialog. The person presses Ctrl+X S again.

**What the focus state does in a draw today.** Four writes of the focus state come from a render hook: `noteDraw` and `noteNoDraw` at each draw of the `StatusLine` site (`draw.ts:404-409`), `noteBand` at each draw of the band, which closes a dialog at a collapse (`focus-hooks.ts:185`), and the close of the pane at a draw of the pane with no dialog (`api.ts:467`). A `$.state.set` is refused while a render hook draws (RES-307, run s1). Each of these writes would have to go through `$.clock`, and it would land 6 to 10 ms later, after a key that came in that time.

### The first value after a reload

A new copy of the mod has no value in memory. Two ways give it the first value: one read in `session.start`, or a copy in a `$.state` value, which stays through a reload. A second text of Peter's source proposes the `$.state` copy for the reset time, the branch, the directory and the figures of `session.measure`.

| Value | What the new copy gets with no state value | Run |
|---|---|---|
| The directory | `session.start` carries `cwd`, and a read in that hook gave the same folder | c1, e1 |
| The model id and the model name | The `Welcome` draw comes again 16 to 60 ms after `register`, and a read in it or in `session.start` gave both | c1, e1; RES-307 runs r1, h1 |
| The effort level | The `Welcome` text comes again. The note of the last `turn.step` is lost. | RES-307 run r1 |
| Fast mode | A read of the `fast` row in `session.start` | a1, e1 |
| The context, the usage limits and their reset times | `$.session.usage()` in `session.start` gave the figures of the last `session.measure`: 4200 tokens, and 10200 after a second reload. No `session.measure` comes for a new copy. | e1 |
| The git facts | The git read in `session.start`, 4 to 13 ms for `$.vcs.detect` (RES-272) | – |

- The 6 reads of the probe in `session.start` took 49 and 54 ms in the two reloads of run e1, and 98 to 114 ms at the start of a process.
- **A state value does not remove the read.** It is absent in each new session and after `/clear` (RES-307), and no `session.start` comes after `/clear`. So the read at the start is necessary in each case, and the copy is a second place for the same value.
- **A copy that stays can be old.** The new copy heard `register` 51 to 81 ms after the option write, and the old copy heard nothing in that time (RES-307). Not tested: an event that comes in that time.
- **What the copy would give:** the first draw of the new copy 50 ms sooner. Today that draw waits for the first read too, and the row stays on the screen in that time (R14).
- **The one value that the read does not give back** is the `turn.step` note of the effort level. It counts only while the `Welcome` text names no effort level: a session with no pick, or with `CLAUDE_CODE_EFFORT_LEVEL`. A state copy of it would also be gone after `/clear`, where the session keeps its effort level.

### The response headers of a model request

The first text proposes the reset time from the response headers of a model request, such as `anthropic-ratelimit-unified-reset`.

- **The native event is `http.fetch`**, for a request with the origin `{ plugin: "engine", tier: "core" }`. `next(e)` resolved to `{ value }` with `status: 200`, `isStreaming: true`, an empty `text` and each response header. The stand-in sent 11 made-up `anthropic-ratelimit-unified-*` headers, and the hook got each one (run e2).
- **Its costs.** The same event gave the hook the request headers, with the name `x-api-key`, and the request body of 55,933 characters (run e3; the probe logged the names only). The spec says that the mod never holds a token (DEC-125, "Boundaries"). The hook does not run where the built-in guard loads (docs, RES-307). It is in the path of each model request.
- **`resetsAt` gives the same.** On a login, `rateLimits` of `session.measure` had `resetsAt: "2026-12-07T07:00:00.000Z"`, and the output stream of the same run had the reset time 1796626800 for that window: the same instant (RES-271). The headers were not read in that run.
- In the dry runs Claude Code did not take the made-up headers: `rateLimits` stayed `[]` with an API key (runs e1, e2). So a dry session cannot test the usage limits.

### Names of the two texts that the type file does not have

| Name of the text | The type file of 2.1.334 |
|---|---|
| `$.timer.interval` | Absent: no `timer` namespace. The timers are `$.clock.every`, `$.clock.after` and `$.clock.sleep`. |
| The event `plugin.reload` | Absent. `plugin.register` fires "at load ... and at reload", and `session.start` comes for the new copy. |
| The event `model.request` | Absent. The event before each model request is `turn.step` (RES-307). |
| The event `model.complete` | It is the event of a mod's own `$.model.complete` call, not of a request of a turn. |
| `ui.press` for a key | It "Fires when a `Button` a render hook drew is pressed". The event of a key is `ui.key`. |
| `e.props.effort.level` of the `StatusLine` site | Absent in 2.1.334 and in 2.1.335 (RES-307). |

### State values and the store after DEC-195

Run s1 has a throwaway mod `sa`. Its `StatusLine` hook reads three state values, draws nothing, and writes one value that it learns in the draw: the prop `isWorking`. The run was made before Peter's rule for small probes; no probe followed it.

**A write draws the site again.**

| Write | What followed |
|---|---|
| `$.state.set` of a value that the draw read, from a `ui.key` hook | One draw of the `StatusLine` site 1 to 2 ms later, with the new value. The probe made no `$.ui.invalidate`. |
| The same for a value that the draw read with `read` and an atom | The same |
| A write of an equal value | The version went up, and the site drew again |
| A write by the new copy after a reload | A draw 5 ms later (debug log) |

**A value that the draw learns, written after the draw through `$.clock.after(0, fn)`.** The write went only when the learned value differed from the value that the draw read.

- 9 of 11 such writes landed, 2 to 19 ms after the draw. After each write the site drew again. That draw wrote again only when `isWorking` or the value had changed in that time, as at `/clear`. So no loop started: each chain ended with a draw that wrote nothing.
- 2 of 11 were refused, with the error text of RES-307: "state.set: denied: it was made while ui.render is being dispatched". Both were the write of the first draw of a process. In that draw the render hook of the probe still ran when the timer fired: it waited for a file read.
- The next draw wrote the value. So a write that is refused can go again.

**`/compact` and `/clear`.**

- `/compact` removed no state value: each value had its version after it.
- `/clear`: the two values that the probe did not write again were absent in the next draw. The probe wrote the third value in its `session.load` hook, after `next(e)` resolved; that write stayed, and a read 4 s later gave it.
- In that hook a `$.state.get` after `next(e)` gave the value of before the `/clear`. The hook had read the value before `next(e)`, and the type file says: "Every `get` of one dispatch reads one moment".
- The draw after the `/clear` read one value that was written again and two that were absent. So a draw can see a part of the values in that time.

**The time of a read in a draw.** The three reads of a draw took 0.4 to 2.3 ms together in 15 draws. They took 6.7 to 19.6 ms in the 5 draws that came first after a turn or a command started, and 16 ms and 3.2 ms in the first draw of the two processes.

**The store.**

| Call | Result | Time |
|---|---|---|
| `$.store.get`, ten times | The value | 0.49 to 0.87 ms |
| `$.store.set`, ten times, a value of about 200 characters | – | 0.95 to 1.58 ms |
| The first `$.store.get` in `session.start` | Absent, at version 0 | 45 ms; 17 ms in the second session |
| `$.store.set` with `ifVersion: 0`, key not set | `{ isSet: true, version }` | 2.5 to 5.3 ms |
| The same write again | `{ isSet: false }`, with the version of the first write | 1.2 ms |
| The same write from a second session of the same config folder | `{ isSet: false }`, with the version of the first session; the read gave the value of the first session | 2.7 ms |

- So the claim of the shared account file (R6.5: the write with the older version fails) works in the store, also between two sessions.
- Today each read of the shared file opens the file again with 4 calls (`mod/statusline/api.ts:264-272`).

Not from this run: what a state value holds after `/resume`, and a pane through a reload. The log file of the reloaded copy was empty at the end of the run. R16 has a rule that needs neither fact.

### The place of a value: what the facts say

RES-307 gives the facts for each kind of place. This table puts them beside the kinds of value of the inventory.

| Kind of value | Rows | What a `$.state` value would do | What the memory of the mod does |
|---|---|---|---|
| A value that Claude Code owns and the mod mirrors | 1, 4, 5, 6, 8, 9, 10 | `/clear` removes it, but the session keeps its directory, model, effort level and fast mode, and no `session.start` comes (RES-307 runs s2, h1). The mod must then write each value again in a `session.load` hook. A write from the `Welcome` hook is refused in the draw and lands 6 to 10 ms later through `$.clock` (RES-307 run s1). A reload keeps the value, and it can then be old: an event in the 51 ms of the reload is lost. | It stays through `/clear`. A reload loses it, and `session.start` and the `Welcome` draw of the new copy give each value again (P c1). |
| A read of the mod beside the draws | 2, 3, 12, 13, 16, 17, 18, 20 | The name list has about 250 KB, and a state value holds JSON only: "a Map or Set is `{}`". Each plugin can read each state value, so the login fact and the credits figures of rows 12 and 13 would be open to each plugin. A read that runs is a promise, which is not JSON. | It holds the last answer and the read that runs. A reload reads again. |
| A value that the person set for this session | 15 | It stays through a reload. No read gives it back, so this is the place for it. It ends at `/clear`. | A reload loses it: an option change would undo the key `t`. |
| A value that must come back with the conversation | 27 | With `lasts: "transcript"` a resume brings it back, a compaction carries it, and `/clear` starts with no value. The value is in the transcript file. | A new process loses it. |
| The focus and the open dialog | 21 to 26 | It stays through a reload. Each key needs a `$.state.get` and a `$.state.set`: 0.4 to 25.2 ms, inside the 50 ms bound in each of 360 keys (P k1 to k4). Four writes come from render hooks, where a `$.state.set` is refused. | The key hook and the draws read and write it with no call. A reload ends the focus; no key of the person can cause one while the focus is on. |
| A value that must come back in each new session | None today | Only the store gives this. The store is one file for each plugin, for all projects (RES-307 run s1). | – |

- An atom is a description of one `$.state` value in the mod's own code (RES-307). It has the limits of that value. Nothing in the type file ties an atom to an event.
- The store can take the place of the shared account file: it has `ifVersion`, and all sessions of one config folder share it (T). The file is built and tested (`account-file.ts`, 499 lines), and the store would not make it shorter. Not tested.

### Where the approach makes the mod simpler, and where it does not

Simpler:

- **The effort level** (rows 6, 7): the model pill shows a change at once. The value `effortSet` and its rule go.
- **The model, fast mode, the context, the usage limits** (rows 4, 5, 8, 9, 10): 4 of the 6 calls of each draw go. The draw reads memory.
- **The facts for the keys** (row 22): the second copy goes. The keys and the draw read the same values.
- **The fixed facts** (row 18): 3 calls each 5 seconds become one read at the start.
- **The git watch** (row 30): the flag goes, and the watch works after a reload.
- **The reads** (rows 2, 3, 12, 13): a timer starts them, not a draw. A read that ends asks for one draw.
- **The repaint**: the draw each second goes. A draw comes when a value changes, and one time each minute for the clock.

Not simpler:

- **The directory** (row 1): no event carries it, and two reads at an event gave the old folder. It needs a read at `turn.step` and at `session.state` `idle`, and the read each 5 seconds for the cases that no run had.
- **The context after a compaction** (row 9): no event tells the reset, and a read at `session.compact` is too early. The mod must take the count as absent there.
- **The mod's own calls** (rows 4, 8): the mod's own `config.set` hook does not hear them, and Claude Code asks for no draw. The action must read the value again and ask for the draw, as `runActions` does today.
- **Git, the pull request, the account data, the two gates** (rows 2, 3, 12, 13, 16, 17): the reads of today stay. Only what starts them changes.
- **The focus and the dialogs** (rows 21, 23 to 26): they are event-driven today. Nothing changes.

### What is not verified

- Each case that needs a login: `rateLimits` in `session.measure` in a run of this record; an event for a usage limit with no turn; fast mode that Claude Code turns off itself; a `fast` row that comes or goes; a login or a logout in a session.
- The time of a key with state calls in a session with the plugins of Peter and a long conversation.
- An event that comes in the 51 to 81 ms of a reload.
- A model change that Claude Code makes itself, such as a fallback model, and if a `Welcome` draw comes for it.
- The `Welcome` text while the transcript of a sub-agent is on the screen. The type file says that `props.model` is then the model of that agent. Not tested: if `isLive` is `false` then.
- The `config.set` hook for a change in the `/config` menu.
- Each event where the built-in guard loads. The docs list `classic.<Event>`, `settings.read` and `session.compact` as hooks that do not run there (RES-307). The guard was not loaded in the runs.
- The design of R16 in the built mod. No run used the built mod.

## Findings

The code of the mod, R = the repo at `17e90be0`:

- The draw reads the directory, the model id and the clock, then the slow facts, then the usage, the `fast` row, the icons, the account facts and the cut of key `t`. Source: R/mod/statusline/draw.ts:297-318, checked 2026-12-02.
- The slow facts are read at the first draw, at a new directory or model id, and each 5 seconds (`SLOW_READ_MS`). They hold the `statusLine` setting, the screen reader fact, the platform, the test dialog variable, the version, the git facts, the model name and the saved settings. Source: R/mod/statusline/draw.ts:101-111, R/mod/statusline/draw.ts:142, R/mod/statusline/draw.ts:186-227, checked 2026-12-02.
- `noteTurnStep` keeps the effort of a `turn.step` of the main conversation and removes `focus.effortSet`. `noteWelcome` keeps `props.model` of a live `Welcome` site. `effortLevel` takes the `turn.step` value when one is there, and else the `Welcome` text, the saved setting and `medium`. Source: R/mod/statusline/draw.ts:152-165, R/mod/statusline/effort.ts:48-54, checked 2026-12-02.
- `noteActionDone` keeps the effort level of an effort call that worked, in `effortSet` and in the facts of the focus. The draw gives `effortSet` to the Model dialog before the effort level of the model pill. Source: R/mod/statusline/focus.ts:114-122, R/mod/statusline/draw.ts:339, checked 2026-12-02.
- The start function keeps one timer, `$.clock.every(1000, fn)`. Each tick calls `repaint`, and each 60th tick runs the round of the account data. Source: R/mod/statusline/start.ts:24, R/mod/statusline/start.ts:67-73, R/mod/statusline/api.ts:192-198, R/mod/statusline/api.ts:227-247, checked 2026-12-02.
- `pullRequestOf` starts a read from a draw: at a new key of working tree, branch and remote, and each 5 minutes. Source: R/mod/statusline/pull-request.ts:44, R/mod/statusline/pull-request.ts:184-208, checked 2026-12-02.
- The account facts are read at the first draw, each minute (`ACCOUNT_READ_MS`) and after a round of the account data (`markStale`). Source: R/mod/statusline/account-facts.ts:66, R/mod/statusline/account-facts.ts:76-78, R/mod/statusline/account-facts.ts:140-150, R/mod/statusline/draw.ts:180-184, checked 2026-12-02.
- `watchesGit` is a module variable. Only `watchStatuslineGit`, the `classic.SessionStart` hook, sets it. `noteStatuslineFileChanged` returns at once while it is `false`; else it removes the slow facts, so the next draw waits for a new read. Source: R/mod/statusline/api.ts:606-646, R/mod/statusline/draw.ts:171-173, checked 2026-12-02.
- The focus state is a module value with the focus stop, the focus stops that show, the facts of the last draw, the open dialog, `bandHidden`, `dialogInPane`, `paneOpen` and `effortSet`. Source: R/mod/statusline/focus.ts:71-108, checked 2026-12-02.
- Each draw writes the facts of the focus: the directory, the cut, the platform, the `fast` row, the model id, the effort level, the account rule and the test dialog. Source: R/mod/statusline/draw.ts:367-377, R/mod/statusline/focus.ts:428-438, checked 2026-12-02.
- `runActions` runs each action of a key or a dialog and then calls `repaint`. Source: R/mod/statusline/focus-hooks.ts:34-50, checked 2026-12-02.
- The mod declares two state values: `statuslineSessionEnd` and `statuslineSessionDirectoryCut`. Source: R/types/index.d.ts, checked 2026-12-02.
- The time to a reset is in whole minutes: `Math.floor((at - now) / 60_000)`. Source: R/mod/statusline/pills-right.ts:222-233, checked 2026-12-02.
- The replay of the focus reference has a list `EXCEPTIONS`, with the states, the difference and the rule of each exception. Source: R/mod/statusline/__tests__/focus-golden.test.ts:105-150, checked 2026-12-02.

The type file, T = /Users/peterkloss/Dev/ACMElabs/brain-statusline-mod/.claude-plugin/types/claude-code/index.d.ts (Claude Code 2.1.334):

- `session.measure`: "Fires when the engine measures the session and a unit moved: after each main-thread turn, and when a rate-limit window moves a whole point." Its input has `context`, `rateLimits`, `cost`, `promptCache` and `changed`. Source: T:6688-6698, T:17236-17268, checked 2026-12-02.
- `SessionContextUsage`: "`tokens` and `percent` are ... absent until the first response of the live window: a fresh session, or one just compacted, until its next response". Source: T:16790-16797, checked 2026-12-02.
- `config.set`: "Fires when a `/config` row is about to change, from the menu or a plugin's `$.config.set`; `next(e)` resolves to `{ value }` once written." Its input has `key`, `value`, `previous`, `provider` and `origin`. Source: T:6211-6223, T:2671-2699, checked 2026-12-02.
- `session.start`: "Fires once per process for each loaded plugin, before the first prompt, then once per fresh load of one (never `/clear`)". Its input has `cwd`, `surface` and `isInteractive`. Source: T:6585-6598, T:17968-17984, checked 2026-12-02.
- `session.load`: "Fires when the conversation is about to be swapped: a resume, a clear, a branch or a rewind"; "`next(e)` resolves `{ id }` once the new one is bound". Source: T:6652-6666, checked 2026-12-02.
- `session.state`: "Fires when what the session is doing changes: `busy`, `waiting` on the person ... or `idle`"; "Only on a change, one at a time, a burst folding to the latest". Source: T:6721-6736, checked 2026-12-02.
- `ui.render`: "Fires when the engine is about to draw a component: once per input value (props, viewport width), plugin load or `$.ui.invalidate(\"ui.render\")`"; "Also on a write of `$.state` it read while drawn, at the redraw rate". Source: T:5752-5766, checked 2026-12-02.
- `ui.key`: "Later input waits; unanswered in 50 ms, `$` calls included, the key goes on". Source: T:5862-5884, checked 2026-12-02.
- `$.ui.invalidate`: "A redraw: ten a second at most, thirty in the terminal for a shown pane, expanded band and prompt hint (sooner calls fold)". Source: T:3098-3122, checked 2026-12-02.
- The `Welcome` props: `model` is "The model of the session, or of the agent whose transcript is on screen, with its effort where the logo names one"; `cwd` is "The working folder as the logo writes it; empty where it is hidden". Source: T:15287-15296, checked 2026-12-02.
- `isScreenReader`: "It can change: read it at each use, and do not keep it". Source: T:17111-17118, checked 2026-12-02.
- `watchPaths` is a result field of `classic.SessionStart` only. `CwdChangedHookInput` has `old_cwd` and `new_cwd`. Source: T:1833-1835, T:1889, T:5290-5294, checked 2026-12-02.
- `$.store.set`: "With `{ ifVersion }` it writes only while the key stands at that version"; "a Map or Set is `{}`". The store is "A JSON file of the plugin's own under the user's Claude Code configuration directory, which sessions share". Source: T:4733-4781, checked 2026-12-02.
- `$.state.get`: "Every `get` of one dispatch reads one moment, whatever is written meanwhile". Source: T:4797-4798, checked 2026-12-02.
- The type file has no `timer` namespace, no `plugin.reload` and no `model.request`: a search for each name gave 0 lines. The clock calls are `clock.now`, `clock.sleep`, `clock.after` and `clock.every`. Source: T:10335-10350, checked 2026-12-02.
- `model.complete` is "The argument of `$.model.complete(request, { signal })`", in the list of the calls on `$`. Source: T:9872-9878, checked 2026-12-02.
- `ui.press`: "Fires when a `Button` a render hook drew is pressed on a surface". Source: T:5776-5784, checked 2026-12-02.
- `HttpResponse.isStreaming`: "Set on what `next(e)` gives for an engine request: the body stays the engine's, streaming to its reader, and hooks read the status and headers". Source: T:7892-7917, checked 2026-12-02.
- `SessionRateLimit` has `kind`, `percentUsed` and `resetsAt`, "When the window resets, as an ISO 8601 timestamp". Source: T:17582-17598, checked 2026-12-02.
- `session.start`: "A later one runs its hooks alone: an enable, a worker respawn, or a reload". Source: T:6588-6590, checked 2026-12-02.

The older records:

- `session.measure` comes one time after each turn of the main agent, and not between the requests of a turn. A read of `$.session.usage()` in a `turn.step` hook of the second request gave the new count. Source: docs/research/RES-283-mod-message-to-the-main-agent.md:83, :198, :227, checked 2026-12-02.
- `session.measure` came one time in a session with three turns, because the two later turns changed no unit. Source: docs/research/RES-282-auto-compact-values-for-a-mod.md:304, checked 2026-12-02.
- `/cd` raised no `classic.CwdChanged`, and the `Welcome` hook ran again with the new `props.cwd`. Claude Code ran the `StatusLine` hook again within 20 ms of a resize. Source: docs/research/RES-272-mod-inputs-for-the-pills.md:29, :41, :224, checked 2026-12-02.
- A dry session has a `fast` row only with `CLAUDE_CODE_SKIP_FAST_MODE_ORG_CHECK=1`. `$.config.set` of `fast` on Haiku also moved the session to Opus 5.5, and the header line changed. Source: docs/research/RES-302-statusline-dialog-actions.md:103-114, :184, checked 2026-12-02.
- On a login the mod got `rateLimits: []` at the session start, and `[{ kind: "seven_day", percentUsed: 6, resetsAt: "2026-12-07T07:00:00.000Z" }]` at the `session.measure` after the turn. The output stream had `resetsAt: 1796626800` for that window. In fast mode the answer named no window. Source: docs/research/RES-271-mod-rate-limits-test.md:21, :48, :50, :58, checked 2026-12-02.
- Before the first answer of a run on a login, the usage pill showed a figure that can only come from `rateLimits`; RES-305 marks this as an inference. Source: docs/research/RES-305-statusline-checkpoint-25-login-runs.md:28, checked 2026-12-02.
- A hand edit of the user settings file reloaded a mod 1.0 s after the edit. Source: docs/research/RES-290-config-rows-shown-by-a-switch.md:87-88, checked 2026-12-02.
- The effort level, the state values, the store, the session events and the file watch after a reload. Source: /Users/peterkloss/Dev/ACMElabs/brain-statusline-mod/docs/research/RES-307-statusline-effort-level-sources.md at `e647b81f`, parts "Answer", "State values, atoms and the store" and "Native events for git and the session", checked 2026-12-02.

The probe runs, V = /Users/peterkloss/Dev/ACMElabs/brain-statusline-scratch/session-5/spec-state:

- Method: the harness of RES-307, copied. Claude Code 2.1.334 in a pseudo-terminal of 160 by 40, fullscreen rendering, the model Opus 5.5, in a throwaway git repo `gitproj`. Each session had a throwaway `HOME` and `CLAUDE_CONFIG_DIR`, a dummy `ANTHROPIC_API_KEY`, `ANTHROPIC_BASE_URL` set to the stand-in on 127.0.0.1:38411, `CLAUDE_CODE_DISABLE_NONESSENTIAL_TRAFFIC=1`, `CLAUDE_CODE_SKIP_FAST_MODE_ORG_CHECK=1` and no `statusLine` command. The probe `sv` logs each candidate event with a time and with what a read gives then. F5 at the prompt runs one read or one call. The command of each run is `bun values.ts <run> <phase>`. Source: V/harness/values.ts, V/harness/stub.ts, V/market/sv/hooks/mod.tsx, V/market/rs/hooks/mod.tsx, checked 2026-12-02.
- Run a1 (`values`), fast mode: typed `/fast on` at 24755 ms; `config.set` in the probe's own hook at 24789 ms; `next(e)` gave `{ value: true }` and the row had `value: true` at 24841 ms; `StatusLine` draws with `isWorking: true` at 24766 ms and `false` at 24914 ms. Typed `/fast off`: `command.run` at 29861 ms, `config.set` at 29878 ms. Source: V/out/a1-timeline.txt, checked 2026-12-02.
- Run a1, the probe's own `$.config.set` of `fast`: the star probe heard `config.set` with `origin: { kind: "plugin", name: "sv" }` at 32863 ms; the timeline has no `config.set` row of the probe; the call gave `{ value: true }`; no `StatusLine` draw came between 29966 ms and 38485 ms. Source: V/out/a1-timeline.txt, checked 2026-12-02.
- Run a1, one turn: `turn.step` `{ index: 0, effort: "medium" }` at 38575 ms with a read of `context: { window: 1000000 }`; `turn.complete` at 39251 ms; `session.measure` at 39252 ms with `context: { tokens: 2200, window: 1000000, percent: 0 }`, `rateLimits: []` and `changed: ["context", "cost", "promptCache"]`. Source: V/out/a1-timeline.txt, checked 2026-12-02.
- Run a1, the tool `cd sub`: the read at the end of the `tool.call` hook at 42457 ms gave `gitproj`; the read at `turn.step` `{ index: 1 }` at 42477 ms gave `gitproj/sub` and 3200 tokens; `session.measure` at 43126 ms had 4200 tokens. The timeline has no `classic.CwdChanged`. Source: V/out/a1-timeline.txt, checked 2026-12-02.
- Run a1, the model: the probe's `$.config.set` of `model` at 109196 ms; `classic.PostModelSwitch` at 109215 ms; `Welcome` draw "Sonnet 5.5" at 109251 ms with the reads `claude-sonnet-5-5` and "Sonnet 5.5" in 33 ms. The typed `/model haiku` showed "Switch model?"; after Enter `config.set` at 118405 ms, `classic.PostModelSwitch` at 118411 ms, `Welcome` draw "Haiku 5.5" at 118454 ms. Source: V/out/a1-timeline.txt, V/out/a1-A-05-160x40-model-haiku.txt, checked 2026-12-02.
- Run a1, `/compact` and `/clear`: `session.compact` resolved at 182353 ms with `tokensBefore: 4567` and `tokensAfter: 3245`; the read at that time gave 4200 tokens; the read at 190019 ms gave no `tokens`. `/clear`: `session.load` at 192109 ms, `session.end` at 192112 ms, `classic.SessionStart` `{ source: "clear" }` at 192126 ms, `session.load` resolved at 192155 ms with a read of `context: { window: 1000000 }`, `session.state` `idle` at 192202 ms. No `Welcome` row is between 191495 ms and 197600 ms. Source: V/out/a1-timeline.txt, checked 2026-12-02.
- Run a1: 20 `StatusLine` draws, 19 with a change of `isWorking`; the 17 measured sets of reads took 16 to 51 ms, and the set in `session.start` 114 ms. Source: V/out/a1-timeline.txt, checked 2026-12-02.
- Run b1 (`later`), `/compact`: `session.compact` resolved at 27756 ms with `tokensBefore: 8240` and `tokensAfter: 2855`. The reads: 8200 tokens at 0 ms and at 8 ms; no `tokens` at 59 ms, 206 ms, 1011 ms and 3006 ms. Source: V/out/b1-timeline.txt, checked 2026-12-02.
- Run b1, the directory: tool `cd sub`, old folder at 38402 ms (`tool.call` end), new folder at 38426 ms (`turn.step`, index 1). Typed `/cd <repo>`: `command.run` start at 43071 ms, a `Welcome` call with the same text at 43154 ms, the old folder at the end of the hook at 43212 ms, the new folder 8 ms after that. Typed `!cd sub`: `session.state` `busy` at 50202 ms and `idle` at 50245 ms, no other event of the probe, and the new folder at 54196 ms. Source: V/out/b1-timeline.txt, checked 2026-12-02.
- Run b2 (`later`, with the reads in the `session.state` hook): at `idle` after one turn the read gave 13200 tokens (24034 ms); after `/compact`, `session.compact` resolved at 27742 ms and the `idle` read at 27798 ms gave no `tokens`; after the turn with the tool `cd` it gave `gitproj/sub` (39048 ms); after `/cd <repo>` it gave `gitproj` (42999 ms); after `!cd sub`, `busy` at 49978 ms and `idle` at 50028 ms with `gitproj/sub`. Each read took 6 to 17 ms. Source: V/out/b2-timeline.txt, checked 2026-12-02.
- Run c1 (`watch`): `classic.FileChanged` for `gitproj/.git/HEAD` with `event: "change"` at 23273 ms (checkout at 22665 ms); reload at 26667 ms, `register` at 26718 ms, `Welcome` draw at 26778 ms, `session.start` at 26786 ms; `classic.FileChanged` in the new copy at 32802 ms (checkout at 32199 ms); after `/clear` at 41430 ms (checkout at 40825 ms); after `/cd gitproj/sub` at 49557 ms (checkout at 48949 ms). The `Welcome` draw after that `/cd` had the read `gitproj/sub`. Source: V/out/c1-timeline.txt, checked 2026-12-02.
- Run d1 (`invalidate`): with no call, no `StatusLine` draw followed the `Welcome` draw at 22717 ms. With `$.ui.invalidate("ui.render")` in the `Welcome` hook: `Welcome` draw at 27205 ms, `StatusLine` draw at 27210 ms. From `$.clock.after(0, fn)`: `Welcome` draw at 31715 ms, the call at 31722 ms, `StatusLine` draw at 31727 ms. The debug log has "ui.invalidate nested in sv" and no refusal. Source: V/out/d1-timeline.txt, V/out/d1-A-debug.log:1147, checked 2026-12-02.
- Run e1 (`measure`; the stand-in sent made-up headers of the usage limits): no `session.measure` before the first turn; `session.measure` at 25519 ms, 28642 ms and 31658 ms with 2200, 3200 and 4200 tokens, each 1 to 2 ms after `turn.complete`, and each with `rateLimits: []`. The reads at `turn.complete` gave the same counts. Source: V/out/e1-timeline.txt, checked 2026-12-02.
- Run e1, the reload: option write at 35071 ms, `register` at 35152 ms, `Welcome` draw at 35207 ms, `session.start` at 35214 ms with the read `context: { tokens: 4200, window: 1000000, percent: 0 }` in 49 ms. No `session.measure` came before the next turn. Source: V/out/e1-timeline.txt, checked 2026-12-02.
- Run e1, the sub-agent: the main turn ended at 42594 ms with 6200 tokens and `session.measure` at 42597 ms. The `turn.step` and the `turn.complete` of the sub-agent (43429 ms) had a read of 6200 tokens, and no `session.measure` followed. The next turn of the main conversation ended at 44105 ms with 9200 tokens, and `session.measure` came at 44111 ms. Source: V/out/e1-timeline.txt, checked 2026-12-02.
- Run e1, a turn of 6 s: `turn.step` at 52525 ms; a read at 55021 ms gave 9200 tokens; `turn.complete` at 58597 ms with 10200 tokens; `session.measure` at 58599 ms. Source: V/out/e1-timeline.txt, checked 2026-12-02.
- Run e1, the outside write of the option to `settings.json` at 60996 ms: `register` of a new copy at 62099 ms, `session.start` at 62171 ms with a read of 10200 tokens in 54 ms. Source: V/out/e1-timeline.txt, checked 2026-12-02.
- Run e2 (`headers`): the `http.fetch` hook of a model request had `next.origin` `{ plugin: "engine", tier: "core" }`; `next(e)` resolved to an object with the one key `value`, with `status: 200`, `isStreaming: true`, a `text` of length 0 and 15 header names, 11 of them `anthropic-ratelimit-unified-*`. `session.measure` and `$.session.usage()` still had `rateLimits: []`. Source: V/out/e2-timeline.txt, V/harness/stub.ts, checked 2026-12-02.
- Run e3 (`headers`): `e.init.headers` of that event had 17 names, with `x-api-key`; `e.init.body` had 55,933 characters. The probe logged no header value. Source: V/out/e3-timeline.txt, V/market/sv/hooks/mod.tsx, checked 2026-12-02.
- Run k1 (the probe `sk` alone) and run k2 (with the star probe): 270 keys each, in three conditions; the figures of the table "The focus state in a `$.state` value". No key took more than 25.24 ms, each key reached the hook, and the prompt held no key of the probe after each batch. Source: V/harness/keys.ts, V/market/sk/hooks/mod.tsx, V/out/k1-keys.txt, V/out/k2-keys.txt, V/out/k1-keys.json, V/out/k2-keys.json, checked 2026-12-02.
- Run k3 (the probe `sk` alone) and run k4 (with the star probe): the same test, with the key `z` as a read and a write of a module variable; the figures of the second table of that part. No key took more than 25.14 ms, and the prompt held no key of the probe. Source: V/out/k3-keys.txt, V/out/k4-keys.txt, V/out/k3-keys.json, V/out/k4-keys.json, checked 2026-12-02.
- Run s1 (`bun atoms.ts s1`, the probe `sa`), a write and a draw: `$.state.set` of `a` at 21634 ms and the `StatusLine` draw with `v1` at 21636 ms; the same value again at 23636 ms gave version 2 and a draw at 23637 ms; the write of the value that the draw reads with `read` at 27640 ms and the draw at 27641 ms. Source: V/harness/atoms.ts, V/market/sa/hooks/mod.tsx, V/out/s1-timeline.txt, checked 2026-12-02.
- Run s1, the write after a draw: 11 writes through `$.clock.after(0, fn)`. Write 1 of each of the two sessions was refused 12 ms and 2 ms after its draw, with "state.set: denied: it was made while ui.render is being dispatched, and drawing is pure". Each other write landed 2 to 19 ms after its draw, and each chain of writes ended with a draw with `write: "none"`. Source: V/out/s1-timeline.txt, checked 2026-12-02.
- Run s1, `/compact`: after `session.compact` resolved, `a` had `v2` at version 3. `/clear`: `session.load` at 52485 ms; the `get` after `next(e)` gave `v2` at version 3; the `set` of `a` gave version 6; the draw at 52507 ms read the new `a`, and `b` and `seen` as absent; the read at 56463 ms gave the new `a` and `b` at version 0. Source: V/out/s1-timeline.txt, checked 2026-12-02.
- Run s1, the reads of a draw: `readMs` 0.41 to 2.28 in 15 draws; 7.29, 7.32, 19.63, 6.71 and 9.05 in the first draw after a turn or a command started; 16 and 3.15 in the first draw of the two processes. Source: V/out/s1-timeline.txt, checked 2026-12-02.
- Run s1, the store: ten `get` 0.49 to 0.87 ms and ten `set` 0.95 to 1.58 ms; `set` with `ifVersion: 0` gave `isSet: true` and then `isSet: false` with the same version; in `session.start` of the second session the read gave the value of the first session and the claim gave `isSet: false`. Source: V/out/s1-timeline.txt, checked 2026-12-02.
- Run s1, after the reload: `plugin.register` at 00:11:53.635, a `state.set` of the new copy at 00:11:59.101 and a `ui.render` of the `StatusLine` site that settled at 00:11:59.106. The log file of that copy has 0 bytes. Source: V/out/s1-A-debug.log:647-675, V/log/sa-s1-1796256713638.json, checked 2026-12-02.
- Each read of the shared account file opens the file again, with 4 mods API calls. Source: R/mod/statusline/api.ts:264-272, checked 2026-12-02.
- The guard was not loaded: "cc-plugin-sec-default@builtin not seated: no managed settings and not a Team or Enterprise organization (none)". Source: V/out/a1-A-debug.log:72, checked 2026-12-02.
- RES-307 run h1, read for this record: no `session.measure` after `/compact`, after the reload, after `/clear` or after `/resume`; `classic.SessionStart` at `/clear`, at `/resume` and at `/branch`. Source: /Users/peterkloss/Dev/ACMElabs/brain-statusline-scratch/session-5/res-effort/out/h1-timeline.txt, checked 2026-12-02.

Side effects of the runs:

- No run changed a file of Peter. `~/.claude/settings.json` has the change time 11:52 and `~/.claude/statusline.ts` 2026-12-01 13:41; the first run started at 15:10. Each write went to the probe folder V. No window opened. The outside write of run e1 went to the throwaway `cfg-e1/settings.json`. Source: `ls -la` of the two files, checked 2026-12-02.
- The stand-in got 156 requests in the 13 runs. No request went to Anthropic: `ANTHROPIC_BASE_URL` was the stand-in, and nonessential traffic was off. Source: V/log/stub-log.txt, checked 2026-12-02.
- The sessions loaded no skill of Peter. The project folder is its own git repo, and the debug log says `project=[]` and "Loaded 0 unique skills". Source: V/out/a1-A-debug.log:23, V/out/a1-A-debug.log:28, checked 2026-12-02.

## Follow-ups
- For Peter: the eight points of the list "Open for Peter" of SPEC-010 R16.
- A check on Peter's login, with his approval: does the built-in guard load? The docs list `classic.<Event>` and `session.compact` among the hooks that do not run there (RES-307).
- A check on Peter's login, with his approval: `rateLimits` in `session.measure`, and what a mod hears when Claude Code turns fast mode off itself.
- A check with a sub-agent: the `Welcome` text and `isLive` while the transcript of the sub-agent is on the screen.

## Next action
None.
