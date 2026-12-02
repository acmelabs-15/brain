---
id: RES-307
status: resolved # in-progress | resolved
kind: research
from: SPEC-010 # a row (IDEA-NNN#NN, SPEC-NNN#NN), an idea or spec (IDEA-NNN, SPEC-NNN), or user
date: 2026-12-02
outcome: answered
---
# RES-307: How a mod learns the effort level of a session, and a change of it

## Question
How can a mod learn the effort level that a Claude Code session holds now, and how can it learn of a change of that effort level at the time of the change?

The model pill has an effort segment. The mod takes its effort level from a chain of sources: the `effort` of the last `turn.step`, else the text of the `Welcome` site, else the saved setting, else `medium` (SPEC-010 R2.3, DEC-151, DEC-187). After a typed `/effort high`, or after the Model dialog runs `$.command.run({ command: "effort", args: "high" })`, the model pill shows the old effort level until the next turn starts. Peter asks if a hook can tell the mod when the real effort level changes. The model pill must show what the session uses, and never what the mod only asked for.

The five points:

1. A read: does a mods API call give the effort level of the session now?
2. An event: which hook fires when the effort level changes, for which kind of change, before or after Claude Code holds the new effort level, and with what data?
3. The timing: when does a typed `/effort` take effect in a running turn, and when does `$.command.run` resolve?
4. The cases that a source misses: `max` is not saved; each model has its own saved effort level; a model change can change the effort level; another session can change the saved setting.
5. What "in use" means: when can a mod first know that a request used the new effort level, and what can it know before that?

## Answer
The done condition: each of the five points has an answer with a source, and each claim that is not verified has that mark. All five have an answer. The sources are the type file of Claude Code 2.1.334, the Claude Code docs, and 14 dry sessions of Claude Code 2.1.334 with two throwaway probe mods and a local stand-in for the API. No session used a login, and no request went to a model.

The short answer:

1. **No read.** No mods API call gives the effort level of the session. `$.settings.read` gives only the saved effort level, and a running session can use a different one.
2. **One event gives the real effort level: the draw of the `Welcome` site.** Claude Code runs the `ui.render` hook of the `Welcome` site again at each change of the effort level that it holds, 4 to 24 ms after the command, the call or the key. Only the mod's own call in a running turn comes later (point 3). `props.model` then names the new effort level. This is true for a typed `/effort`, the slider, the `/model` picker, the mod's own `$.command.run`, and a model change. The mod has this hook already. It ignores the new text after the first `turn.step`. That is the cause of the old effort level on the model pill.
3. **A `command.run` hook is the wrong source.** It gives the effort level that was asked for, not the one that Claude Code set. It does not hear the mod's own `$.command.run`. It gets no effort level from the slider, the `/model` picker or a model change.
4. **The timing differs.** A typed `/effort` runs at once, also in a running turn. The mod's `$.command.run` waits until the turn ends. In each case the `Welcome` site draws again only when Claude Code holds the new effort level.
5. **"In use" starts with the next message of the person.** A tool request of the running turn still carries the old effort level, while `turn.step` already names the new one. Only the request body, which an `http.fetch` hook can read, shows what a request carried.

Words in this record:

- "Dry session": a session with a throwaway home and config folder, a dummy API key, and the stand-in as the base URL.
- "Probe": the throwaway mod `re`. It logs each candidate hook and each candidate read with a time. F5 at the prompt runs one call, as the Model dialog does (a promise that the `ui.key` hook starts and does not wait for).
- "Star probe": the second throwaway mod `rs`. It has one `*` hook and logs the name of each event.
- "Stand-in": a local server on 127.0.0.1:38397 that answers a model request and logs its `output_config`.
- "Pick": an effort level that a person or a mod sets in the session, with `/effort` or the `/model` picker.
- "Request body": the JSON that Claude Code sends to the API. Its `output_config.effort` is the effort level that the request uses.

### Point 1: a read

| Call | Result | Run |
|---|---|---|
| `$.session.model()` | The model id only | i2 |
| `$.session.usage()`, with and without `breakdown: "summary"` | No field with the word "effort" | i2 |
| `$.session.info()` | No field for the effort level | i2 |
| `$.config.list()` | 40 rows, none for the effort level | i2 |
| `$.command.list()` | `effort`: "Set the model's effort level". It names no effort level. | i2 |
| `$.agent.list()` | `[]`. It lists agents, not the main conversation. | i2 |
| `$.settings.read({ key: "modelSettings" })` | The saved effort level of each model. Not `max`, not an effort level for this session only. | i2, r1 |
| `$.settings.read({ key: "effortLevel" })` | `undefined` in each run | i2 |
| `$.env.get("CLAUDE_EFFORT")`, `$.process.hookEnv()`, the environment of a child of `$.process.run` | No effort level | i2 |
| `$.env.get("CLAUDE_CODE_EFFORT_LEVEL")` | The value of the variable, when the person set it: `low` in run e1 | e1 |
| `$.session.messages({ last: 12 })` | The rows of the conversation, with the answer text of each `/effort` command | i2 |
| `$.command.run({ command: "effort", args: "status" })` | `{}` in an interactive session, and two new rows in the conversation (RES-272). Not tested again. | – |

- The saved setting was wrong for the session in four cases: `max` (i2), an outside write (o1), a model change after a pick (m1), and the environment variable (e1).
- `$.model.fork` returns the effort level that its request ran at (type file). It makes a model request, so it is no read. Not tested.

### Point 2: an event

Each time is from the timeline of a run. "Asked" is the effort level in the command. "Set" is the effort level that Claude Code holds afterwards.

| Candidate | Typed `/effort <level>` | The mod's own `$.command.run` | Slider, `/model` picker | Model change | When | What it gives |
|---|---|---|---|---|---|---|
| `ui.render` hook of `Welcome` | Yes, 6 to 12 ms after the command starts | Yes, 19 to 24 ms after the call at idle | Yes, 4 to 7 ms after Enter | Yes, 12 to 13 ms after the call | After Claude Code holds the effort level | The set effort level, in the text of `props.model` |
| `command.run` hook for `effort` | Yes | No. Another plugin's hook hears it. | Slider: `args: ""`. Picker: command `model`, `args: ""`. | No | The hook starts before the change. `next(e)` resolves from 6 ms before to 23 ms after the `Welcome` draw. | The asked effort level, in `args` |
| `turn.step` hook | At the next request | At the next request | At the next request | At the next request | Before each model request | The effort level that the engine names for the request |
| `session.append` hook, door `command` | Yes, 38 to 49 ms after the command starts | Yes | Yes | No row for `$.config.set` | After the change | Claude Code's answer text, such as "Set effort level to max (this session only)" |
| `settings.read` hook, origin engine | Yes, for a saved effort level | Yes | Yes | No new effort level | After the write | The saved settings, not the effort level of the session |
| `classic.ConfigChange` | No | No | No | No | 1.0 s after an outside write | The path of the settings file |
| `classic.PostModelSwitch` | – | – | – | Yes, 3 to 6 ms before the `Welcome` draw | After the model change | The two model ids, no effort level |
| `classic.Stop`, `classic.PostToolUse` | At the next tool call or turn end | The same | The same | The same | In a turn only | `effort.level`: the effort level set at that time |
| `StatusLine` site, `props.text` | Yes, 0.3 s later | Yes | Yes | Yes | After the change | `effort.level` of the statusline JSON. Only with a `statusLine` command. |
| `http.fetch` hook, origin engine | At the next request | The same | The same | The same | As each model request leaves | The request body |
| `config.set` hook | No: the effort level has no `/config` row | No | Picker only: `key: "model"` | Yes, but not for the mod's own `$.config.set` | – | The model alias, no effort level |
| `session.state` hook | `busy` then `idle` around each command | The same | `waiting`, `dialog open` | No | – | No effort level |

The `Welcome` site in detail:

- It gave the set effort level, not the asked one. With `maxEffortLevel: "medium"`, a typed `/effort high` gave "Haiku 5.5 with medium effort" (k1). With `CLAUDE_CODE_EFFORT_LEVEL=low`, a typed `/effort high` gave "Haiku 5.5 with low effort", and the next request carried `low` (e1).
- It ran in fullscreen rendering and in the classic renderer (i2, c1). It ran after turns. It ran in the classic renderer with the header off the screen (s1). RES-272 found the same in fullscreen rendering before the first turn.
- It did not run when the effort level did not change. With the cap at `medium`, the mod's `/effort xhigh` left the text as it was, and the hook made no new call (k1).
- After a reload of the probe, the new copy got the text 16 ms after `register`: "Haiku 5.5 with max effort" (r1). The effort level of the last `turn.step` is lost at a reload.
- The text names no effort level in three cases, and is then only "Haiku 5.5": no pick and no saved effort level (i2, start); after `/effort auto` (x1); at the start with the environment variable (e1).
- The text is not a typed interface. The mod already tests it against a strict pattern (DEC-151).
- The site is "Raised on the terminal surface only" (type file). The `StatusLine` site has the same limit.

The `command.run` hook in detail:

- The probe's own hook did not hear the probe's own call. The debug log said: `hooks module re@re-market command.run skipped: re-entry (the plugin's own code raised it; origin re)`. The star probe heard the same call with `origin: { kind: "plugin", name: "re" }` (i2).
- RES-272 found that a mod heard its own call in a `-p` session. That call came from a `session.start` hook. Not verified: the rule that decides which of its own calls a mod hears.
- `next(e)` resolved to `{ ref: 1 }` with no text in each run. So the hook cannot read Claude Code's answer.
- For `/effort max` the hook's `next(e)` resolved 4 to 6 ms before the `Welcome` draw (i1, i2, c1). For a saved effort level the draw came first.

### Point 3: the timing

| Action | When Claude Code holds the new effort level | When the call resolves | Run |
|---|---|---|---|
| Typed `/effort high` at idle | 7 to 11 ms after the command starts | – | i1, i2, c1 |
| Typed `/effort high` in a running turn | At once: 6 to 8 ms after the command starts. The command does not wait. | – | t1, t2, q1 |
| The mod's `$.command.run` at idle | 19 to 24 ms after the call | 33 to 39 ms after the call, with `{}` | i1, i2, c1, s1 |
| The mod's `$.command.run` in a running turn | 29 to 30 ms after the turn ends. Until then the session holds the old effort level. | 9.7 s after the call, 52 ms after the turn ends | t1, t2 |

- The type file says of `$.command.run`: "queued and run once the session is idle". The typed command has no such wait in 2.1.334. The docs say that before v2.1.242 Claude Code could put `/effort` in the queue until the turn end.
- While the mod's call waits, each source still gives the old effort level, and that is correct. The Model dialog keeps the asked effort level only from the time that its call resolves (task 51).
- A saved effort level was in the settings file before the hook's `next(e)` resolved (i2).
- The statusline JSON followed 0.3 s after each change.

### Point 4: the cases that a source misses

"Yes" means that the source gave the effort level of the session in that case.

| Source | `max` | A saved effort level for each model | A model change brings another effort level | Another session changes the saved setting |
|---|---|---|---|---|
| `Welcome` text | Yes (i2, r1) | Yes (m1) | Yes, 12 ms after the call (m1) | Yes: the text did not change, and the session did not change (o1) |
| `turn.step` | Yes, at the next request | Yes, at the next request | Yes, at the next request. Old until then. | Yes |
| Saved setting (`modelSettings`) | No: the file kept `low` while the session used `max` (i2) | Yes, with no pick in the session | No, after a pick: the file said `low`, the session used `high` (m1) | No: the file said `high`, the session used `low` (o1) |
| `command.run` hook | Yes for a typed `max`; no for the mod's own call | No | No: no command runs | Yes: no event comes, and none is needed |
| Statusline JSON | Yes | Yes | Yes | Yes |
| Request body | Yes, at the next request | Yes, at the next request | Yes, at the next request | Yes |

The facts behind the table:

- **`max`:** the answer was "Set effort level to max (this session only)". The settings file kept the older saved effort level. The `Welcome` text said "with max effort", and the next request carried `max` (i2).
- **A model change with no pick:** the session started on Haiku with the saved effort level `low`. `$.config.set` of `model` to `sonnet` gave "Sonnet 5.5 with xhigh effort", the saved effort level of Sonnet. The next request carried `xhigh` (m1).
- **A model change after a pick:** after a typed `/effort high` on Sonnet, the change to Haiku gave "Haiku 5.5 with high effort". The saved effort level of Haiku was `low`. The next request carried `high`. So a pick stays through a model change (m1).
- **Another session:** an outside write changed the saved effort level from `low` to `high`. `classic.ConfigChange` fired 1.0 s later. The session did not change: the `Welcome` text, the statusline JSON and the next request stayed at `low` (o1). With a pick of `max` in the session, the result was the same (i2).
- **A cap:** with `maxEffortLevel: "medium"`, `/effort high` set `medium`. The `command.run` hook got `args: "high"` (k1).
- **The environment variable:** with `CLAUDE_CODE_EFFORT_LEVEL=low`, `/effort high` wrote `high` to the settings file and did not change the session. The answer was "CLAUDE_CODE_EFFORT_LEVEL=low overrides this session — clear it and high takes over" (e1).
- **The launch flag:** with `--effort high` the `Welcome` text at the start was "Haiku 5.5 with high effort", and the settings file had no effort level (f1).
- **The keyword `ultrathink`:** `turn.step` and the request body carried `xhigh` for that one turn. The `Welcome` text and the statusline JSON stayed at the effort level of the session. The next turn carried `medium` again (x1). So `turn.step` can give the effort level of one turn, which is not the effort level of the session.

### Point 5: what "in use" means

- The effort level is a field of each request body. In 56 requests of the runs, the stand-in logged it.
- **The first request of a turn:** in each of 51 such requests, the `effort` of `turn.step` was the effort level of the request body.
- **A tool request of the turn in which the effort level changed:** `turn.step` named `high`, and the request body carried `medium` (t1 and t2, one request each). `classic.PostToolUse` and `classic.Stop` also said `high`. The type file says the same: on a model that takes effort per message, "a level on tool results alone is not sent if another is in force".
- **With a message in the queue:** after the typed `/effort high`, the person typed "keep going". The tool request then carried `high` (q1). The docs say: "the next message you send runs at that level".
- **The first point in time at which a mod can know that a request used the new effort level:** the `http.fetch` hook call for that request. Its `e.init.body` is the request body as text, 71,000 to 74,000 characters in the runs (t2, q1, x1).
- **With typed data only:** the first `turn.step` of the next turn. Its `effort` was correct in each run. A `turn.step` with an index above 0 can name an effort level that the request does not carry.
- **Before that:** the mod can know that Claude Code holds the new effort level, from the `Welcome` text. It can know that the next message of the person will use it, from the docs. It cannot know more.
- The `http.fetch` hook for Claude Code's own requests does not run where the built-in guard loads (docs). The guard also stops the hooks on `classic.*` and `settings.read`. It loads on a machine with managed settings and on a Team or Enterprise login. The guard was not loaded in the runs. Not verified: Peter's login.

### What is not verified

- A session on Peter's login. No run used a login. Open there: whether the guard loads, and whether a typed `/effort` in a running turn has the same timing.
- A model with no effort level, the Desktop app and VS Code.
- An effort level from a skill or a sub-agent. The docs say that it holds for one turn, as `ultrathink` does.
- The slider with `s` after the first turn. RES-272 tested it before the first turn.
- The rule that decides which of its own calls a mod hears (point 2).
- That the `Welcome` hook runs under the built-in guard. The docs list does not name `ui.render`.

## Findings

Capability check:

- The type file names its version: "Written by Claude Code 2.1.334". `claude --version` gave `2.1.334 (Claude Code)`. Source: /Users/peterkloss/Dev/ACMElabs/brain-statusline-mod/.claude-plugin/types/claude-code/index.d.ts:1, checked 2026-12-02.
- `curl` fetched 11 docs pages with HTTP 200, last-modified Wed, 02 Dec 2026 21:03 to 21:46 GMT. Source: /Users/peterkloss/Dev/ACMElabs/brain-statusline-scratch/session-5/res-effort/docs/*.headers, checked 2026-12-02.
- `claude plugin validate` passed both probe mods ("Validation passed with warnings"). Source: /Users/peterkloss/Dev/ACMElabs/brain-statusline-scratch/session-5/res-effort/out/validate-re.txt, checked 2026-12-02.

The type file, T = /Users/peterkloss/Dev/ACMElabs/brain-statusline-mod/.claude-plugin/types/claude-code/index.d.ts:

- `turn.step` `effort`: "How hard the request asks the model to think: the level its loop, `CLAUDE_CODE_EFFORT_LEVEL`, turn or session set, or the model's default." "On a model that takes effort per message, a level on tool results alone is not sent if another is in force". Source: T:21615-21621, checked 2026-12-02.
- `AgentRequest.effort`: "The step's `effort` as the hooks left it, unless a limit lowered it or another level was in force". It is on `$.agent.list()` only. Source: T:551-557, checked 2026-12-02.
- `TurnStepResult` has `turnId`, `index`, `answer`, `toolUses`, `serverToolUses`, `stopReason` and `usage`. It has no effort level. Source: T:21664, checked 2026-12-02.
- `Welcome` `props.model`: "The model of the session, or of the agent whose transcript is on screen, with its effort where the logo names one." All props are read-only. "Raised on the terminal surface only". Source: T:15259-15290, checked 2026-12-02.
- `Welcome` remark: "On the main screen, a header whose first row scrolled out of view takes no answer, a first one included, until that row is back in view." Run s1 shows that the hook still runs. Source: T:15272-15274, checked 2026-12-02.
- `command.run`: "Fires when a slash command is about to run (`/name args` typed, or a plugin's `$.command.run`)". `args`: "Everything after the name, as typed". Source: T:6185-6197, T:2390, checked 2026-12-02.
- `$.command.run`: "queued and run once the session is idle". Source: T:4263-4264, checked 2026-12-02.
- The tier note: "A `$` call runs through every hook but the calling one". Source: T:20258, checked 2026-12-02.
- `$.config.set`: "Through the other plugins' hooks, this plugin's own skipped". Source: T:4319, checked 2026-12-02.
- Each classic event has `effort.level`: "Present for hooks that fire within a tool-use context (PreToolUse, PostToolUse, Stop, SubagentStop, etc.) on a model that supports the effort parameter; absent for session-lifecycle hooks". Source: T:1235-1241, checked 2026-12-02.
- `classic.ConfigChange` has `source` and `file_path`. `classic.PostModelSwitch` has `from_model`, `to_model`, `requested_model` and `source`. Neither has an effort level of its own. Source: T:2542-2546, T:12141-12160, checked 2026-12-02.
- `$.settings.read`: "Raised by a plugin's call, and by the engine for its own merge once the loaded plugins or the settings have changed". Source: T:5041-5058, checked 2026-12-02.
- `StatusLine` `props.text`: "The command's output; null with no command". Source: T:15385-15386, checked 2026-12-02.

The Claude Code docs:

- The order of the sources of the effort level: the environment variable `CLAUDE_CODE_EFFORT_LEVEL`; a pick in the session; `--effort`; the settings; the default of the model. Source: https://code.claude.com/docs/en/model-config.md#adjust-effort-level, checked 2026-12-02.
- "Unless you set it through the `CLAUDE_CODE_EFFORT_LEVEL` environment variable, Claude Code applies `max` to the current session only". Source: https://code.claude.com/docs/en/model-config.md#adjust-effort-level, checked 2026-12-02.
- "A level in the session header, for example \"with low effort\", comes from your effort setting, even if Claude is still working at the old level". Source: https://code.claude.com/docs/en/model-config.md#check-the-effort-level-you-set, checked 2026-12-02.
- "In a terminal session, once `/effort` confirms the new level, the next message you send runs at that level." A message in the queue: "Claude gets it when its current tool calls finish, or when the turn ends at the latest, and works at the new level from then on." "Before v2.1.242, Claude Code could queue `/effort` itself until the turn finished". Source: https://code.claude.com/docs/en/model-config.md#when-a-new-effort-level-starts, checked 2026-12-02.
- The statusline JSON: `effort.level` is the "Reasoning effort level set for the session (...), not one that a skill, a subagent, or `ultrathink` set." "A level you change shows here even before it starts". Source: https://code.claude.com/docs/en/statusline.md#available-data, checked 2026-12-02.
- The `effort` field of a settings hook: "A level you changed can show here before it starts". Source: https://code.claude.com/docs/en/hooks.md#common-input-fields, checked 2026-12-02.
- `ConfigChange` does not run for "Rules and settings you save with ... `/model`, in the session you saved them from. If another open session loads the same file, the hooks run there". Source: https://code.claude.com/docs/en/hooks.md#configchange, checked 2026-12-02.
- "In an `http.fetch` hook, a `next.origin` of `{ plugin: 'engine', tier: 'core' }` marks one of Claude Code's own requests, such as a model request". "Where the built-in guard is loaded, your hook doesn't get these events unless your mod counts as your organization's." "`e.init.body` holds the uncompressed body". Source: https://code.claude.com/docs/en/plugins/mods/reference.md#fields-on-claude-codes-own-httpfetch-requests, checked 2026-12-02.
- The guard loads when "The machine has managed settings or a `managed-mcp.json` file" or "The session runs on `/login` credentials for a Team or Enterprise plan". Source: https://code.claude.com/docs/en/plugins/mods/admin.md#know-what-happens-by-default, checked 2026-12-02.
- Where the guard loads, a hook of a user's mod on `classic.<Event>` or `settings.read` "never runs". The list has no `ui.render`, `command.run`, `turn.step` or `session.append` with the door `command`. Source: https://code.claude.com/docs/en/plugins/mods/admin.md#know-which-hooks-of-a-users-mod-dont-run, checked 2026-12-02.

The probe runs, P = /Users/peterkloss/Dev/ACMElabs/brain-statusline-scratch/session-5/res-effort:

- Method: Claude Code 2.1.334 in a pseudo-terminal of 160 by 34 (`Bun.spawn` with `terminal`, `@xterm/headless`, a copy of the harness of RES-302). Each session had a throwaway `HOME` and `CLAUDE_CONFIG_DIR`, a dummy `ANTHROPIC_API_KEY`, `ANTHROPIC_BASE_URL` set to the stand-in, `CLAUDE_CODE_DISABLE_NONESSENTIAL_TRAFFIC=1`, the model Haiku 5.5, and the settings `"statusLine": { "type": "command", "command": "cat" }`. The command of each run is `bun act.ts <run> full|classic <variant> haiku`. Each run has one timeline of the harness steps, the events of both probes and the requests. Source: P/harness/act.ts, P/harness/stub.ts, P/market/re/hooks/mod.tsx, P/market/rs/hooks/mod.tsx, checked 2026-12-02.
- Run i2 (`full idle`), reads: the 12 reads of point 1. Source: P/out/i2-timeline.txt (`action.result` of `deep-reads`), P/log/events-i2-1796247603727.json, checked 2026-12-02.
- Run i2, typed `/effort high` after one turn: `command.run` start at 6732 ms with `args: "high"`, `origin: { kind: "composer" }`; `Welcome` "Haiku 5.5 with high effort" at 6740 ms; engine `settings.read` with the saved `high` at 6758 ms; hook end at 6763 ms with `{ ref: 1 }`; `session.append` "Set effort level to high (saved as your default for new sessions)" at 6770 ms; statusline JSON `high` at 7064 ms. Source: P/out/i2-timeline.txt, checked 2026-12-02.
- Run i2, the probe's `$.command.run` of `/effort low`: call at 10724 ms; star probe `command.run` with `origin: { kind: "plugin", name: "re" }` at 10738 ms; no call of the probe's own hook; `Welcome` "with low effort" at 10746 ms; result `{}` at 10766 ms. Source: P/out/i2-timeline.txt, P/out/i2-debug.log:1324, checked 2026-12-02.
- Run i2, typed `/effort max`: hook end at 14345 ms; `Welcome` "with max effort" at 14350 ms; answer "Set effort level to max (this session only)"; the settings file kept `low`; the next request carried `max`. Source: P/out/i2-timeline.txt, checked 2026-12-02.
- Run i1, the slider: `command.run` start with `args: ""` when the slider opened; `session.state` `waiting`, `dialog open`; `Welcome` "with xhigh effort" 4 ms after Enter; hook end 14 ms after that draw, with `{ ref: 1 }`. Source: P/out/i1-timeline.txt, checked 2026-12-02.
- Runs i1, i2 and c1, an outside write with the pick `max`: `classic.ConfigChange` `{ source: "user_settings", file_path }` 1.0 s after the write; `$.settings.read` gave `medium`; the `Welcome` text and the next request stayed at `max`. Source: P/out/i1-timeline.txt, P/out/c1-timeline.txt, checked 2026-12-02.
- Run c1 (`classic idle`): the same steps as i2 in the classic renderer, with the same order of events. Source: P/out/c1-timeline.txt, checked 2026-12-02.
- Run s1 (`classic scroll`): after 9 turns the screen showed no row of the header (`baseY: 38`). A typed `/effort high` ran the `Welcome` hook 8 ms after the command started, and the probe's `/effort low` ran it 22 ms after the call. The header rows above the screen kept the old text "Haiku 5.5". Source: P/out/s1-timeline.txt, P/out/s1-02-160x34-filled.txt, P/out/s1-dump-end.txt, checked 2026-12-02.
- Run o1 (`full outside`): start with the saved `low`, `Welcome` "Haiku 5.5 with low effort"; outside write to `high` at 5912 ms; `classic.ConfigChange` at 6927 ms; `$.settings.read` gave `high`; the request after it carried `low`. Source: P/out/o1-timeline.txt, checked 2026-12-02.
- Run m1 (`full model`): the three model facts of point 4. `$.config.set` of `model` raised `classic.PreModelSwitch` and `classic.PostModelSwitch` (`source: "command"`), and the probe's own `config.set` hook did not hear it. The `/model` picker with Right and Enter gave `Welcome` "Haiku 5.5 with xhigh effort" 6 ms after Enter, `config.set` `{ key: "model", value: "haiku", previous: "haiku" }`, and `command.run` `{ command: "model", args: "" }`. Source: P/out/m1-timeline.txt, checked 2026-12-02.
- Runs t1 and t2 (`full turn`): a typed `/effort high` 3.0 s into a turn of two requests ran at once. Request 2 of that turn: `turn.step` `{ index: 1, effort: "high" }`, request body `output_config: { effort: "medium" }` at the stand-in and in the `http.fetch` hook. The first request of the next turn carried `high`. Source: P/out/t1-timeline.txt, P/out/t2-timeline.txt, checked 2026-12-02.
- Runs t1 and t2, the probe's `$.command.run` of `/effort xhigh` 2.5 s into a turn: both requests of the turn carried `high`; `turn.complete` at 34724 ms; `Welcome` "with xhigh effort" at 34753 ms; the call resolved at 34776 ms, 9.7 s after it started. Source: P/out/t1-timeline.txt, checked 2026-12-02.
- Run q1 (`full queue`): after the typed `/effort high` and the queued message "keep going", request 2 of the turn carried `high`. Source: P/out/q1-timeline.txt, checked 2026-12-02.
- Run x1 (`full extra`): `/effort auto` gave `Welcome` "Haiku 5.5", the answer "Effort level set to auto", `modelSettings` `{ "claude-haiku-5-5": {} }`, and a next request with `medium`. A prompt with `ultrathink` gave `turn.step` and a request body with `xhigh`; the `Welcome` hook made no new call; the statusline JSON stayed at `medium`. Source: P/out/x1-timeline.txt, checked 2026-12-02.
- Run k1 (`full cap`): the answer was "Effort 'high' exceeds the cap for claude-haiku-5-5 set by your settings or organization; set to 'medium' instead (this session only)". The probe's `/effort xhigh` gave the same kind of answer and no new `Welcome` call. Source: P/out/k1-timeline.txt, checked 2026-12-02.
- Run e1 (`full env`): at the start the `Welcome` text was "Haiku 5.5" and the statusline JSON said `low`. Each request carried `low`. `$.env.get("CLAUDE_CODE_EFFORT_LEVEL")` gave `low`. Source: P/out/e1-timeline.txt, P/log/events-e1-*.json, checked 2026-12-02.
- Run f1 (`full flag`) and run r1 (`full reload`): as in points 2 and 4. In r1 the option write `$.config.set({ key: "re.probeOption", value: "b" })` reloaded the probe 34 ms after the call. Source: P/out/f1-timeline.txt, P/out/r1-timeline.txt, checked 2026-12-02.
- The compare of `turn.step` with the request body: 56 requests, 51 with index 0 and no difference, 5 with a higher index and 2 differences (t1 request 042, t2 request 050). Source: P/out/*-timeline.txt, checked 2026-12-02.
- The guard was not loaded: "cc-plugin-sec-default@builtin not seated: no managed settings and not a Team or Enterprise organization (none)". Source: P/out/i2-debug.log:70, checked 2026-12-02.

Side effects of the runs:

- No run changed a file of Peter. `~/.claude/settings.json` has the change time 11:52:22 and `~/.claude/statusline.ts` 2026-12-01 13:41:53; the first run started at 13:37. Each settings write went to a throwaway `cfg-<run>/settings.json`. No window opened. Source: `stat` of the two files, checked 2026-12-02.
- Each session read the names of the skills in `/Users/peterkloss/.claude/skills` as project skills, because the project folder of the runs is inside Peter's home. The harness of RES-302 has the same effect. The names went into the request bodies, which only the stand-in on 127.0.0.1 got. Source: P/out/i2-debug.log:20, checked 2026-12-02.
- The stand-in got 68 requests: 56 in the 14 runs, and 12 in three runs with a wrong label, whose output is removed. No request went to Anthropic: `ANTHROPIC_BASE_URL` was the stand-in and nonessential traffic was off. Source: P/log/stub-log.txt, checked 2026-12-02.

## Options

Today the chain is: the last `turn.step`; before the first one, the `Welcome` text, then the saved setting, then `medium`. The table gives each way to change it. The four case columns are those of point 4.

| Option | `max` | Each model | Model change | Other session | Cost in the mod | Reference test of R15.11 |
|---|---|---|---|---|---|---|
| 0. Keep the chain | Late: at the next turn | Late | Late | Yes | None | No change |
| A. The newer of the `Welcome` text and `turn.step` wins | Yes, at once | Yes, at once | Yes, at once | Yes | A few lines in `draw.ts` and `effort.ts`, and tests. No new hook, no new call. | No change |
| B. A `command.run` hook for `effort` | Only a typed `max` | No | No | Yes | One new hook and a state value | No change |
| C. An `http.fetch` hook reads the request body | Yes, at the next request | Yes, at the next request | Yes, at the next request | Yes | One new hook that parses about 71,000 characters at each request, and gets each conversation in full | No change |
| D. A `statusLine` command that prints its JSON | Yes, 0.3 s later | Yes | Yes | Yes | A new command, and a change of R1.2, DEC-123 and DEC-128 | No change of the calls; the stand-in needs the JSON |

- **Option A.** A `Welcome` draw with a new text removes the effort level of the older `turn.step`. A later `turn.step` wins again. A `Welcome` text that names no effort level goes on to the next source, as today. The mod's 1-second timer draws the new effort level; a repaint at the change makes it immediate.
- **Option A and R15.11:** the stand-in of the reference test changes no session, so no new `Welcome` draw comes after the effort call. The model pill of the states `main` 21 to 39 stays at `medium`, and the dialog of state 32 still opens with `max`. The recorded calls do not change.
- **Option A, what stays open:** after a turn with `ultrathink`, the model pill shows the effort level of that turn until the next turn or the next change. In the turn in which the effort level changed, the model pill shows the new effort level while a tool request still carries the old one. With the environment variable, the model pill shows `medium` before the first turn; one more source, `$.env.get("CLAUDE_CODE_EFFORT_LEVEL")`, closes that.
- **Option A and the Model dialog:** the dialog keeps the effort level that it asked for, from the time that its call resolves (task 51). The call resolved 17 to 23 ms after the `Welcome` draw in the runs. Under a cap the kept value is the asked effort level, and no `Welcome` draw comes (k1). So the build must make the dialog open with the effort level of the model pill in a real session. The replay of state 32 has no `Welcome` draw and still needs the kept value.
- **Option B** gives what was asked for, which is what Peter does not want. It misses the mod's own call, the slider, the `/model` picker and a model change. It is wrong under a cap and under the environment variable.
- **Option C** is the only source of what a request carried. It gives nothing before the next request, so it needs option A beside it. It does not run where the guard loads.
- **Option D** is correct in each case that the runs tested, also with the environment variable. It is against the decision that the mod draws only with no `statusLine` command.

**Recommendation: option A.** With no `statusLine` command, the `Welcome` draw is the only event that comes at each kind of change and carries the effort level that Claude Code set. It covered each of the four cases in the runs, in both renderers. The mod has the hook already, the reference test does not change, and no new call shows in `claude plugin validate`. The model pill then never shows what the mod only asked for: in a running turn it keeps the old effort level until Claude Code runs the command. Peter decides.

## Follow-ups
- For Peter, with option A: should the mod also read `CLAUDE_CODE_EFFORT_LEVEL` before the first turn?
- For Peter, with option A: after a turn with `ultrathink`, should the model pill go back to the effort level of the session at the end of the turn?
- Task 51, question 1: with option A the model pill follows Claude Code, so the model pill does not need the effort level that the Model dialog keeps. Which value does the dialog open with while its call waits for the end of a turn: the asked effort level, or the one that the session still holds?
- A check on Peter's login, with his approval: does the built-in guard load? It stops the hooks on `classic.*`, which the git watch of the statusline uses (`classic.SessionStart`, `classic.FileChanged`).

## Next action
None.
