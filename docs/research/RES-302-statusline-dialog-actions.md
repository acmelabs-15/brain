---
id: RES-302
status: resolved # in-progress | resolved
kind: research
from: IDEA-022#90 # a row (IDEA-NNN#NN, SPEC-NNN#NN), an idea or spec (IDEA-NNN, SPEC-NNN), or user
date: 2026-12-02
outcome: answered
---
# RES-302: Which actions can the statusline mod run from a dialog?

## Question
Which actions can the statusline mod run from a dialog, with which mods API call, and does each action apply at once with no interrupt of a running turn? Rows IDEA-022#91 and IDEA-022#92 wait on this answer. RES-299 and RES-301 already answer the open of a folder, Cursor, the clipboard and the turn test. This record cites them and does not repeat them.

1. The cut of the directory name (DEC-178, option `statuslineDirectoryCut`): can the mod turn it on or off for this session only (`$.state`), and can it write the option to the user's `settings.json` (`pluginConfigs["brain@acmelabs"].options`)? What does a write do: reload the mod, show a dialog, need a permission?
2. The model of the session: can a mod set it, and does the change apply to the next request of a running turn, the next turn, or only a new session? Which model ids and display names does the mod get for the list?
3. The effort level: the same questions. Which levels exist for each model?
4. Fast mode: the same questions. Does a switch of fast mode by the mod need a confirmation of the user?
5. For each action: does it interrupt, pause or delay a running turn, and does Claude Code show anything on the screen?

## Answer
The done condition: each of the 5 points has an answer with a source (a type file line, a doc URL, or a test with its command and output), or "not found" with the places searched. All 5 have one. The sources are the type file of Claude Code 2.1.334, the official Claude Code docs, and 13 local test sessions on Claude Code 2.1.334 with a throwaway probe mod and a local stub of the API. No session sent a request to a model or used Peter's login. This record gives facts. It makes no choice for rows 91 and 92.

The short answer:

1. **Cut of the directory name: works, with a limit.**
   - For this session only: `$.state.set({ plugin, key }, value)`. The statusline drew the new value at once. The value stayed through a reload of the mod.
   - In `settings.json`: `$.config.set({ key: "<plugin>.statuslineDirectoryCut", value })`. It wrote `pluginConfigs["<plugin>@<marketplace>"].options` in the user settings file and reloaded the mod 28 to 38 ms later. It showed no dialog and asked for no permission. It added one line to the transcript: `r90: options changed — reloaded (9 hooks: …)`.
   - Limit: the reload replaces the calling copy of the mod. At idle, the code after the `await` did not run. In a turn, it ran.
2. **Model: works, with a limit.**
   - `$.config.set({ key: "model", value: "sonnet" })` applied to the next request of the running turn. It also wrote `"model"` to the user settings file, so it is the default for new sessions too. It showed no dialog, also with a warm cache.
   - A session-only change exists only as a rewrite in the mod's own `turn.step` hook. Claude Code then still shows and reports the old model.
   - The mod gets aliases, not display names, for the list (see point 2).
3. **Effort: works, with a limit.**
   - `/config` has no effort row, and `$.settings` cannot write. The way is `$.command.run({ command: "effort", args: "high" })`. At idle it applied at once and saved the level as the default for the model (`max`: this session only).
   - In a turn the command waited for the turn end. The new level applied from the next turn.
   - A `turn.step` rewrite is session-only. It applies from the next turn, not to a tool step of the running turn.
   - The four models each take `low`, `medium`, `high`, `xhigh` and `max`. The default of each is `medium`.
4. **Fast mode: works, with a limit.**
   - `$.config.set({ key: "fast", value: true })` needed no confirmation and showed no dialog. It wrote `"fastMode": true`, and the mark `↯ /fast` showed on the border of the prompt box.
   - A change in a turn applied from the next turn.
   - Limits: on a model with no fast mode (Haiku), the switch also changed the session model to Opus 5.5. The `fast` row is there only where fast mode is available.
5. **Running turn: no interrupt, pause or delay.** Each action in a turn left the turn at 12938 to 13004 ms, against 12954 ms for the control turn. What the screen showed differs by action (table in point 5).
   - One risk: `$.command.run` of `/model` waits for the turn end. With a warm cache it then opens Claude Code's "Switch model?" dialog. The next prompt the person typed went into that dialog, and its Enter confirmed the switch.

Words in this record:

- "Probe": the throwaway mod `r90`, installed as `r90@r90-market` from a local marketplace. F5 at the prompt runs the action that `action.json` names, as a dialog answer of the statusline mod would.
- "Stub": a local stand-in for the Anthropic API on 127.0.0.1:38090. A prompt with the word TOOLTURN gets two requests: 6 text deltas (A01 to A06, 1 s apart), a Read tool call, then 6 more deltas (B01 to B06). So the test sees the model, effort and speed of the next request in a running turn.
- "Saved default": a value written to the user settings file. New sessions start with it.
- "Warm cache": Claude Code's own rule, one cache lifetime after the last request. Run k1 shows that the stub sessions counted as warm.

### Point 1: the cut of the directory name

| Way | Call | Result | Screen |
|---|---|---|---|
| This session only | `$.state.set({ plugin: "r90", key: "cut" }, "off")` | `{ isSet: true, version: 1 }` in 2 ms; the `StatusLine` hook drew the new value 2 to 5 ms after the call (i1, o1) | Only the mod's own pill |
| `settings.json` | `$.config.set({ key: "r90.statuslineDirectoryCut", value: "off" })` | The user settings file held `"pluginConfigs": { "r90@r90-market": { "options": { "statuslineDirectoryCut": "off" } } }`. `register` ran again with the new options 28 to 38 ms after F5, then `session.start` (i1, o1, o2) | One transcript line, `r90: options changed — reloaded (9 hooks: …)`. A second write added no second line (i1) |

- The `/config` row key is `<plugin>.<field>`: `r90.statuslineDirectoryCut` for the plugin `r90@r90-market`. For Brain it is `brain.statuslineDirectoryCut`, and the file key is `pluginConfigs["brain@acmelabs"]`.
- No dialog showed, and no permission prompt. The mod's own `config.set` hook did not hear its own call, as the type file says.
- The `$.state` value stayed through the reload: `$.state.get` after the reload returned `"off"` at version 1 (i1, o1). Module variables do not stay (RES-290).
- The reload replaces the calling copy. At idle (i1) the probe logged no result of the call, so the code after its `await` did not run. In a turn (o1, o2) the call returned `{ value: "off" }` in 31 to 32 ms. A mod must not depend on code after the call; the new copy reads the new value in `register`.
- RES-290 measured a hand edit of the settings file: Claude Code reloaded the mod 1.0 s after it. A mod can do this edit with `$.fs.write`. Not tested again here.

### Point 2: the model

| Way | Applies | Saved default | Screen | Tested |
|---|---|---|---|---|
| `$.config.set({ key: "model", value: "sonnet" })` | Next request of the running turn: request 1 Haiku, request 2 Sonnet; `$.session.model()` returned `claude-sonnet-5-5` at once | Yes: `"model": "sonnet"` | The header line changed from "Haiku 5.5" to "Sonnet 5.5". No transcript line. No dialog, also with a warm cache | m1 fullscreen, m2 classic |
| `$.command.run({ command: "model", args: "sonnet" })` | Waited for the turn end. Then Claude Code showed "Switch model? … Yes, switch to Sonnet 5.5 / No, go back" | Yes | The dialog, then the line "Set model to Sonnet 5.5 and saved as your default for new sessions" | k1 |
| `turn.step` hook: `next({ ...e, model: "claude-sonnet-5-5" })` on each step | Next request of the running turn, and each later one, while the mod keeps it | No | Nothing. The header line and `$.session.model()` still said Haiku | r1 |

- In k1, the "Switch model?" dialog took the next keys. The harness typed a prompt and Enter: the Enter confirmed the switch, and the prompt text was lost.
- Control in k1: `/model opus` typed by the person after a Sonnet switch showed no dialog. Claude Code asks only while the cache of the last answering model is warm (docs, prompt caching).
- The mod has no call for "this session only" that Claude Code also shows. The `/model` picker has the `s` key for that, but no mods API call reaches it. Not found: a session-only model write in `$.config`, `$.settings`, `$.command`, `$.session` or `$.model` of the type file.

The list of models:

| Source | What the mod gets |
|---|---|
| `$.config.list()`, row `model` | `options`: `default`, `sonnet`, `opus`, `haiku`, `fable`, `best`, `sonnet[1m]`, `opus[1m]`, `fable[1m]`, `opusplan`; `value`: the alias as set (`haiku`). Aliases only, no display names (i1) |
| `$.session.model()` | The full id of the current model, such as `claude-haiku-5-5` (i1) |
| `$.session.usage({ breakdown: "summary" }).modelLabel` | The display name of the current model only (type file; SPEC-010 uses it) |
| The docs | On the Anthropic API: `haiku` is Haiku 5.5, `sonnet` is Sonnet 5.5, `opus` is Opus 5.5, `fable` is Fable 5.2 |

- Not found: a call that lists model ids with display names. The search covered `$.config`, `$.model`, `$.session` and `$.command` in the type file, and the mods docs pages.
- The aliases resolve per provider. On Amazon Bedrock, `sonnet` is Sonnet 4.5 and `haiku` is Haiku 4.5 (docs).

### Point 3: the effort level

| Way | Applies | Saved default | Screen | Tested |
|---|---|---|---|---|
| `$.config.set({ key: "effort" })` or `effortLevel` | Rejected: "no /config row with key effort ($.config.list names them)" | – | – | e1 |
| `$.command.run({ command: "effort", args: "low" })` at idle | At once (43 ms); the next request sent `output_config: { effort: "low" }` | Yes: `modelSettings["claude-haiku-5-5"].effortLevel` | "Set effort level to low (saved as your default for new sessions)" | e1 |
| The same with `max` | At once; the next turn sent `max` | No: "Set effort level to max (this session only)" | That line | e1 |
| The same in a turn (`xhigh`) | Waited for the turn end (the call returned 12.8 s after the submit, at the turn end). The running turn stayed at `low` | Yes | The line, at the turn end | e1 |
| `turn.step` hook: `next({ ...e, effort: "low" })` | Not on the tool step of the running turn (request 2 sent `medium`); from the next turn (request 3 sent `low`) | No | Nothing | r1 |

- Effort through `/effort` on Haiku 5.5 with an API key showed no dialog. The docs say that Claude Code asks first on most other models, providers and gateways while the cache is warm.
- Levels: Fable models, Opus 5.5, Sonnet 5.5 and Haiku 5.5 each take `low`, `medium`, `high`, `xhigh` and `max`, and each defaults to `medium` (docs). The type `ModelEffort` has the same five. `maxEffortLevel` or an organization cap can remove the higher levels. Ultracode is a separate switch, not a level.
- The settings keys do not take `max`. Claude Code applies `max` to the session only, unless `CLAUDE_CODE_EFFORT_LEVEL` sets it (docs).

### Point 4: fast mode

| Way | Applies | Saved default | Screen | Tested |
|---|---|---|---|---|
| `$.config.set({ key: "fast", value: true })` on Opus | At once; the next turn sent `speed: "fast"` | Yes: `"fastMode": true` | The mark `↯ /fast` on the border of the prompt box. No dialog, no transcript line | f2 |
| The same on Haiku | At once; the session model became `claude-opus-5-5`, and the `model` row showed "Default (recommended)" | Yes | The header line changed to "Opus 5.5", and the mark `↯ /fast` showed. No dialog | h1 |
| `$.config.set({ key: "fast", value: false })` in a turn | The next request of the running turn still sent `speed: "fast"`; the next turn did not | Yes: `fastMode` removed | The mark was gone 1.5 s after the call | f2 |
| `$.command.run({ command: "fast", args: "on" })` | At once at idle (21 to 30 ms) | Yes | "↯ Fast mode ON · $8/$40 per Mtok" | f2, h1 |
| `$.command.run({ command: "fast", args: "" })` | Opens Claude Code's fast mode dialog: "Space to toggle · Enter to confirm · Esc to cancel" | – | The dialog | f2 |

- No way needed a confirmation of the user. Only a bare `/fast` opens a dialog.
- The `fast` row is in `$.config.list()` only where fast mode is available: `{ key: "fast", label: "Fast mode (Opus 5.5)", kind: "boolean" }`. In the harness that needed `CLAUDE_CODE_SKIP_FAST_MODE_ORG_CHECK=1`. Without it (f1), the list had no `fast` row, `$.config.set` rejected "no /config row with key fast", and `/fast on` printed "Fast mode unavailable: Fast mode is currently unavailable". RES-271 saw the `fast` row on Peter's login.
- Cost (docs): fast mode draws from usage credits. The first switch-on in a conversation reads the whole conversation again, uncached, at fast mode rates.

### Point 5: a running turn and the screen

| Action | Call | Turn end seen after submit | Interrupt | Applies | Screen |
|---|---|---|---|---|---|
| None (control, c3) | – | 12954 ms | No | – | – |
| Cut, session only (o1, o2) | `$.state.set` | 12991 ms, classic 12987 ms (same run as the next row) | No | At once | The mod's pill |
| Cut, `settings.json` (o1, o2) | `$.config.set` own row | as above | No | At once, mod reloaded | One transcript line |
| Model (m1, m2) | `$.config.set` `model` | 12994 ms, classic 13004 ms | No | Next request | Header line |
| Model (k1) | `$.command.run` `/model` | 12942 ms | No | After the turn, through a dialog | "Switch model?" dialog, then a line |
| Effort (e1) | `$.command.run` `/effort` | 12940 ms | No | Next turn | A line at the turn end |
| Model and effort (r1) | `turn.step` rewrite | 12955 ms | No | Model: next request; effort: next turn | Nothing |
| Fast off (f2) | `$.config.set` `fast` | 12938 ms | No | Next turn | The `↯` mark goes |
| Open a folder, Cursor, copy | `$.process.run`, `$.ui.copy` | RES-299, RES-301 | No | At once | Nothing (RES-299) |

- The stub logged no cancel in any run. Each turn ran 2 requests, 6 s each, as in the control.
- `$.command.run` waits for the end of the turn ("queued and run once the session is idle"). It adds the command and its answer to the transcript, as typed commands do. While it waits, the prompt area shows "Prompt from the r90 plugin" with the command (k1).
- `$.config.set` and `$.state.set` do not wait.
- The folder actions: RES-299 opened a folder with `/usr/bin/open <path>` through `$.process.run` and copied with `$.ui.copy({ text })`. RES-301 ran the `$.ui.ask` menu and `$.ui.copy` in a 20 s turn with no interrupt.

## Findings

Capability check:

- The Skill tool loaded `brain:source-driven-development`. Its source hierarchy, retrieval safety and citation rules are applied. Source: /Users/peterkloss/.claude/plugins/cache/acmelabs/brain/0.13.0/skills/source-driven-development/SKILL.md, checked 2026-12-02.
- The type file names its version: "Written by Claude Code 2.1.334". Source: /Users/peterkloss/Dev/ACMElabs/brain-statusline-mod/.claude-plugin/types/claude-code/index.d.ts:1, checked 2026-12-02.
- `curl` fetched `model-config.md`, `fast-mode.md`, `prompt-caching.md`, `settings-reference.md`, `plugins/mods/api.md`, `plugins/mods/reference.md`, `plugins/mods/events.md` and `plugins/mods/overview.md` with HTTP 200, last-modified Wed, 02 Dec 2026 05:07 to 05:23 GMT, no etag. `brain sdd-cache` does not exist in this Brain version ("unknown command: sdd-cache"). Source: /Users/peterkloss/Dev/ACMElabs/brain-statusline-scratch/session-5/row90/docs/*.headers, checked 2026-12-02.

The type file, /Users/peterkloss/Dev/ACMElabs/brain-statusline-mod/.claude-plugin/types/claude-code/index.d.ts:

- `$.state`: "Named values held by the host for the session, each with a version: plain data that survives a hot reload of the plugin's code." `set` "Writes `value` under `ref`, which must be this plugin's own; the sites that read it while drawing are drawn again". Source: index.d.ts:4783-4784, 4810-4811, checked 2026-12-02.
- `$.config.set`: "Changes one row as if the person did in the menu: the event `config.set` with `origin` `{ kind: 'plugin', name }`, then the writer. Through the other plugins' hooks, this plugin's own skipped; `{ deny }` when a hook refused, the value does not fit, a trusted source owns the row or only its dialog changes it. Rejects a key no row has". Source: index.d.ts:4316-4321, checked 2026-12-02.
- `ConfigRow.key`: "the panel's id for a built-in, `<plugin>.<field>` for a plugin's `userConfig` field". `ConfigOrigin` `plugin`: "that plugin's own hooks do not see it". Source: index.d.ts:2610, 2623-2628, checked 2026-12-02.
- Plugin options: "Stored in settings.json `pluginConfigs[<plugin>].options`". Source: index.d.ts:11195, checked 2026-12-02.
- `$.settings` has one method, `read`. Source: index.d.ts:5039-5085, checked 2026-12-02.
- `$.command.run`: "Runs a slash command as if the person typed `/command args`: the event `command.run`, queued and run once the session is idle". Source: index.d.ts:4263-4264, checked 2026-12-02.
- `$.session.model`: "Returns the main loop's model, as `/model` shows it". Source: index.d.ts:3754, checked 2026-12-02.
- `turn.step`: "`next({ ...e, model })` or `effort` sends another; the turn, the index and the message count are pinned". Source: index.d.ts:6784-6785, checked 2026-12-02.
- `TurnStepInput.effort`: "A rewrite lasts one step. On a model that takes effort per message, a level on tool results alone is not sent if another is in force, and one on a step with input stays for later tool steps whose `effort` is a level". Source: index.d.ts:21614-21623, checked 2026-12-02.
- `ModelEffort = 'low' | 'medium' | 'high' | 'xhigh' | 'max'`. Source: index.d.ts:9189, checked 2026-12-02.
- `modelLabel`: "The display name of `model` (`Opus 4.6`); absent for a model the engine has no name for". Source: index.d.ts:16777-16780, checked 2026-12-02.
- `claude plugin validate` passed the probe ("Validation passed with warnings"). It listed the calls `$.command.list`, `$.command.run`, `$.config.list`, `$.config.set`, `$.session.model`, `$.settings.read`, `$.state.get`, `$.state.set` and the hooks `ui.key`, `turn.step`, `config.set`, `command.run`, `classic.ConfigChange`. Source: local run, /Users/peterkloss/Dev/ACMElabs/brain-statusline-scratch/session-5/row90/out/validate.txt, checked 2026-12-02.

The Claude Code docs:

- "`/model` saves your choice as the default for new sessions by writing the `model` field in your user settings." "`s`: switch model for this session only". Source: https://code.claude.com/docs/en/model-config.md#setting-your-model, checked 2026-12-02.
- The aliases on the Anthropic API: `opus` Opus 5.5, `sonnet` Sonnet 5.5, `haiku` Haiku 5.5; `fable` resolves to Fable 5.2 outside the Claude apps gateway. Source: https://code.claude.com/docs/en/model-config.md#model-aliases, checked 2026-12-02.
- Effort levels: "Fable models | `low`, `medium`, `high`, `xhigh`, `max`" and "Opus 5.5, Sonnet 5.5, Haiku 5.5, … | `low`, `medium`, `high`, `xhigh`, `max`". "Fable 5.2, Opus 5.5, Sonnet 5.5, and Haiku 5.5 default to `medium`". "`max` … Claude Code applies `max` to the current session only". Source: https://code.claude.com/docs/en/model-config.md#adjust-effort-level, checked 2026-12-02.
- "`max` isn't accepted as a level in either key" (`modelSettings`, `effortLevel`). Source: https://code.claude.com/docs/en/model-config.md#set-the-effort-level, checked 2026-12-02.
- "once `/effort` confirms the new level, the next message you send runs at that level". Source: https://code.claude.com/docs/en/model-config.md#when-a-new-effort-level-starts, checked 2026-12-02.
- "When you run `/model` at the terminal, Claude Code asks you to confirm the switch only while the cache is still warm and the new model isn't the one that produced the last response". Source: https://code.claude.com/docs/en/prompt-caching.md#switching-models, checked 2026-12-02.
- "With an API key or a Claude subscription, changing effort keeps the cache on Fable 5.1 and later, Opus 5.5, Sonnet 5.5, and Haiku 5.5. Claude Code applies the new level without asking." Other providers and gateways ask while the cache is warm. Source: https://code.claude.com/docs/en/prompt-caching.md#changing-effort-level, checked 2026-12-02.
- "The first time you turn fast mode on in a conversation, the next request reads the whole conversation so far uncached at fast mode rates". Source: https://code.claude.com/docs/en/prompt-caching.md#turning-on-fast-mode, checked 2026-12-02.
- "You can run `/fast` while Claude is working, and the speed change takes effect from your next turn." On the Anthropic API, `/fast` on an unsupported model "switches to Opus". Source: https://code.claude.com/docs/en/fast-mode.md#toggle-fast-mode-while-claude-is-working and #toggle-fast-mode, checked 2026-12-02.
- "You set `CLAUDE_CODE_DISABLE_NONESSENTIAL_TRAFFIC`, so Claude Code skips the check." `CLAUDE_CODE_SKIP_FAST_MODE_ORG_CHECK=1` "skips the check entirely". Source: https://code.claude.com/docs/en/fast-mode.md#fast-mode-is-currently-unavailable, checked 2026-12-02.
- The mods API table: "`$.settings` | `read()` resolves to all settings". No write is named. Source: https://code.claude.com/docs/en/plugins/mods/api.md#reach-files-processes-and-the-network, checked 2026-12-02.

Test runs (Claude Code 2.1.334, the Bun harness of RES-299 and RES-301 with `@xterm/headless`, 160 by 34). Each session had a throwaway `HOME` and `CLAUDE_CONFIG_DIR` (a new `cfg-<run>` folder per run), a dummy `ANTHROPIC_API_KEY`, `ANTHROPIC_BASE_URL` set to the stub, `CLAUDE_CODE_DISABLE_NONESSENTIAL_TRAFFIC=1`, and stand-ins for `open`, `xdg-open`, `pbcopy`, `wl-copy`, `xclip` and `xsel` first in `PATH`. No run called a stand-in. Tools, probe, stub and outputs: /Users/peterkloss/Dev/ACMElabs/brain-statusline-scratch/session-5/row90/ (`harness/act.ts`, `harness/stub.ts`, `mod/`, `market/`, `out/`, `log/`).

- Stub: `bun stub.ts` on 127.0.0.1:38090. It logs the `model`, `speed`, `output_config` and `thinking` of each request. Source: harness/stub.ts, log/stub-log.txt, checked 2026-12-02.
- Run i1 (`bun act.ts i1 full idle haiku`): `$.config.list()` had 41 rows, the `model` row with the 10 aliases, no `fast` and no effort row. `$.command.list()` had `effort` "Set the model's effort level", `fast` "Toggle fast mode (Opus 5.5)", `model` "Switch model (currently Haiku 5.5)". `$.state.set` returned `{ isSet: true, version: 1 }` and the pill showed `state.cut=off` 17 ms after F5. `$.config.set` of the own row: `register` with `{ statuslineDirectoryCut: "off" }` 28 ms after F5, no result logged by the caller, one transcript line. Source: out/i1-actions.txt, out/i1-11-160x34-config-set-300ms.txt, out/i1-dump-end.txt, log/events-i1-*.json, checked 2026-12-02.
- Run c3 (`bun act.ts c3 full control haiku`): turn end 12954 ms; requests 1 and 2 `claude-haiku-5-5`, effort `medium`. Source: out/c3-actions.txt, checked 2026-12-02.
- Runs m1 and m2 (`bun act.ts m1 full model haiku`, `m2 classic model haiku`): `$.config.set` model `sonnet` at 3.4 s into the turn returned `{ value: "sonnet" }` in 35 to 43 ms; request 2 named `claude-sonnet-5-5`; settings `{"model":"sonnet"}`; turn end 12994 and 13004 ms. After a Sonnet turn, `$.config.set` model `opus` returned in 15 ms with no dialog on screen at 300 ms and 4000 ms. Source: out/m1-actions.txt, out/m1-01-160x34-model-set-in-turn-300ms.txt, out/m1-07-…-model-set-warm-300ms.txt, out/m1-08-…-4000ms.txt, out/m2-actions.txt, checked 2026-12-02.
- Run k1 (`bun act.ts k1 full cmdmodel haiku`): `$.command.run` `/model sonnet` and `/effort high` at 3.4 s and 4.9 s into the turn; both requests of the turn stayed Haiku; turn end 12942 ms; 4 s after it the screen showed "Switch model? … ❯ 1. Yes, switch to Sonnet 5.5 / 2. No, go back". The typed "TOOLTURN second" and Enter confirmed it; the calls resolved after 14971 and 13506 ms; settings then held `modelSettings["claude-sonnet-5-5"].effortLevel: "high"`. Typed `/model opus` then showed no dialog. Source: out/k1-actions.txt, out/k1-05-160x34-after-queued-commands.txt, out/k1-08-160x34-typed-model-opus.txt, checked 2026-12-02.
- Run e1 (`bun act.ts e1 full effort haiku`): `$.config.set` `effort` and `effortLevel` rejected; `/effort low` at idle in 43 ms, settings `modelSettings["claude-haiku-5-5"].effortLevel: "low"`, requests `effort: "low"`; `/effort xhigh` in the turn returned at the turn end and the turn stayed `low`; `/effort max` printed "(this session only)", settings stayed `xhigh`, next requests `max`. Source: out/e1-actions.txt, out/e1-dump-end.txt, log/stub-log.txt requests 009 to 012, checked 2026-12-02.
- Run r1 (`bun act.ts r1 full step haiku`): the `turn.step` rewrite set at 3.4 s; request 2 named `claude-sonnet-5-5` with effort `medium`; the next turn's request named `claude-sonnet-5-5` with effort `low`; `$.session.model()` returned `claude-haiku-5-5`. Source: out/r1-actions.txt, log/stub-log.txt requests 013 to 015, checked 2026-12-02.
- Run f1 (`bun act.ts f1 full fast opus`, no skip variable): no `fast` row; `$.config.set` `fast` rejected; `/fast on` printed "Fast mode unavailable: Fast mode is currently unavailable". Source: out/f1-actions.txt, out/f1-dump-end.txt, checked 2026-12-02.
- Run f2 (`bun act.ts f2 full fast2 opus`, with `CLAUDE_CODE_SKIP_FAST_MODE_ORG_CHECK=1`): `fast` row `{ label: "Fast mode (Opus 5.5)", kind: "boolean", value: false }`; `$.config.set` `true` in 2 ms, settings `{"fastMode":true}`, the border showed `↯ /fast`; requests 016 and 017 `speed=fast`, `false` set at 3.4 s; request 018 of the next turn no speed; bare `/fast` opened the fast mode dialog; `/fast on` printed "↯ Fast mode ON · $8/$40 per Mtok". Source: out/f2-actions.txt, out/f2-03-160x34-fast-set-on-idle-300ms.txt, out/f2-11-…-fast-cmd-bare-300ms.txt, out/f2-14-…-fast-cmd-on-3000ms.txt, checked 2026-12-02.
- Run h1 (`bun act.ts h1 full fastrow haiku`, with the skip variable): the `fast` row was there on Haiku; `$.config.set` `fast` `true` in 7 ms; then `$.session.model()` returned `claude-opus-5-5`, the header showed "Opus 5.5", and the `model` row value was "Default (recommended)". Source: out/h1-actions.txt, out/h1-*-fast-set-3000ms.txt, checked 2026-12-02.
- Runs o1 and o2 (`bun act.ts o1 full option haiku`, `o2 classic option haiku`): in a turn, `$.state.set` in 0 to 1 ms; `$.config.set` own row returned `{ value: "off" }` in 31 to 32 ms, with `register` 28 to 29 ms after F5; the new copy heard request 2's `turn.step`; turn end 12991 and 12987 ms; one reload line. Source: out/o1-actions.txt, out/o2-actions.txt, out/o2-dump-end.txt, checked 2026-12-02.

Side effects of the tests:

- No test touched Peter's clipboard, Finder, Cursor, `~/.claude`, `~/.claude/settings.json`, `~/.claude/statusline.ts` or a terminal config. No run called the `open` or `pbcopy` stand-in (no `log/open-calls.txt` or `log/pbcopy-calls.txt`). Each settings write went to a throwaway `cfg-<run>/settings.json` under row90. Source: /Users/peterkloss/Dev/ACMElabs/brain-statusline-scratch/session-5/row90/, checked 2026-12-02.

## Follow-ups
- Design for row 92: a model change through `$.config.set` is also the saved default for new sessions, and it skips Claude Code's own "Switch model?" question, which warns of the uncached re-read. Should the dialog say so, or ask first itself? Only a `turn.step` rewrite is session-only, and Claude Code then shows the old model.
- Design for row 92: on a model with no fast mode, switching fast mode on also moves the session to Opus 5.5. Should the dialog show fast mode only on Opus 5.5 and Fable 5.2?
- A rule for the spec: a mod that writes its own option must make the write its last step. Its new copy then reads the value in `register`.
- Peter's test on his login, with his approval: the `fast` row and the switch with a real fast mode check, and the "Switch model?" behavior with a real cache.

## Next action
None.
