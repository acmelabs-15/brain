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

Two additions of the same day check the claims of two texts from a web search, about the mods "Effortless" and "Effort Cycle" and about a watch of files and `/login`. They are the part "The claims of two texts about other mods", before "Options", with 9 more dry sessions, the type file of Claude Code 2.1.335, and the public source of the two mods. They add option E. The recommendation does not change.

A third addition gives facts on `$.state`, `$.store` and atoms, for Peter's third text. It is the part "State values, atoms and the store", after "Options", with 5 more dry sessions. It has no recommendation.

A fourth addition gives facts on native events, for the direction that Peter decided: native events for each thing, and the classic file watch only for git. It is the part "Native events for git and the session", with 11 more dry sessions. It has no recommendation.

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
- The statement in the Effortless source that a change of the effort level rewrites the prompt cache on Fable 5.1 and older Opus models. The Claude Code docs say that Fable 5.1 keeps the cache.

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

The additions, the claims of the two texts (P and T as above; N = P/next/re-copy/.claude-plugin/types/claude-code/index.d.ts, the type file of 2.1.335; S = P/sources):

- The npm package `@anthropic-ai/claude-code` has the tags `latest` 2.1.334, `next` 2.1.335 and `stable` 2.1.331. The screen test of the repo installs the package by its tag (`bun add -g "@anthropic-ai/claude-code@$CLAUDE_VERSION"`). Source: `npm view @anthropic-ai/claude-code dist-tags`, .github/workflows/statusline-screen.yml:60-63, checked 2026-12-02.
- Claude Code 2.1.335 wrote its type file beside a copy of the probe, in a session with a throwaway home and a closed base URL, by the method of `scripts/mod/api-types.ts`. Its first line is "Written by Claude Code 2.1.335". Source: P/harness/types-next.ts, N:1, checked 2026-12-02.
- The props of the `StatusLine` site in 2.1.335 are `text`, `isManaged`, `isWorking`, `maxRows` and `columns`, as in 2.1.334. The compare of the two type files has 60 new lines and 7 removed lines, and none names the effort level or the `StatusLine` site. Source: N:15423, T:15383, checked 2026-12-02.
- Both type files have no event `model.request`, no `$.ui.redraw` and no `$.session` call for the effort level. `redraw` is a method of the handle of a test. `invalidate` is at T:3120. `lastRequest` of an agent is at T:314. Source: T:24826, T:3120, T:314, N, checked 2026-12-02.
- Issue 105919 is "[FEATURE] Mods: render sites for statusLine and subagentStatusLine rows", open, of 2026-10-29, with the labels `enhancement` and `stale`. It asks for "A `ui.render` site for the status line row, with the full `statusLine` input as props". It says that Claude Code 2.1.312 had no such site. Source: https://github.com/anthropics/claude-code/issues/105919, checked 2026-12-02.
- Issue 101797 is "[FEATURE] Mods API: expose the session's current effort level", open, of 2026-10-13. It says: "A mod cannot read the session's current effort level", and names the same four sources as this record's point 1. Source: https://github.com/anthropics/claude-code/issues/101797, checked 2026-12-02.
- Run n1 (2.1.335, `full idle`): the same order of events as run i2. The `StatusLine` hook got the five props. The engine `settings.read` after the typed `/effort high` had `e` with the one key `layers`, at 6789 ms, 39 ms after the command started and 26 ms after the `Welcome` draw. No engine `settings.read` came between the typed `/effort max` and the outside write. Source: P/out/n1-timeline.txt, checked 2026-12-02.
- Runs n2 (2.1.335) and n3 (2.1.334), `full site` with no `statusLine` command: `text` was `null` in each call of the `StatusLine` hook. For the typed `/effort high` of n3: hook call with `isWorking: true` at 9730 ms, command start at 9737 ms, `Welcome` draw at 9745 ms, hook call with `isWorking: false` at 9786 ms. Source: P/out/n2-timeline.txt, P/out/n3-timeline.txt, checked 2026-12-02.
- Run n4 (2.1.334, `full site` with the command `cat`): a third hook call 0.3 s after each change had the new `effort.level` in `text`: `high`, `max` and `low`. Source: P/out/n4-timeline.txt, checked 2026-12-02.
- Run w1 (`full rewrite`): the probe's `turn.step` hook sent `next({ ...e, effort: "high" })` for each main-loop request. The request bodies carried `high`, in a turn of two requests too, and `max` after the rewrite `max`. `e.effort`, the `Welcome` text, the statusline JSON and `classic.Stop` gave `medium`, and `low` after a typed `/effort low`. `/effort status` answered "Current effort level: low". Source: P/out/w1-timeline.txt, checked 2026-12-02.
- Run w2 (`full rewritecap`, `maxEffortLevel: "medium"`): with the rewrites `high` and `max`, each request body carried `medium`. Source: P/out/w2-timeline.txt, checked 2026-12-02.
- Effort Cycle, version 0.2.3, commit 6787d3eca0d9c5f3425d2a145cac9097e725091b: the `turn.step` hook keeps `base` and sends the `override`. Source: https://github.com/Anerco/claude-code-effort-cycle, S/effort-cycle/hooks/register.tsx:196-210, checked 2026-12-02.
- Effort Cycle: the `command.run` hook for `effort` runs `next(e)`, sets `override` to `null` and takes `e.args.trim()` as the new `base` when it is a level. Source: S/effort-cycle/hooks/register.tsx:222-228, checked 2026-12-02.
- Effort Cycle: before the first request, `engineLevel` reads `CLAUDE_CODE_EFFORT_LEVEL` and then each settings source. Its docs say: "Claude Code tells a plugin a model's level only on a request". Source: S/effort-cycle/hooks/register.tsx:669-700, S/effort-cycle/docs/how-it-works.md:116, checked 2026-12-02.
- Effortless, version 1.72.0, commit e5c590dfd9402244ea66a8bf795d1cb86d1df7b9: the `turn.step` hook compares `e.effort` with the module variable `engineEffort`, and a difference counts as a pick of the person. Source: https://github.com/HeyCubit/effortless, S/effortless/hooks/register.tsx:4196-4229, checked 2026-12-02.
- Effortless: the rewrite is `send({ ...e, effort: p.effort })`. The line before it sends the request unchanged on Haiku and where `cacheSafe` is false. `cacheSafe` is `/(opus|sonnet)-5-5/`. Source: S/effortless/hooks/register.tsx:4253, S/effortless/hooks/register.tsx:4268, S/effortless/hooks/register.tsx:23-25, checked 2026-12-02.
- Effortless: "A subagent whose definition sets its own effort cannot be told apart from one that inherits it". Source: S/effortless/hooks/register.tsx:4258-4259, checked 2026-12-02.
- Neither source has a hook on the `StatusLine` site, the `Welcome` site or `settings.read`. Both draw at the `SessionMode` site. Source: S/effort-cycle/hooks/register.tsx:236, S/effortless/hooks/register.tsx:4284, checked 2026-12-02.
- Neither mod is installed on this Mac: the plugin cache has no folder for them, and the two catalog files do not name them. Source: /Users/peterkloss/.claude/plugins/cache, /Users/peterkloss/.claude/plugins/plugin-catalog-cache.json, checked 2026-12-02.
- `PromptCacheChange` names `effort_changed` as a cause of a cache miss. The `Spinner` site reads "elapsed time, tokens, effort" that no prop carries. Source: T:12746, T:15153, checked 2026-12-02.
- npm has no package `@anthropic-ai/claude-code-mod`: `npm view` gave "404 Not Found". Both type files have no `ModContext`. They declare the modules `claude-code`, `claude-code/shader` and `claude-code/testing`, and the types `Register`, `On` and `EngineInterface`. Both mods import from `claude-code`. Source: `npm view @anthropic-ai/claude-code-mod`, T:14140, T:9803, T:6828, S/effort-cycle/hooks/register.tsx:1-2, S/effortless/hooks/register.tsx:1-2, checked 2026-12-02.
- The docs on credentials: "On macOS, credentials are stored in the encrypted macOS Keychain", with `~/.claude/.credentials.json` as the fallback when the Keychain rejects the write, and as the place on Linux. With `CLAUDE_CONFIG_DIR`, "Claude Code keeps the `.credentials.json` file under that directory". Source: https://code.claude.com/docs/en/authentication.md, checked 2026-12-02.
- The docs on `FileChanged`: "In addition to the common input fields, FileChanged hooks receive `file_path` and `event`". The common field `effort` is "Present for `PreToolUse`, `PostToolUse`, `Stop`, `SubagentStop`, and other events with a tool-use context". Source: https://code.claude.com/docs/en/hooks.md#filechanged-input, https://code.claude.com/docs/en/hooks.md#common-input-fields, checked 2026-12-02.
- Run v1 (`full watch`): the probe's `classic.SessionStart` hook returned `watchPaths` with the user settings file of the run and the made-up file `home/.claude/.credentials.json` of the throwaway home. Seven `classic.FileChanged` events came: five for the settings file and two for the made-up file, one of them 3.3 s into a turn. Each had the key `effort` with no value. Source: P/out/v1-timeline.txt, P/market/re/hooks/mod.tsx, checked 2026-12-02.
- Run v1, the times: typed `/effort high` at 6735 ms, `Welcome` draw at 6744 ms, engine `settings.read` at 6762 ms, `classic.FileChanged` at 7399 ms. Typed `/effort max` at 10830 ms, `Welcome` draw at 10842 ms, and no classic event before the next step at 14321 ms. Source: P/out/v1-timeline.txt, checked 2026-12-02.
- Run v1, the model change: `$.config.set` of `model` at 17822 ms, `classic.PreModelSwitch` at 17831 ms, `classic.PostModelSwitch` at 17836 ms, `Welcome` "Sonnet 5.5 with low effort" at 17845 ms, `classic.FileChanged` at 18522 ms. The two model events had `from_model`, `to_model`, `requested_model`, `source` and no effort level. Source: P/out/v1-timeline.txt, checked 2026-12-02.
- Run v1, the outside writes: a write of the saved effort level at 24824 ms gave `classic.FileChanged` at 25431 ms and `classic.ConfigChange` at 25834 ms. A write of `"model": "haiku"` at 42736 ms gave the same two events; `$.session.model()` stayed `claude-sonnet-5-5`, no `Welcome` draw came, and the next request named Sonnet with `low`. Source: P/out/v1-timeline.txt, checked 2026-12-02.
- Run v1: `classic.Stop` and `classic.PostToolUse` had `effort: { level }` in each of four events. `classic.SessionStart`, `classic.UserPromptSubmit`, `classic.ConfigChange` and the two model events had the key with no value. Source: P/out/v1-timeline.txt, checked 2026-12-02.
- Run l1 (`full login`): the typed `/login` showed "Select login method" with the choices "Claude account with subscription", "Anthropic Console account" and "3rd-party platform". Esc gave "Login interrupted". The `command.run` hook heard `{ command: "login", args: "" }` at 6754 ms and its `next(e)` resolved at 9282 ms with `{ ref: 1 }`. Source: P/out/l1-timeline.txt, P/out/l1-02-160x34-login-open.txt, checked 2026-12-02.

- Run v2 (`full watch2`): after the typed `/effort high`, the made-up file changed at 10229 ms and the settings file at 13232 ms; after the typed `/effort max`, at 20342 ms and at 23346 ms. Each of the 5 `classic.FileChanged` events and the 2 `classic.ConfigChange` events had `typeof e.effort` `undefined`. `classic.Stop` of the next turn had `{ level: "max" }`. Source: P/out/v2-timeline.txt, checked 2026-12-02.
- The reasons of a session end are `clear`, `resume`, `logout`, `prompt_input_exit` and `other`, and `unload` for a mod. `$.session.identity()`: "Returns how the session is signed in, the signed-in account's id and creation date"; "No request is made". Source: T:7331, T:16942-16950, T:4011-4023, https://code.claude.com/docs/en/hooks.md#sessionend, checked 2026-12-02.
- "If you run `/login` while the variable is set, Claude Code switches the current session to the new login". Source: https://code.claude.com/docs/en/authentication.md#authentication-precedence, checked 2026-12-02.

The part on state values (ST = P/market/st/hooks/mod.tsx, the third probe; R = the repo at `d46b4620`):

- `$.store`: "This plugin's own key-value store, kept between sessions and hot reloads; values are JSON data." "A JSON file of the plugin's own under the user's Claude Code configuration directory, which sessions share." A store over 4 MiB of JSON text is rejected. Source: T:4733-4781, checked 2026-12-02.
- `$.state`: "Named values held by the host for the session, each with a version: plain data that survives a hot reload of the plugin's code." "A `get` made while a `ui.render` hook draws subscribes that instance". "Any plugin reads any value; its owner alone writes it". Source: T:4782-4791, checked 2026-12-02.
- `$.state.set`: "Refused while a `ui.render` hook draws (write from `onPress` or another event) and for another plugin's value". "JSON data, as `$.store.set` takes; never `undefined`". Source: T:4809-4826, checked 2026-12-02.
- `lasts: "transcript"`: "a resume or a fork brings it back, a rewind puts back what stood there, a compaction carries it, `/clear` starts without it". "At most 100,000 characters a value; 256 values and 400,000 characters a plugin." "The model can read the transcript file with its own tools, this value included". Source: T:18715-18738, checked 2026-12-02.
- `Atom`: "Plain frozen data, the plugin's own". "The engine knows nothing of it." `atom` is "Pure: it builds a frozen description and calls nothing". Source: T:1072-1102, T:23630-23638, checked 2026-12-02.
- `read`: "one `$.state.get` per value". `update`: "reads the value, applies `fn` here in the plugin's environment, writes with `ifVersion`, and tries again on a miss". `Derived`: "It holds nothing on the host: the cache is the plugin's own, lost with a reload of its code". Source: T:14113-14127, T:23065-23080, T:5402-5418, checked 2026-12-02.
- `StateFamily` holds "one value of type `T` per `id`". `Shaped`: "a reload whose code names another tag reads the value as absent". `PluginState` is where a plugin declares its values, "inside `declare module \"claude-code\"`". Source: T:18639-18652, T:18326-18339, T:11597-11610, checked 2026-12-02.
- `EngineState` has the keys `mode`, `rules`, `servers`, `plugins` and `focus`. "The engine raises `state.set` once a change has landed". The redraw rate of `$.ui.invalidate` is "ten a second at most, thirty in the terminal for a shown pane, expanded band and prompt hint". Source: T:7113-7180, T:3098-3103, checked 2026-12-02.
- `claude plugin validate` failed the probe while its state values were not in a `PluginState` contract, with one error for each value, and passed with `types/index.d.ts`. It listed "state writes", "state reads" and "state kept: st.kept". Source: P/out/validate-st.txt, P/market/st/types/index.d.ts, checked 2026-12-02.
- Method of runs s1 and s2: the harness `state.ts` with the probe `st`, Claude Code 2.1.334, a throwaway config folder with no `statusLine` command, the stand-in, fullscreen rendering. Run s1 is four sessions on one config folder: A writes, B is a new session in the same project, C has `--continue`, D is in a second project folder. Run s2 is one session with `/clear` and no reload. Source: P/harness/state.ts, ST, checked 2026-12-02.
- Run s1, the write from the `Welcome` hook: at the typed `/effort high` the draw was at 24365 ms; the direct write and the promise were refused; the write after `$.clock.sleep(0)` and the write from `$.clock.after(0, fn)` each landed 10 ms after the draw, at version 2; the `StatusLine` hook read the new value at 24403 ms. At the typed `/effort max`: 6 ms and 7 ms, and the `StatusLine` hook at 27959 ms, 3 ms after the write. At the four starts of a copy of the probe: 28 to 60 ms. Source: P/out/s1-timeline.txt, checked 2026-12-02.
- Run s1, the four kinds of state: after the write of `A1` and one turn, each of the four held `A1`. After the reload: the two state values `A1` at version 1, the store `A1`, the module variable `null`. After `/clear`: both state values at version 0, the store `A1`. Session B: both state values at version 0, the store `A2`. Session C: the engine raised `state.set` for `kept` with `A2`; `plain` at version 0. Session D, in `proj2`: both state values at version 0, the store `A2`. Source: P/out/s1-timeline.txt, checked 2026-12-02.
- Run s2: after `/clear` in the same copy of the probe, the module variable held `K1`, both state values were at version 0, and the store held `K1`. The probe heard `session.end` with `reason: "clear"` and no `session.start` after it. Source: P/out/s2-timeline.txt, checked 2026-12-02.
- Run s1, the store file: `plugins/store/st_re-market-0d0b473ac45d.json` in the config folder, with the content `{ "stored": "A2" }`. Source: P/cfg-s1/plugins/store/st_re-market-0d0b473ac45d.json, checked 2026-12-02.
- Run s1, the 16 logged `StatusLine` draws: one `$.state.get` took 0.132 to 9.805 ms; twenty in a row took 2.235 to 47.481 ms. The probe measured with `performance.now()`. Source: P/out/s1-timeline.txt, checked 2026-12-02.
- Run r1: after the reload at 9054 ms the probe `re` heard `register` and `session.start`, and no `classic.SessionStart`. Source: P/out/r1-timeline.txt, checked 2026-12-02.
- The mod has two `$.state` values: `statuslineSessionDirectoryCut`, with no `lasts`, and `statuslineSessionEnd`, written with `lasts: "transcript"`. It calls no `$.store` and imports no atom. Source: R/mod/statusline/api.ts:294, R/mod/statusline/api.ts:563-574, R/types/index.d.ts, checked 2026-12-02.
- Each other value of the mod is in the module variable `drawState`: the keyboard focus, `turnStep`, `welcomeText`, `icons`, `slow`, `pullRequest` and `account`. The timer is in `starter`. Source: R/mod/statusline/api.ts:161, R/mod/statusline/api.ts:187, R/mod/statusline/draw.ts:116-130, R/mod/statusline/focus.ts:71-104, checked 2026-12-02.
- `watchesGit` is a module variable. Only the `classic.SessionStart` hook sets it to `true`, and `noteStatuslineFileChanged` does nothing while it is `false`. Source: R/mod/statusline/api.ts:650-688, R/mod/register.ts:132-133, checked 2026-12-02.
The part on native events (NV = P/market/nv/hooks/mod.tsx, the fourth probe; TT = /Users/peterkloss/Dev/ACMElabs/brain-statusline-mod/.claude-plugin/types/claude-code-tools/index.d.ts; R4 = the repo at `a7b1b2fd`):

- `tool.call`: "Fires when the engine is about to run a tool. Each `next(e)` runs the hooks beneath, then core (the permission prompt, the tool itself)". Its input is "the tool, the call's id, the tool's arguments beside them (`e.command` for Bash), and `agentId` in a subagent". Its result from core is "`{ ref, result, text }` or, when the tool reported an error, `{ ref, result, text, isError }`, either with `isReadOnly`". Source: T:5654-5678, T:20351-20360, T:20389-20400, checked 2026-12-02.
- A hook "that may match a tool, even one that only passes `next(e)` on, turns off for that tool a web fetch's or web search's move to the background, a served call's live output and Code Mode's wait for a stopped result". Source: T:5740-5744, checked 2026-12-02.
- `session.start`: "Fires once per process for each loaded plugin, before the first prompt, then once per fresh load of one (never `/clear`)". Source: T:6584-6598, checked 2026-12-02.
- `session.load`: "Fires when the conversation is about to be swapped: a resume, a clear, a branch or a rewind". Its input: "`{ id }` resumes, `{ messages: [] }` clears, `{ messages }` branches, and both rewind". Source: T:6651-6666, T:17147-17154, checked 2026-12-02.
- `session.end`: "`clear` is how a hook sees a `/clear`: the conversation ends, the process goes on under a new session id, and no `session.start` fires for it". "A reload or an update of a plugin that stays on raises nothing". Source: T:16916-16925, T:6745-6748, checked 2026-12-02.
- The doors of `session.append` are `prompt`, `command`, `response`, `tool-result`, `tool-message`, `delivery`, `attachment`, `hook-context`, `note`, `compaction`, `notice` and `queue`. Source: T:16348, checked 2026-12-02.
- The `vcs.*` events are `vcs.detect`, `vcs.diff`, `vcs.isolate`, `vcs.list`, `vcs.status` and `vcs.release`, each marked "Experimental: may change". `vcs.detect` is "Asked for a conversation's first request, after a compaction and when the loop's own folder changes. Core answers Git". Source: T:6282-6582, T:6288-6289, checked 2026-12-02.
- The event table of the type file has no event for a change of a file, of the working directory or of the branch. The classic inputs have `FileChanged` and `CwdChanged`. Source: T:5653-6815, T:7333, T:5290, checked 2026-12-02.
- The tools type file has the tools `Agent`, `Bash`, `Edit`, `EnterWorktree`, `ExitWorktree`, `Monitor`, `NotebookEdit`, `Workflow` and `Write`. The name of an MCP tool is `mcp__<server>__<tool>`. Source: TT:6, TT:230, TT:312, TT:336, TT:351, TT:439, TT:452, TT:887, TT:919, T:8736, checked 2026-12-02.
- Method of runs g1 to g5, h1 and w3: the harness `native.ts` with the probe `nv` and the star probe, Claude Code 2.1.334, the throwaway repo `gitproj` of the probe folder as the project, fullscreen rendering, manual mode with the allow rules `Bash(git checkout:*)` and `Bash(git status:*)`. The stand-in `stub2.ts` answers a prompt with `BASHCMD[<command>]` with one Bash call, and a prompt with `SUBAGENT` with one call of the tool `Agent`. Source: P/harness/native.ts, P/harness/stub2.ts, P/harness/make-repo.ts, NV, checked 2026-12-02.
- Run g2 (`tools`), a Bash call of the main conversation: `tool.call` at 27333 ms with `keys: ["command", "description", "tool", "tool_use_id"]`; `next(e)` resolved 49 ms later with `keys: ["ref", "result", "text"]`; the next request at 27404 ms; the git read that the hook did not wait for ended at 27420 ms with `probe-b`. Source: P/out/g2-timeline.txt, checked 2026-12-02.
- Run g2, the sub-agent: `tool.call` for `Agent` at 35163 ms; `turn.start` with `agentId` at 35181 ms; `agent.spawn` at 35183 ms; `tool.call` for `Bash` with the same `agentId` at 35931 ms, with the result `isReadOnly: true` for `git status --short --branch`. Source: P/out/g2-timeline.txt, checked 2026-12-02.
- Run g2, the typed `!git checkout -B probe-bang`: `session.state` `busy` at 37813 ms; three `session.append` rows with `door: "command"` at 37853, 37857 and 37861 ms; `session.state` `idle` at 37874 ms. The star probe heard no `tool.call`, `command.run` or `prompt.submit` in that time. Source: P/out/g2-timeline.txt, checked 2026-12-02.
- Run g2, `/cd`: `command.run` with `command: "cd"` at 42415 ms; `Welcome` draw with the new `cwd` at 42503 ms; `$.session.cwd()` in the hook after `next(e)` gave the old folder; a read at 45910 ms gave the new one. `vcs.detect` came 4 times in the run, and not at `/cd`. Source: P/out/g2-timeline.txt, checked 2026-12-02.
- Run g4 (`await`): with a git read that the hook waited for, the next request went 52 and 56 ms after the end of the Bash call, and the read took 27 and 35 ms. With no read, it went 17 ms after, two times. Source: P/out/g4-timeline.txt, checked 2026-12-02.
- Run g5 (`tools`, with a second hook `on("tool.call", { tool: "Bash" }, ...)`): the hook with the matcher ran for the three Bash calls of the main conversation and for the Bash call of the sub-agent, and not for the call of `Agent` or for the `!` command. Source: P/out/g5-timeline.txt, checked 2026-12-02.
- Run g1: in auto mode Claude Code ignored the allow rule `Bash` ("Ignoring dangerous permission Bash(*) ... (bypasses classifier)"), and the Bash call waited for a permission. The later runs use manual mode and exact rules. Source: P/out/g1-A-debug.log:21, P/out/g1-timeline.txt, checked 2026-12-02.
- The model request of the dry session named 13 tools: `Agent`, `AskUserQuestion`, `Bash`, `Edit`, `ListAgents`, `Read`, `ReportFindings`, `ScheduleWakeup`, `Skill`, `ToolSearch`, `Workflow`, `DeferredToolPlaceholder` and `Write`. Source: P/log/stub-tools.txt, checked 2026-12-02.
- Run h1 (`session`), `/compact`: `command.run` at 28385 ms; `session.compact` `{ trigger: "manual", messages: 2 }` at 28391 ms; it resolved at 29656 ms with the keys `messages`, `tokensBefore`, `tokensAfter` and `usage`. Source: P/out/h1-timeline.txt, checked 2026-12-02.
- Run h1, the reload: the option write at 38548 ms; `register` of the new copy at 38616 ms; `Welcome` draw at 38644 ms; `session.start` at 38649 ms, with the same session id and the kept value at version 1. The old copy logged no event. Source: P/out/h1-timeline.txt, checked 2026-12-02.
- Run h1, `/clear`: `command.run` at 44389 ms; `session.load` `{ messages: [] }` at 44393 ms; `session.end` `{ reason: "clear" }` at 44396 ms; `session.load` resolved at 44409 ms with a new id, and the kept value was at version 0; `command.run` ended at 44419 ms. Source: P/out/h1-timeline.txt, checked 2026-12-02.
- Run h1, `/resume`: `command.run` at 56787 ms; `session.state` `{ status: "waiting", waitingFor: "dialog open" }` at 56796 ms; after Enter, `session.load` `{ id }` at 59792 ms, `session.end` `{ reason: "resume" }` at 59798 ms, `state.set` from the engine at 59808 ms, the result at 59820 ms. Source: P/out/h1-timeline.txt, checked 2026-12-02.
- Run h1, `/branch`: `session.load` with 3 rows and no `id` at 66598 ms; `session.end` `{ reason: "resume" }` at 66637 ms; `state.set` from the engine at 66644 ms; the result with a new id at 66655 ms. Source: P/out/h1-timeline.txt, checked 2026-12-02.
- Run h1, the starts with `--continue` and with `--resume <id>`: `register`, then `state.set` from the engine for the kept value, then `session.start`. The session id was that of the last session, and the id given. Source: P/out/h1-timeline.txt, checked 2026-12-02.
- Run h1, the classic events that the star probe heard: `classic.SessionStart` at each start, at `/compact`, `/clear`, `/resume` and `/branch`; none at the reload. Source: P/out/h1-timeline.txt, checked 2026-12-02.
- Run w3 (`rewind`): `command.run` for `rewind` started and ended in 17 ms when the picker opened. After the pick of the second prompt and "Restore conversation": `session.load` `{ id, messages: 2 }` at 39491 ms, resolved at 39510 ms with the same id. No `session.end` and no `state.set` came; the kept value stayed `W2`. Source: P/out/w3-timeline.txt, P/out/w3-A-04-160x40-rewind-enter-1.txt, checked 2026-12-02.
- Method of run f1: the harness `watch.ts` with the probe `fw`, one session in the throwaway repo, no prompt and no stand-in. The probe's `classic.SessionStart` hook returns `watchPaths` with `.git/HEAD` and sets a flag as a module variable and as a `$.state` value. The harness runs `git checkout -B <name>` in the repo from outside the session. Source: P/harness/watch.ts, P/market/fw/hooks/mod.tsx, checked 2026-12-02.
- Run f1, before the reload: `classic.SessionStart` `{ source: "startup" }` at 9812 ms, with `$.state.set` answering `{ isSet: true, version: 1 }`; an outside checkout at 21664 ms; `classic.FileChanged` `{ event: "change" }` for `HEAD` at 22271 ms, with both flags `true`. Source: P/out/f1-timeline.txt, checked 2026-12-02.
- Run f1, the reload: the option write at 24666 ms; `register` at 24725 ms and `session.start` at 24732 ms in the new copy, with the module flag `false` and the state flag `true` at version 1; no `classic.SessionStart`. Outside checkouts at 30194 and 33219 ms raised `classic.FileChanged` in the new copy at 30799 and 33827 ms. Source: P/out/f1-timeline.txt, checked 2026-12-02.
- Run f2 (`bun watch.ts f2 once`): the probe gave `watchPaths` at the `classic.SessionStart` with `source: "startup"` only. After the reload, outside checkouts at 30197 and 33220 ms raised `classic.FileChanged` at 30801 and 33826 ms, each with `file_path` `<repo>/.git/HEAD` and `event: "change"`. At `/clear`, `session.load` came at 36861 ms and `classic.SessionStart` `{ source: "clear" }` at 36875 ms, with no `watchPaths` in the answer; the state flag was at version 0. An outside checkout at 42360 ms raised `classic.FileChanged` at 42967 ms. Source: P/out/f2-timeline.txt, P/market/fw/hooks/mod.tsx, checked 2026-12-02.
- In runs v1 and v2 the probe `re` named the watch paths, and the star probe `rs`, another plugin, heard each `classic.FileChanged`: 7 events in v1 and 5 in v2. Source: P/out/v1-timeline.txt, P/out/v2-timeline.txt, checked 2026-12-02.
- Run f1, `/clear`: `session.load` at 36885 ms with the state flag at version 0; `classic.SessionStart` `{ source: "clear" }` in the same millisecond, which set the flag again at version 2; an outside checkout at 42355 ms raised `classic.FileChanged` at 43010 ms. Source: P/out/f1-timeline.txt, checked 2026-12-02.
- The docs name two ways to let the classic hooks of a mod run under the guard: "Run the mod as your organization's" and "Remove the guard". Both are changes of the managed settings. Source: https://code.claude.com/docs/en/plugins/mods/admin.md#know-which-hooks-of-a-users-mod-dont-run, checked 2026-12-02.
- The mod hooks `classic.SessionStart` and `classic.FileChanged` for git, and no other classic event. The watch paths are `HEAD` and the marker files of the git folder. The 5-second read is `SLOW_READ_MS = 5000`. Source: R4/mod/register.ts:132-133, R4/mod/statusline/git.ts:136-146, R4/mod/statusline/draw.ts:142, R4/specs/SPEC-010-statusline/spec.md:49, checked 2026-12-02.
Side effects of the runs:

- No run changed a file of Peter. `~/.claude/settings.json` has the change time 11:52:22 and `~/.claude/statusline.ts` 2026-12-01 13:41:53; the first run started at 13:37. Each settings write went to a throwaway `cfg-<run>/settings.json`. No window opened. Source: `stat` of the two files, checked 2026-12-02.
- Each session read the names of the skills in `/Users/peterkloss/.claude/skills` as project skills, because the project folder of the runs is inside Peter's home. The harness of RES-302 has the same effect. The names went into the request bodies, which only the stand-in on 127.0.0.1 got. Source: P/out/i2-debug.log:20, checked 2026-12-02.
- The stand-in got 68 requests: 56 in the 14 runs, and 12 in three runs with a wrong label, whose output is removed. No request went to Anthropic: `ANTHROPIC_BASE_URL` was the stand-in and nonessential traffic was off. Source: P/log/stub-log.txt, checked 2026-12-02.
- The addition made 6 more runs (n1 to n4, w1, w2) with 19 more requests to the stand-in. Claude Code 2.1.335 is only in P/next, from `bun add` in that folder; the package cache of Bun in Peter's home got a copy. `claude --version` of Peter's install still gives 2.1.334, and his two files have the same change times. Source: P/log/stub-log.txt, `stat` of the two files, checked 2026-12-02.
- The addition read public data with Peter's `gh` login: two issues, a repo search and two repo lists. It cloned the two public repos into P/sources and ran no file of them. Source: P/sources/effort-cycle, P/sources/effortless, checked 2026-12-02.
- The second addition made 2 more runs (v1, l1) with 5 more requests to the stand-in. A third run, v2, made 2 more requests. The made-up credentials file is in the throwaway home of the probe folder and holds no credentials. Run l1 opened the login dialog of a session with a throwaway config folder and closed it with Esc; it made no login. Source: P/home/.claude/.credentials.json, P/out/l1-timeline.txt, checked 2026-12-02.
- The third addition made 2 more runs (s1 with four sessions, s2 with one) and 6 more requests to the stand-in, 100 in all. It wrote only in the probe folder. No run used the built mod. Source: P/log/stub-log.txt, P/out/s1-timeline.txt, checked 2026-12-02.
- The fourth addition made 9 more runs (g1 to g5, h1, w3, f1, f2) with 11 sessions and 47 more requests to the stand-in, 147 in all. Runs f1 and f2 also ran `git checkout -B <name>` in the throwaway repo from the harness. The Bash tool of these sessions ran `git checkout -B <name>` and `git status` in the throwaway repo `gitproj` of the probe folder, and no other command. It used no `gh` call. Source: P/log/stub-log.txt, P/gitproj, checked 2026-12-02.

## The claims of two texts about other mods

Peter sent two texts from a web search. The first is about the mods "Effortless" (HeyCubit) and "Effort Cycle" (Anerco). The second is about a watch of the credentials file and about `/login`. This part treats each statement as a claim and marks it **true**, **false** or **not verified**. The evidence is 9 more dry sessions (n1 to n4, w1, w2, v1, v2, l1), the type files of Claude Code 2.1.334 and 2.1.335, the docs, two GitHub issues, and the public source of the two mods. Each source is in the part "Findings".

The newest Claude Code that a scratch folder could get is 2.1.335, the `next` tag of the npm package; `latest` is 2.1.334. Peter's install did not change.

### The first text: the two mods

| Claim | Result | Evidence |
|---|---|---|
| (a) The mod keeps the effort level in its own state and rewrites `effort` at each request | **True.** Both mods do this. It works, with the costs of option E. | The source of both mods; runs w1 and w2 |
| (a) The hook for this is `model.request` | **False.** No such event exists. The event is `turn.step`. | Both type files; both mods hook `turn.step` |
| (b) The `ui.render` hook of `StatusLine` gets `effort.level` in its props in recent builds (issue 105919) | **False.** | The props are `text`, `isManaged`, `isWorking`, `maxRows` and `columns` in 2.1.334 and in 2.1.335, in the type file and in the runs. Issue 105919 is an open request for such props, not a report of them. Issue 101797, also open, asks for a call that gives the effort level of the session. |
| (c) `settings.read` catches a saved `/effort` change | **True for a saved effort level, false for `max`.** It comes after the `Welcome` draw, and it gives the saved effort level, not the one of the session. | After a typed `/effort high` the engine raised it 26 to 39 ms after the command started. After `/effort max` it raised none (i2, n1, v1). |
| (d) `$.ui.redraw` | **False.** No such call. `$.ui.invalidate` exists. | Both type files |
| (d) The package `@anthropic-ai/claude-code-mod` | **False.** npm has no such package (404). A mod imports from `claude-code`, and Claude Code writes that type file beside the mod. | `npm view`; both type files; line 1 and 2 of each mod's source |
| (d) The type `ModContext` | **False.** No such type. The types are `Register`, `On` and `EngineInterface`. | Both type files |
| (e) The source of the two mods | **Found.** Both repos are public. Neither mod is installed on this Mac. | Below |

**Claim (b), the `StatusLine` site.** The site does draw again after a change of the effort level, but for another reason, and with no effort level:

- With no `statusLine` command, the hook ran two times around each change: with `isWorking: true` when the command started, and with `isWorking: false` at most 71 ms after the command or the call. `text` was `null`. This was the same for a typed `/effort high`, a typed `/effort max` and the mod's own `$.command.run`, in 2.1.334 and in 2.1.335 (n2, n3).
- Each time the second call came 14 to 41 ms after the `Welcome` draw. So a mod that keeps the `Welcome` text draws the new effort level in the same 50 ms, with no call to `$.ui.invalidate`.
- With a `statusLine` command the hook ran a third time 0.3 s later, when the command had printed again. Only then did `text` hold the new `effort.level`, `max` too (n4). That is the path of option D.

**Claim (c), the `settings.read` hook.**

- `e` was `{ layers }` with no `source`: one layer `{ source: "user", settings }`, and the `settings` held `modelSettings: { "claude-haiku-5-5": { effortLevel: "high" } }`. `next.origin` was `{ plugin: "engine", tier: "core" }`. `next(e)` resolved to `{ value }`, the merged settings (n1).
- The engine raised it also 1.0 s after an outside write of the file, with the effort level that the session did not take (n1, o1). With the environment variable it gave `high` while the session used `low` (e1).
- The risk: the answer of the hook is what each reader of the merged settings gets. The docs say "a key you leave out is unset". A hook that only looks must return the result of `next(e)` unchanged. A slow hook delays each settings read of Claude Code.
- The hook does not run where the built-in guard loads (docs).
- It tells a mod nothing that `$.settings.read` does not give. Its only gain is the time of the write.

**Claims (a) and (e), what each mod does at its hooks.**

- **Effort Cycle** (0.2.3) keeps two values in `$.state`: `base`, the effort level of the engine, and `override`, the mod's own. Its `turn.step` hook copies `e.effort` into `base` and sends `next({ ...e, effort: chosen.level })` while an `override` is there. Its `command.run` hook for `effort` runs the command, removes the `override`, and takes `e.args` as the new `base`. Before the first request it works the effort level out of `CLAUDE_CODE_EFFORT_LEVEL` and each settings source. It draws at the `SessionMode` site.
- **Effortless** (1.72.0) keeps the engine's effort level in a module variable. It learns of a change by the person only at the next request: "The app has no event for its effort picker: this is the first request after the pick". It sends `{ ...e, effort: p.effort }` at each request. For a pick of the person or of its own, it makes no rewrite on Haiku and on a model outside its `cacheSafe` rule (Opus 5.5 and Sonnet 5.5). It draws at the `SessionMode` site.
- Neither mod hooks the `StatusLine` site, the `Welcome` site or `settings.read`. Between two requests, Effortless has no source of the effort level, and Effort Cycle has only the `args` of a typed `/effort`. So the first text does not describe what these mods do for claims (b) and (c).

**The checks of the team lead in the type file:** each one is confirmed for 2.1.334 and 2.1.335, with one correction.

- Confirmed: `turn.step` takes `next({ ...e, effort })`, and "A rewrite lasts one step".
- **Correction:** line 552 is `AgentRequest.effort`. It is on `lastRequest` of `$.agent.list()`, for a sub-agent. It is not on the result of a step: `TurnStepResult` has no effort level, and `$.agent.list()` gave `[]` for the main conversation (i2). So a mod does not learn from `turn.step` what its rewrite came to.
- Confirmed: the props of `StatusLine`; the events `settings.read`, `command.run` and `config.set`; `BaseHookInput.effort`; `ConfigChange` with its five sources; `PostModelSwitch` with `from_model`, `to_model` and `source`; the mod's `classic.FileChanged` hook.
- The one `redraw` method of the type file is on the handle of a test.

### The second text: a watched file, `settings.read` and `/login`

| Claim | Result | Evidence |
|---|---|---|
| A mod can watch `~/.claude/.credentials.json` to see a new login | **Not verified.** A watch of a file works. But on macOS the docs put the credentials in the Keychain, and that file is only a fallback. With `CLAUDE_CONFIG_DIR` the file is in that folder. | A made-up file in the throwaway home: `classic.FileChanged` came 0.6 s after each write (v1). The docs page on authentication. |
| `FileChanged` gets the standard hook input, "including effort.level" | **False.** The key `effort` is there, and its value is `undefined`. | 12 `classic.FileChanged` events in runs v1 and v2, at idle and in a running turn, for the settings file and for the made-up file: none had an effort level. In run v2 each file changed after `/effort high` and after `/effort max`, and `typeof e.effort` was `undefined` each time. The type file says "absent for session-lifecycle hooks". |
| After `/login`, Claude Code checks the account again and draws the interface again | **Not verified.** It needs a login. | A dry session shows only the dialog (l1). |
| A mod can catch the state after a login with `settings.read` | **Not verified** for a login. And `settings.read` gives the settings, not the effort level of the session (claim c). | i2, n1, o1, e1 |
| ... or on the next `StatusLine` render, as `e.props?.effort?.level` | **False.** The site has no such prop. | Claim (b) |
| A change of the account can set the effort level back to the default of the new model | **Not verified** for a change of the account. For a model change in a session the runs show the rule. | With no pick, the session took the saved effort level of the new model. With a pick, the pick stayed (m1, v1). |

**The classic events, each with the user settings file and the made-up file watched** (run v1; `e.effort` is the value that the hook got):

| Event | Typed `/effort high` | Typed `/effort max` | The mod's own `$.command.run` | Model change (`$.config.set`) | `e.effort` |
|---|---|---|---|---|---|
| `classic.FileChanged`, settings file | Yes, 0.66 s after the command | **No** | Yes, 0.69 s after the call | Yes, 0.70 s after the call | `undefined` |
| `classic.ConfigChange` | No | **No** | No | No | `undefined` |
| `classic.PostModelSwitch` | – | – | – | Yes, 14 ms after the call, 9 ms before the `Welcome` draw | `undefined` |
| `ui.render` of `Welcome`, for the compare | Yes, 9 ms | **Yes, 12 ms** | Yes, 27 ms | Yes, 23 ms | The new effort level, in the text |

- `classic.ConfigChange` came only after a write from outside the session: 1.0 s after the write, and 0.4 s after the `classic.FileChanged` of the same write. It had no effort level.
- **For `max`, none of the three classic events fired.** Claude Code writes no file for `max`. Only the `Welcome` draw came (and the statusline JSON, with a `statusLine` command).
- `classic.SessionStart` and `classic.UserPromptSubmit` had the key `effort` with the value `undefined`.
- **`classic.Stop` and `classic.PostToolUse` have `effort.level`, but only in a turn.** `classic.PostToolUse` came 28 to 30 ms before the `turn.step` of the next request, with the same effort level. `classic.Stop` came at the turn end. So they tell a mod nothing earlier than `turn.step`.
- Their effort level is the one that Claude Code holds at that time, not the one of the request. After a typed `/effort high` in a turn they said `high` while the tool request carried `medium` (t1). With a `turn.step` rewrite to `high` they said `medium` (w1).
- At idle, between two turns, no classic event with an effort level comes.

**`/login` in a dry session** (run l1):

- The typed `/login` opened the dialog "Select login method" with three choices. Esc closed it with the answer "Login interrupted". No login was made.
- The `command.run` hook heard `{ command: "login", args: "" }` when the dialog opened. Its `next(e)` resolved when the dialog closed, 2.5 s later. `session.state` went to `waiting`, `dialog open`.
- No `Welcome` draw, no engine `settings.read` and no classic event came, because nothing changed.
- **What the type file and the docs say of a login:**
  - No event is named for a login. `session.end` and the settings hook `SessionEnd` have the reason `logout`, and no reason for a login.
  - `$.session.identity()` reads how the session is signed in, with the account's id. It makes no request. It is a read, not an event.
  - The docs say that `/login` with `CLAUDE_CODE_OAUTH_TOKEN` set "switches the current session to the new login". So a login can change the account of a session that runs.
  - Nothing in the type file or the docs says that the `Welcome` site draws again after a login. Its props `plan` and `model` are the text that the logo shows.
- **Not verified, because it needs a login:** what a mod hears after a finished login; if the `Welcome` site draws again with a new `plan` or `model` text; if the effort level changes.

**Does the `Welcome` draw of option A also come after a change of the account or of the default model?**

- A model change in the session: **yes**, 12 to 23 ms after the call, with the effort level that the session then holds (m1, v1).
- A change of the saved default model by another writer: the session kept its model and its effort level, and no `Welcome` draw came. That is correct, because the session did not change (v1).
- A change of the account: **not verified.** The `Welcome` site has the props `plan` and `model`, and RES-272 found a new draw at each change of `model` and of `cwd`. If no draw comes after a login, the next `turn.step` still gives the effort level, as today.

## Options

Today the chain is: the last `turn.step`; before the first one, the `Welcome` text, then the saved setting, then `medium`. The table gives each way to change it. The four case columns are those of point 4.

| Option | `max` | Each model | Model change | Other session | Cost in the mod | Reference test of R15.11 |
|---|---|---|---|---|---|---|
| 0. Keep the chain | Late: at the next turn | Late | Late | Yes | None | No change |
| A. The newer of the `Welcome` text and `turn.step` wins | Yes, at once | Yes, at once | Yes, at once | Yes | A few lines in `draw.ts` and `effort.ts`, and tests. No new hook, no new call. | No change |
| B. A `command.run` hook for `effort` | Only a typed `max` | No | No | Yes | One new hook and a state value | No change |
| C. An `http.fetch` hook reads the request body | Yes, at the next request | Yes, at the next request | Yes, at the next request | Yes | One new hook that parses about 71,000 characters at each request, and gets each conversation in full | No change |
| D. A `statusLine` command that prints its JSON | Yes, 0.3 s later | Yes | Yes | Yes | A new command, and a change of R1.2, DEC-123 and DEC-128 | No change of the calls; the stand-in needs the JSON |
| E. The mod owns the effort level: a mod state, and a `turn.step` rewrite at each request | Yes for the mod's own value; Claude Code shows another one | Only with one mod value for each model | The mod's value stays; the saved effort level of the new model has no effect | Yes | A new state, a rewrite in the `turn.step` hook, a rule for `/effort`, and a change of DEC-187 | Changes: the effort call of the states `main` 21 to 39 goes, and the model pill shows `max` there |

- **Option A.** A `Welcome` draw with a new text removes the effort level of the older `turn.step`. A later `turn.step` wins again. A `Welcome` text that names no effort level goes on to the next source, as today. The mod needs no repaint: Claude Code runs the `StatusLine` hook again 14 to 41 ms after the `Welcome` draw (n2, n3).
- **Option A and R15.11:** the stand-in of the reference test changes no session, so no new `Welcome` draw comes after the effort call. The model pill of the states `main` 21 to 39 stays at `medium`, and the dialog of state 32 still opens with `max`. The recorded calls do not change.
- **Option A, what stays open:** after a turn with `ultrathink`, the model pill shows the effort level of that turn until the next turn or the next change. In the turn in which the effort level changed, the model pill shows the new effort level while a tool request still carries the old one. With the environment variable, the model pill shows `medium` before the first turn; one more source, `$.env.get("CLAUDE_CODE_EFFORT_LEVEL")`, closes that.
- **Option A and the Model dialog:** the dialog keeps the effort level that it asked for, from the time that its call resolves (task 51). The call resolved 17 to 23 ms after the `Welcome` draw in the runs. Under a cap the kept value is the asked effort level, and no `Welcome` draw comes (k1). So the build must make the dialog open with the effort level of the model pill in a real session. The replay of state 32 has no `Welcome` draw and still needs the kept value.
- **Option B** gives what was asked for, which is what Peter does not want. It misses the mod's own call, the slider, the `/model` picker and a model change. It is wrong under a cap and under the environment variable.
- **Option C** is the only source of what a request carried. It gives nothing before the next request, so it needs option A beside it. It does not run where the guard loads.
- **Option D** is correct in each case that the runs tested, also with the environment variable. It is against the decision that the mod draws only with no `statusLine` command.
- **Option E** is the pattern of Effortless and Effort Cycle. The Model dialog sets a mod state, the `turn.step` hook sends `next({ ...e, effort })` for each request of the main conversation, and the model pill shows the mod state. It is not built. Its costs, from runs w1 and w2 and the two sources:
  - **Two owners.** With the rewrite `high`, each request carried `high`. The `Welcome` text, the statusline JSON, `classic.Stop` and `/effort status` all said the effort level of Claude Code (`medium`, then `low`). The header of Claude Code then shows an effort level that no request uses. The type file says that the spinner line draws the effort level too; not tested.
  - **A typed `/effort`.** After a typed `/effort low`, Claude Code said "Set effort level to low", and the next requests still carried `high`. So the mod must give way to the command. It then needs the event of option A or B to learn of it. Effort Cycle removes its value in a `command.run` hook; Effortless gives way at the next request.
  - **A limit lowers the rewrite, and the mod does not learn of it.** With `maxEffortLevel: "medium"`, the rewrites `high` and `max` each went out as `medium` (w2). The result of `turn.step` has no effort level. The model pill would show `high`: what the mod asked for.
  - **Sub-agents.** The docs say that a sub-agent with no effort level of its own takes the effort level of the session. That is Claude Code's, not the mod's. A rewrite of its steps cannot tell such a sub-agent from one with its own effort level (Effortless source). Not tested.
  - **The prompt cache.** On other providers and gateways Claude Code asks before a change of the effort level while the cache is warm (docs, RES-302). A rewrite shows nothing and skips that question (RES-302, run r1). Effortless makes no rewrite outside Opus 5.5 and Sonnet 5.5 for this reason. Not tested here.
  - **Nothing is saved.** The mod state is for one session. A new session starts at the effort level of Claude Code.
  - **DEC-187 is reversed.** That decision makes the Model dialog use Claude Code's own calls.
- **No option for `classic.FileChanged`, `classic.ConfigChange`, `classic.PostModelSwitch` or `settings.read`.** No probe showed that one of them carries the effort level of the session:
  - `classic.FileChanged`, `classic.ConfigChange` and `classic.PostModelSwitch` had no effort level (v1). `settings.read` had the saved one, which the session does not use in four cases (point 1).
  - For `max` none of them fired. A watch of the settings file came 0.66 s after a saved change, against 9 ms for the `Welcome` draw.
  - `classic.Stop` and `classic.PostToolUse` have an effort level, but only in a turn, not before `turn.step`, and not the one of the request body.
  - Each of them does not run where the built-in guard loads (docs).
  - **As a trigger they add nothing to option A either.** A trigger is of use only when a read gives the effort level at that time, and no call does (point 1). The `Welcome` draw is the trigger and the value in one event. A watch of the credentials file could tell a mod of a login on Linux; for the effort level it has the same gap.

**Does the recommendation change? No.** The two texts gave three more kinds of source: a prop of the `StatusLine` site, the settings events and the classic events, and the pattern of a mod that owns the effort level. The first does not exist. The second and third carry no effort level of the session, or only a saved one, and they miss `max`. The fourth works, but it gives the model pill a value that Claude Code can lower with no sign to the mod, and it puts a second effort level beside the one that Claude Code shows. The source of both mods confirms the gap that option A closes: neither has an event for a change between two requests.

**Recommendation: option A.** With no `statusLine` command, the `Welcome` draw is the only event that comes at each kind of change and carries the effort level that Claude Code set. It covered each of the four cases in the runs, in both renderers. The mod has the hook already, the reference test does not change, and no new call shows in `claude plugin validate`. The model pill then never shows what the mod only asked for: in a running turn it keeps the old effort level until Claude Code runs the command. Option E does the opposite: under a limit its model pill shows what the mod asked for, and Claude Code shows a second effort level beside it. Peter decides.

## State values, atoms and the store

Peter's third text is about `$.state`, `$.store` and the atoms of `claude-code` (`atom`, `read`, `update`). His idea: a render hook reads atoms; each atom has a named list of the events that update it; the store brings a value back where that makes sense, for example after `/clear` or in a worktree. This part gives facts only. It does not design the mod, and it has no recommendation. The evidence is the type file of Claude Code 2.1.334, the code of the mod at `d46b4620`, and 5 more dry sessions with a third throwaway probe mod, `st` (runs s1 and s2).

### What each one is, by the type file

| Thing | What it is | Scope | Limits |
|---|---|---|---|
| `$.state` | Named values that the host holds, each with a version | The session. A value stays through a reload of the mod. Any plugin reads any value. | Only the owner writes. JSON data, never `undefined`. `plugin` and `key` are literals in the source. |
| `$.state.set` with `lasts: "transcript"` | The same value, kept with the conversation | A resume or a fork brings it back; a rewind puts back what stood there; a compaction carries it; `/clear` starts with no value | At most 100,000 characters a value, and 256 values and 400,000 characters a plugin. The value is in the transcript file, where the model can read it. |
| `$.store` | The plugin's own key-value store | Between sessions and reloads: one JSON file of the plugin in the config folder, "which sessions share" | 4 MiB of JSON text in all. A write holds a lock and can reject. The type file names no subscription for it. |
| `atom(ref, initial)` | A description of one `$.state` value with its initial value | That of its `$.state` value | "The engine knows nothing of it." It holds nothing itself. |
| `read($, source)` | One `$.state.get` for each value; for an atom, the initial value while nothing is written | – | In a draw it subscribes, as `$.state.get` does. |
| `update($, target, fn)` | A read, `fn` in the mod, a write with `ifVersion`, and a new try on each miss | – | It is a `$.state.set`, so the limits of that call hold. |
| `derive(sources, fn)`, `Derived` | A value computed from atoms; it runs `fn` again only when a version moved | The cache is in the mod's code | The cache is lost at a reload. |
| `StateFamily<T>`, `memberOf` | One value for each `id`, such as one for each drawn row | As `$.state` | A reference with no `id` does not compile. |
| `Shaped<T>`, `atom(ref, initial, { shape })` | A value kept with a tag | As `$.state` | Code that names another tag reads the value as absent. |
| `EngineState` | Claude Code's own values, read-only under `plugin: "engine"` | The main conversation | Five keys: `mode`, `rules`, `servers`, `plugins`, `focus`. No effort level and no model. |

The facts that the team lead read are each confirmed:

- A `$.state.get` made while a `ui.render` hook draws subscribes that instance, and a later `set` draws it again, "at the redraw rate". The text of `$.ui.invalidate` gives that rate: ten a second at most.
- A `$.state.set` is refused while a `ui.render` hook draws. Run s1 gives the error text (below).
- Any plugin reads any value, and only its owner writes it. Another plugin changes a value only with a `state.set` hook that rewrites `e.value`.
- `plugin` and `key` must be literals, and `claude plugin validate` lists them as "state writes", "state reads" and "state kept".
- `lasts: "transcript"` keeps a value with the conversation.
- `EngineState` has the five keys, with no effort level and no model. The engine raises `state.set` when one of them changes.

Three more facts:

- A state value must be in the plugin's `PluginState` contract, in `types/index.d.ts`. Without it `claude plugin validate` failed: "st.kept is not declared: the manifest's types contract must name it in interface PluginState".
- **An atom has no list of events.** Nothing in the type file ties an atom to an event. A value changes when the code of a hook or of a timer writes it. A list of "the events that update this atom" would be a rule of the mod's own code.
- **The store is not reactive in the type file.** Only `$.state.get` and `read` are said to subscribe a draw. Not tested: a `$.store.get` in a draw.

### What the probe showed

**(a) A write from the `Welcome` render hook** (run s1; the hook wants to note the text with the effort level):

| Way to write | Result | Time after the draw |
|---|---|---|
| `await $.state.set(...)` in the hook | Refused | – |
| A promise that the hook starts and does not wait for | Refused, with the same error | – |
| The same, after `await $.clock.sleep(0)` | The write landed | 6 to 10 ms; 28 to 60 ms at the start of a session |
| A timer: `$.clock.after(0, fn)` | The write landed | 7 to 10 ms; 28 to 60 ms at the start of a session |

- The error text: "state.set: denied: it was made while ui.render is being dispatched, and drawing is pure (a render hook reads state and returns a tree; write from a handler such as onPress, or from another event) (host check)".
- So the least step is a write that waits for one `$.clock` call. A write from another event, such as `turn.step` or `command.run`, is not refused by this rule.
- The `StatusLine` hook read the value in its draw. It ran again with the new value 3 to 28 ms after the write. The run cannot tell this draw from the one that the `isWorking` prop causes.
- After `/clear` the written value was gone. The probe writes only at a new `Welcome` text, so the value stayed absent until the next change of the effort level.

**(b) What each kind of state holds** (runs s1 and s2; "A1", "A2" and "K1" are the test values):

| Kind | After a reload of the mod | After `/clear` | New session, same project | Continued session (`--continue`) | New session, second project folder |
|---|---|---|---|---|---|
| State value, no `lasts` | Stays, at the same version | **Gone** | Absent | Absent | Absent |
| State value, `lasts: "transcript"` | Stays | **Gone** | Absent | **Back**, at version 1 | Absent |
| Store value | Stays | Stays | Stays | Stays | **The same value** |
| Module variable | **Lost** | Stays | Lost | Lost | Lost |

- The reload was a change of a plugin option. `register` and `session.start` ran again; `classic.SessionStart` did not (run r1).
- At `/clear` the probe heard `session.end` with the reason `clear`. It heard no new `session.start`. The session kept its effort level `max` through `/clear`: the next request carried `max`.
- In the continued session the engine raised `state.set` for the kept value, with `origin: { plugin: "engine", tier: "core" }`, before `session.start`.
- A new session is a new process, so a module variable is always new there.

**(c) The time of `$.state.get` in a `StatusLine` draw** (run s1, 16 logged draws):

- One call: 0.13 to 9.8 ms, with the median at 0.9 ms.
- Twenty calls one after the other: 2.2 to 47 ms, with the median at 5.9 ms, which is 0.3 ms for each call.
- The slow draws were the first draw of each copy of the mod and the draws at the start of a turn: 1.5 to 9.8 ms for one call. The other draws took 0.13 to 0.29 ms for one call.

**(d) Two sessions in two project folders read the same store.** The store of the probe is one file in the config folder: `plugins/store/st_re-market-0d0b473ac45d.json`. The session in the second project folder read the value that the session in the first one wrote. A git worktree is another project folder, so it reads the same store. The file name has the plugin, the marketplace and a code, and no project.

### The state that the mod keeps today

The mod uses two `$.state` values, no `$.store` and no atom. Each other value is a module variable, in `drawState`. "Seen" means: a person can see the effect. The last column is from the code and the probe runs; no run used the built mod.

| Value | Where | A reload | `/clear` | A new session | Seen by a person |
|---|---|---|---|---|---|
| The effort level of the last `turn.step` | Module, `drawState.turnStep` | Lost | Stays | New | **Yes, today:** the model pill keeps this effort level after a change, until the next turn (the subject of this record). After a reload the chain goes on to the `Welcome` text, which the new copy gets again. |
| The `Welcome` text | Module, `drawState.welcomeText` | Lost, and given again 16 ms after `register` (r1) | Stays | New | No |
| The effort level that the Model dialog asked for | Module, `drawState.focus.effortSet` | Lost | Stays | New | Only in the dialog (task 51) |
| The keyboard focus and the open dialog | Module, `drawState.focus` | Lost: the focus ends and a dialog closes | Stays | New | Yes, at a reload. A reload comes from a change of a Brain option. |
| The cut of the directory name for this session (key `t`) | `$.state`, `statuslineSessionDirectoryCut`, no `lasts` | Stays | **Gone** | Absent | **Yes:** after `/clear` the directory name is drawn by the option again, and the choice of the person is lost. The comment in the contract says that the value "ends with the session". |
| The flag of the session-end message | `$.state`, `statuslineSessionEnd`, `lasts: "transcript"` | Stays | Gone | Absent; back in a continued session | No: after `/clear` the context is new, and the message can go again |
| "This copy watches git files" | Module, `watchesGit` | **Lost**, and not set again: `classic.SessionStart` does not run at a reload | Stays | New | **Yes, small:** after a reload a change of the branch shows at the next read of each 5 seconds, not at once |
| The git facts, the model name, the saved settings (read each 5 seconds) | Module, `drawState.slow` | Lost, read again | Stays | New | Not tested: the first draws after a reload |
| The pull request number | Module, `drawState.pullRequest` | Lost, read again (about 1 second) | Stays | New | Not tested |
| The account facts | Module, `drawState.account`, from the shared file | Lost, read again from the file | Stays | New | No |
| The name list and the font record | Module, `drawState.icons` | Lost, read again | Stays | New | No |
| The shared account file, the font record | Files in `CLAUDE_PLUGIN_DATA` | Stay | Stay | Stay, for each session | No |
| The 1-second timer | Module, `starter` | Stops; the new copy starts one in `session.start` | Runs on | New | No |

### Open questions for Peter

1. Which values must stay through `/clear`? Today the cut of the directory name "for this session" ends at `/clear`. Is `/clear` the end of the session for you, or not?
2. Which values must come back in a continued session, and which in each new session? `lasts: "transcript"` gives the first, and only the store gives the second.
3. The store is one file for each plugin, for each project and each worktree. Is one value for all projects what you want, or one value for each project? The second needs a key that the mod makes.
4. A value with `lasts: "transcript"` is in the transcript file, where the model can read it. Which values may be there?
5. Any other plugin can read each state value of the mod. Is that acceptable for each value that you want as an atom?
6. A value that follows an event needs that event. The effort level has the `Welcome` draw and `turn.step`. For which other values of the statusline do you want an event in the place of the 1-second timer, and is a list of events for each atom a rule that you want the code to check?

## Native events for git and the session

Peter decided that the statusline uses native mods events, and that each value gets a named list of the events that update it. One thing stays classic: the file watch for the git changes, with `classic.SessionStart` and `classic.FileChanged`. This part gives the facts for that: what the watch does after a reload, which native events tell a mod of a git change where the classic hooks do not reach it, and which native events tell of a change of the session. It does not design the mod. The evidence is the type file of Claude Code 2.1.334, the code of the mod at `a7b1b2fd`, and 11 more dry sessions with two more throwaway probe mods, `nv` and `fw`, in a throwaway git repo (runs g1 to g5, h1, w3, f1 and f2). The probe `nv` hooks no `classic.*` event. The star probe beside it lists each event name, the classic ones too, for the compare.

### Git: the classic watch, and `tool.call` where it does not reach the mod

Today the `classic.SessionStart` hook gives Claude Code the watch paths (`HEAD` and the marker files of the git folder), and the `classic.FileChanged` hook makes the next draw read git again. The mod also reads git each 5 seconds (R2.1). Peter keeps this watch.

**The watch after a reload of the mod** (run f1; the probe `fw` does what the mod does, with the watch path `.git/HEAD` of the throwaway repo):

| Step | What came |
|---|---|
| The session starts | `classic.SessionStart` with `source: "startup"`; the hook returned `watchPaths` |
| A `git checkout` from outside the session | `classic.FileChanged` for `HEAD`, 0.6 s later |
| A reload (a change of a plugin option) | `register` and `session.start` in the new copy. **No `classic.SessionStart`.** |
| Two more `git checkout` from outside | **`classic.FileChanged` in the new copy each time**, 0.6 s later |
| `/clear` | `session.load`, then `classic.SessionStart` with `source: "clear"` |
| One more `git checkout` from outside | `classic.FileChanged`, 0.65 s later |

- **Claude Code keeps the watch list through a reload.** The events still reach the new copy of the mod, for the paths that the first copy named. Each event had `event: "change"`, and its `file_path` was the full path that the first copy named: `<repo>/.git/HEAD`.
- **It keeps the watch list through `/clear` too** (run f2). In that run the probe gave `watchPaths` only at the start of the process, and none at the `classic.SessionStart` of `/clear`. A `git checkout` from outside after `/clear` still raised `classic.FileChanged`, 0.6 s later. So nothing has to give the watch paths again, after a reload or after `/clear`.
- **The flag of the mod does not stay.** The probe kept the flag two ways. The module variable, as the mod has it in `watchesGit`, was `false` in the new copy. The same flag as a `$.state` value with no `lasts` was still `true`, at the same version.
- So after a reload today, each `classic.FileChanged` reaches the mod, and `noteStatuslineFileChanged` does nothing with it, because `watchesGit` is `false`.
- **A change that the probe showed to work:** the flag as a `$.state` value, which the `classic.SessionStart` hook sets. `$.state.set` worked inside that hook. `/clear` removes the state value, and `classic.SessionStart` runs again at `/clear` and sets it again.
- **Two ways to keep the watch in use after a reload, with what the probes say:**
  - **(a) The hook acts with no flag, while the statusline is on.** The events come after a reload, so such a hook acts on each one. A mod also hears each `classic.FileChanged` for a path that another plugin named: the star probe heard each of the 12 events for the paths of the other probe (runs v1 and v2). So this way costs one git read at each change of a file that any plugin watches.
  - **(b) The flag as a `$.state` value.** It stayed `true` through the reload (runs f1 and f2). `/clear` removes it: it was at version 0 after `/clear` in run f2, where the probe did not set it again. `classic.SessionStart` runs again at `/clear`, so a hook that sets the flag there has it again (run f1).
- Not tested: either way in the built mod.

**What a `tool.call` hook for the tool `Bash` gives** (runs g2, g4 and g5). It is the candidate for a session where the classic hooks do not reach the mod:

- It fired for a Bash call of the main conversation and of a sub-agent (`e.agentId`), with the matcher `{ tool: "Bash" }` and with no matcher.
- `e` holds `tool`, `tool_use_id`, `command` and `description`. `await next(e)` gives `{ ref, result, text }`, with `stdout` and `stderr` in `result`.
- The code after `next(e)` runs at once when the tool has its result. With no read, the next model request went 16 to 25 ms later.
- A git read with `$.process.run` took 14 to 36 ms and gave the new branch. When the hook waited for it, the next request went about 30 ms later. When the hook did not wait for it, the request was not later, and the read ended 21 to 38 ms after the Bash call.
- The type file says that a hook that may match a tool "turns off for that tool ... a served call's live output". Not tested: what that means for a Bash call.

**What it misses:**

- A command that the person types with `!`: no `tool.call` came. The native event is a `session.append` row with the door `command` and the text `<bash-input>...</bash-input>`, 42 to 44 ms after the command starts.
- The other tools that can change files: `Edit`, `Write`, `NotebookEdit`, `EnterWorktree`, `ExitWorktree`, `Agent`, `Workflow`, `Monitor`, and each `mcp__<server>__<tool>`. A hook with no matcher hears each by its name; only `Agent` was in a run.
- A change from outside the conversation: another terminal, an editor, another session. No native event covers it.
- Not tested: a Bash call in the background, which can go on after its call ended.

**No native event tells of a change of a file or of the branch.** This is confirmed in the type file and in the runs:

- The event table has no event for a file change. A watch exists only as `watchPaths` of the classic hooks.
- A `git checkout` raised no event of its own.
- `/cd` raised `command.run` with `command: "cd"`, and a new `Welcome` draw with the new `props.cwd` 49 to 88 ms later. A `$.session.cwd()` in that same hook call still gave the old folder. Not tested: a `cd` of a tool call, for which the classic event `CwdChanged` exists.
- The six `vcs.*` events are marked "Experimental: may change". They are for a mod that gives Claude Code another version control system. A reader can hook `vcs.detect`, but the engine asks it only "for a conversation's first request, after a compaction and when the loop's own folder changes". In run g2 it came at the start, at the first request and at the start of a sub-agent, and not at a `git checkout` or at `/cd`.

### The session events

Each row is from run h1 or w3. "Kept value" is a state value of the probe with `lasts: "transcript"`. The classic events that the star probe heard are in the last column, for the compare only.

| Case | Native events, in their order | What `e` holds | Kept value | Session id | Classic events heard |
|---|---|---|---|---|---|
| A new session | `register`; `Welcome` draw; `session.start` | `{ cwd, surface: "terminal", isInteractive: true }` | Absent | New | `SessionStart` |
| A start with `--continue` | `register`; `state.set` from the engine for the kept value; `Welcome` draw; `session.start` | `state.set`: `{ key, value, lasts: "transcript" }`, origin engine. `session.start`: as above. | Back, at version 1 | That of the last session | `SessionStart` |
| A start with `--resume <id>` | The same as `--continue` | The same | Back, at version 1 | The id given | `SessionStart` |
| `/clear` | `command.run` (`clear`); `session.load`; `session.end`; the `next(e)` of `session.load` resolves; `command.run` ends | `session.load`: `{ messages: [] }`, origin engine; it resolves to `{ id: <new> }`. `session.end`: `{ reason: "clear", sessionId: <old>, resume: { id: <old> } }`. | **Gone** | **New** | `SessionEnd`, `SessionStart` |
| `/resume` and a pick | `command.run` (`resume`) when the picker opens; `session.state` `waiting`; at the pick: `session.load`; `session.end`; `state.set` from the engine; `session.load` resolves; `command.run` ends | `session.load`: `{ id: <picked> }`. `session.end`: `{ reason: "resume", sessionId: <left> }`. | That of the picked session | That of the picked session | `SessionEnd`, `SessionStart` |
| `/branch` | `command.run` (`branch`); `session.load`; `session.end`; `state.set` from the engine; `session.load` resolves; `command.run` ends | `session.load`: `{ messages: <3 rows> }`, no `id`; it resolves to `{ id: <new> }`. `session.end`: `{ reason: "resume" }`. | Stays, at a new version | **New** | `SessionEnd`, `SessionStart` |
| A rewind (`/rewind`, a pick, "Restore conversation") | `command.run` (`rewind`) starts and ends when the picker opens; at the restore: `session.load`, which resolves | `session.load`: `{ id: <same>, messages: <2 rows> }`; it resolves to the same id. | Stayed as it was; no `state.set` came | The same | None |
| `/compact` | `command.run` (`compact`); `session.compact`; it resolves; `command.run` ends | `session.compact`: `{ trigger: "manual", messages: <2 rows> }`; it resolves to `{ messages, tokensBefore, tokensAfter, usage }`. | Stays | The same | `PreCompact`, `SessionStart`, `PostCompact` |
| A reload of the mod (a change of a plugin option) | In the new copy: `register`; `Welcome` draw; `session.start`. The old copy heard nothing. | As a new session | Stays, at the same version | The same | **None** |
| The process ends (SIGTERM) | `session.end` | `{ reason: "other", sessionId, resume: { id } }` | – | – | `SessionEnd` |

- **`session.start` does not come at `/clear`.** The type file says so: "once per process for each loaded plugin, before the first prompt, then once per fresh load of one (never `/clear`)". The native event for a new conversation in a process that runs is `session.load`.
- **`session.load` is the one event for each swap of the conversation.** Its `e` tells the kind: `{ messages: [] }` is a clear, `{ id }` a resume, `{ messages }` a branch, and both a rewind. The type file says the same. The new session id is the result of `next(e)`.
- `session.end` came with `/clear`, `/resume` and `/branch`, and not with a rewind or a compaction. Its `reason` was `resume` for `/branch` too.
- A kept value came back as a `state.set` that the engine raised, 7 to 10 ms after `session.end`, and before `session.load` resolved. At a start it came before `session.start`.
- `session.state` went to `busy` and back to `idle` around each command and each turn, and to `waiting` with `waitingFor: "dialog open"` while a picker was open. It has no other data.
- The times: `/clear` took 30 ms from the start of the command to its end. The reload: `register` came 68 ms after the option write, and `session.start` 33 ms after it. `/compact` took 1.3 s, with 0.6 s for the answer of the stand-in.
- In the rewind, the kept value was written before the second prompt, and the rewind went back to before that prompt. The value did not change. The type file says that "a rewind puts back what stood there". Not examined further.

### The classic hooks under the built-in guard

- **What the docs say:** where the built-in guard loads, "a hook that a user's mod registers on one of these events never runs", and the first event of that list is "`classic.<Event>`, such as `classic.Stop`". `/plugin` tells the person so in a note.
- **When the guard loads:** on a machine with managed settings or a `managed-mcp.json` file, and in a session on `/login` credentials of a Team or Enterprise plan. A session with an API key gets the guard only on a machine with managed settings.
- **The way out that the docs name:** an administrator installs the mod so that it counts as the organization's, or removes the guard. A person cannot do this alone.
- **What the mod still has there:** the read of each 5 seconds (`SLOW_READ_MS`). R2.1 names the guard as the reason for that read. A change of the branch then shows after at most 5 s, and after 2.5 s in the mean. With the watch it shows 0.6 to 0.7 s after the change.
- **What a `tool.call` hook would add there:** the changes that Claude makes with the Bash tool, 21 to 38 ms after the call. The list of the docs does not name `tool.call`. Not tested: a session with the guard loaded.
- **The same list names `session.compact`**, which the mod hooks for its session-end message, and `settings.read`. It does not name `session.start`, `session.load`, `session.end`, `session.state`, `tool.call`, `command.run`, `turn.step` or `ui.render`.
- No run had the guard: the debug logs of runs i2, n1, h1 and f1 said "cc-plugin-sec-default@builtin not seated". Not verified: if the guard loads on Peter's login.

## Follow-ups
- For Peter, with option A: should the mod also read `CLAUDE_CODE_EFFORT_LEVEL` before the first turn?
- For Peter, with option A: after a turn with `ultrathink`, should the model pill go back to the effort level of the session at the end of the turn?
- Task 51, question 1: with option A the model pill follows Claude Code, so the model pill does not need the effort level that the Model dialog keeps. Which value does the dialog open with while its call waits for the end of a turn: the asked effort level, or the one that the session still holds?
- A watch on issue 101797 of Claude Code: when a call gives the effort level of the session, the effort chain can take it in the place of the `Welcome` text.
- A defect row for the mod: after a reload, `watchesGit` is `false` and the mod ignores each `classic.FileChanged`, though Claude Code keeps the watch (run f1). The flag as a `$.state` value stayed through the reload in the probe.
- A check with the guard loaded: the docs list `session.compact` among the hooks of a user's mod that never run there, and the session-end message of the mod uses that hook.
- A test on a login, with Peter's approval: what a mod hears after a finished `/login`, and if the `Welcome` site draws again with the new account.
- A check on Peter's login, with his approval: does the built-in guard load? It stops the hooks on `classic.*`, which the git watch of the statusline uses (`classic.SessionStart`, `classic.FileChanged`).

## Next action
None.
