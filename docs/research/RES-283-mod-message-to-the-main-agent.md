---
id: RES-283
status: resolved # in-progress | resolved
kind: research
from: IDEA-022#38 # a row (IDEA-NNN#NN, SPEC-NNN#NN), an idea or spec (IDEA-NNN, SPEC-NNN), or user
date: 2026-12-01
outcome: answered
---
# RES-283: How a mod sends a message to the main agent

## Question
Can a Claude Code mod (the hooks module of a plugin, the mods API with `$.…` calls and events) send a message to the main agent of a session, or add text to its next turn, when a condition holds? With which call or event, what does the user see in the terminal, and can the mod do it one time for each session?

Needed by IDEA-022#39. That row decides if the mod sends a message to the main agent when the context pill gets to its last level, the text, the moment and the option.

## Answer
The sufficient-answer condition had five parts: (1) each way of the mods API, with its call and version; (2) each way observed in a test session; (3) the "already sent" state; (4) the limits; (5) contrary evidence and unknowns. Each part is answered below, for Claude Code 2.1.334.

Short answer:

- Yes. Two calls put text in front of the main agent with no act of the person. `$.session.append` adds a note that the model reads with its next request. `$.prompt.submit` sends a prompt and starts a turn.
- Five more ways add text only when another event comes: a prompt of the person, a tool call, or the end of a turn.
- The mod can do it one time. `$.state` with `lasts: "transcript"` is the place that fits: it is lost at `/clear` only.
- No test used a model. A local stand-in for the API received each request and saved it, so the proof is the request body. How a model acts on each form of the text is UNVERIFIED.

### 1. The ways

T is the type file of the mods API that Claude Code 2.1.334 wrote. The test text had 1,519 characters (about 310 words).

| # | Way | Call or event | It needs | Version |
|---|---|---|---|---|
| A | A note for the model | `$.session.append({ message: { type: "user", content: [{ type: "text", text }] } })`. Signature: `append: (args: SessionAppendArgs) => Promise<SessionAppendResult>` | Nothing | In the type file of 2.1.330. `name` and `data` on a row: 2.1.333 |
| B | A prompt from the mod | `$.prompt.submit({ text })`, with `asUser?: true`, `wait?: boolean`, `consent?: string`. Signature: `submit: (input: PromptSubmitArgs) => Promise<PromptSubmitResult>` | Nothing | Mods: 2.1.287. `wait: false`: 2.1.333 |
| C | Context on a prompt of the person | A `prompt.submit` hook returns `next({ ...e, context: [...(e.context ?? []), text] })` | The next prompt of the person | No source names the first version |
| D | Context from the settings hook event | A `classic.UserPromptSubmit` hook returns `{ ...result, additionalContext: [text] }` | The next prompt of the person | No source |
| E | Context behind a tool result | A `tool.call` hook returns `{ ...result, context: [text] }` | A tool call of the main agent | No source |
| F | A block at the end of a turn | A `classic.Stop` hook returns `{ ...result, block: text }` | The end of a turn | No source |
| G | A changed message of Claude Code | A `prompt.attachment` hook returns `{ text }` | A message that Claude Code injects by itself | No source |
| H | A changed section of the system prompt | A `prompt.section` hook returns `{ text, breakPromptCache: true }` | Claude Code assembles the system prompt | No source |

Ways that exist in T and are not for this job:

- `prompt.context` changes the context blocks of the first user message. T says a block reaches the model "in one copy, made when the conversation holds none". Not tested.
- `$.session.load` puts another list of rows in the place of the conversation, and `$.session.compact({ instructions })` compacts it. Not tested. Each one changes the whole conversation.
- `$.session.send` to the session's own ID was refused in the test.
- A row of `type: "system"`, `$.ui.toast`, `$.ui.log`, `$.ui.status`, `$.ui.notify` and the text of a `turn.complete` hook are for the person. The model does not read them.

Ways G and H did not work as a carrier in the test (part 2). Ways D, F, G and H do not run for a mod that the user installs where the built-in guard loads (part 4).

### 2. What the tests show

The two calls, compared. Each line is observed, in an interactive session.

| Point | A: `$.session.append` | B: `$.prompt.submit` |
|---|---|---|
| The text reaches the model request | Yes | Yes |
| Idle session | It waits. No turn starts. The text goes with the next prompt of the person, before the prompt, in the same user message. | A turn starts 34 ms after the call. |
| While a turn runs | It goes with the next request of that turn, behind the tool result. If the turn makes no more request, it waits for the next turn. | Default: it waits, and its own turn starts 20 ms after the turn ends. With `wait: false`: it enters the running turn at the next request. |
| After the person stops a turn with Esc | Accepted. It goes with the next prompt of the person. | Refused: `{ drop: "the session was stopped and nobody has sent input since" }`. |
| The screen | Nothing. With a `name` on the row: one line, the start of the text, after the row is sent. | The line `› Prompt from the m38 plugin` and the full text as a prompt: 10 rows at 160 columns. A prompt that waits shows at once. |
| The draft of the person in the prompt box | Stays | Stays |
| Extra model request | None | One request with the full context |
| Later requests | The text stays in the conversation until a compaction. | The same |

The words that the model reads around the text:

| Way | Role and frame in the request |
|---|---|
| A, with a prompt | User message: `<system-reminder>`, then `Note from the m38 plugin, not from the user:`, then the text, then `</system-reminder>` |
| A, inside a turn | System message: `Note from the m38 plugin, not from the user:` and the text |
| B | User message: `The m38 plugin sent a message:`, the text, then "This is how Claude Code surfaces a prompt a plugin submits between turns — it starts this turn in the user's place. Address the message above." |
| B with `wait: false` | System message: `The m38 plugin sent a message while you were working:`, the text, then "Address the message above as you continue this turn." |
| B with `asUser: true` | User message: the text only. The screen still shows `› Prompt from the m38 plugin`. |
| C | `<system-reminder>` with `prompt.submit hook additional context:` and the text. The name of the mod is not in it. |
| D | System message: `UserPromptSubmit hook additional context:` and the text |
| E | System message: `tool.call hook additional context:` and the text |
| F | User message: a reminder that starts "The text below is the output of a hook that the user, their organization or this environment set up", then `Stop hook feedback:` and the text. The turn went on with one more request. |

Ways C, D, E and F showed nothing of the text on the screen. For G, Claude Code raised `prompt.attachment` at the first turn only, so the armed hook got no later event. For H, Claude Code did not call the `prompt.section` hook again in two later turns. So G and H can not carry a message at a moment that the mod chooses.

When the mod learns that the level is reached, and what follows:

- `session.measure` comes one time after each turn of the main agent, not between the requests of a turn. The session is idle then. So A from this hook waits for the next prompt of the person, and B from this hook starts a turn at once.
- A `turn.step` hook that reads `$.session.usage()` gets the context use after each response of the same turn. An A call from that hook did not go with the request of that hook. It went with the next request of the same turn.
- Auto-compact can come first. A response that reported 950,000 tokens started auto-compact inside the turn, before any `session.measure`. The first `session.measure` after it reported 1,200 tokens.
- A note that waits is sent after a compaction. It was the first block of the first request after `/compact` (the mod made the summary in that test). At that moment the context is not full, so the text is out of date.
- A note that waits is lost at `/clear`. It is kept through a restart: it went with the first prompt after `--continue`.
- T names no call that removes a note that waits.

### 3. One time for each session

Where the mod can keep the "already sent" state, and what each event does to it. Each cell is observed.

| Place | `/clear` | Compaction | Resume in a new process | Reload of the mod |
|---|---|---|---|---|
| A variable of the module | Kept | Kept | Lost | Lost |
| `$.state.set(ref, value)` | Lost | Kept | Lost | Kept |
| `$.state.set(ref, value, { lasts: "transcript" })` | Lost | Kept | Kept | Kept |
| `$.store.set` with the session ID in the key | Not found: the session gets a new ID. The old key stays in the file. | Kept | Kept | Kept |
| A named row, read with `$.session.messages({ name })` | Gone | Kept in the process. Gone after a resume that follows. | Kept | Kept |

- `$.state` with `lasts: "transcript"` gives "one time for each conversation": the value goes away only at `/clear`, where the context is empty again.
- A variable of the module alone is wrong in two ways: it stays through `/clear`, and it is lost at a reload.
- The mod hears each of these events, so it can clear its own flag: `session.compact` (with `trigger`), `session.end` with the reason `clear`, and `session.start` after a reload.
- `session.start` does not come again after `/clear`. It comes again in the new copy of the module after a reload.

### 4. Limits

- **Permission and manifest.** No call needs a permission or a manifest entry. The mod needs a types file for `$.state` values (`types/index.d.ts`, with `PluginState`).
- **`claude plugin validate`.** It lists the calls as notes: `calls: … $.prompt.submit (via act), $.session.append (via act) …`, `rows named: m38.mark, m38.wrapup`, `state kept: m38.sentKept`. The notes fail nothing. The admin docs tell an administrator to look for `$.prompt.submit` in that list.
- **Size.** T names no limit for the text of a `$.session.append` row. A row of 120,032 characters went out whole. For `context` (ways C and E), T says: "past 100,000 characters (200,000 together) the model reads a head and path". The `data` of a named row: 100,000 characters at most.
- **A `-p` session.** A and B work. An A row waited and went with the next message of the host. B started a turn. An A row that was not sent when the session ended was lost.
- **A sub-agent.** A with no `agentId` goes to the main agent only: it was in no request of a running sub-agent. A with `agentId` went to that sub-agent only. B goes to the main conversation. `session.measure` has no `agentId`; `turn.step` and `turn.start` carry it for a sub-agent.
- **The built-in guard.** The docs say: where the guard loads (managed settings on the machine, or a Team or Enterprise login), hooks of a user's mod on `classic.*`, `prompt.attachment`, `prompt.section` and `prompt.context` do not run. The docs do not name `$.session.append`, `$.prompt.submit`, `prompt.submit`, `tool.call` or `turn.step` in that list.
- **Version.** `wait: false`, `lasts: "transcript"` and named rows need 2.1.333, the version that also adds the `StatusLine` site (RES-270).
- **Hooks of the mod itself.** The mod's own `prompt.submit` hook did not hear the mod's own `$.prompt.submit`.

### 5. Contrary evidence, and what stays unknown

Where the sources differ:

- The docs page for the mods API says of `$.prompt.submit`: "The call waits until the session is idle and then starts a new turn." It does not name `wait: false`. T and the changelog of 2.1.333 do, and the test agrees with them.
- The docs pages do not say how a `user` row of `$.session.append` is sent. Only T does. The test agrees with T, and adds the exact line: `Note from the <plugin> plugin, not from the user:`.
- The test sessions sent requests to a local address through `ANTHROPIC_BASE_URL`. T says that a row behind a tool result is "a system message on a model that takes them" and is "folded into the result instead on other models". So the role of the row can differ on another model or login.

UNVERIFIED, each with the test that settles it:

- UNVERIFIED: that a model does what the note or the prompt says, and how the two forms differ in effect. Test: one session with a real model, a note through A and a prompt through B with the same text, and a look at the next response. It needs a model response, so it was not run.
- UNVERIFIED: the same frames and roles on Peter's login and model. Test: a session on the login with a `turn.step` hook that saves `$.session.messages({ as: "api" })` after an A call. It needs the login.
- UNVERIFIED: that A and B work for a user's mod where the built-in guard loads. Test: the same mod on a Team or Enterprise login, or on a machine with managed settings.
- UNVERIFIED: the screen in the classic renderer, in the Desktop app and in VS Code. Each test ran in the terminal, in fullscreen rendering.
- UNVERIFIED: what the person sees of an A row in the transcript view (`ctrl+o`). The normal screen showed nothing.
- UNVERIFIED: an installed mod. Each test loaded the mod with `--plugin-dir`.
- UNVERIFIED: that a note that waits is also sent after a compaction for which Claude Code makes the summary. In the test with a note that waited, the mod made the summary. T says that such a note is lost only "when both a `/compact` and a restart come while it waits".
- UNVERIFIED: the minimum version of ways C to H. The changelog names no version that added them.

## Findings
- Capabilities for this run. The skill `brain:source-driven-development` loaded. The type file of the mods API for Claude Code 2.1.334 answered a read (named T below). The official docs answered: `curl` fetched nine pages of `code.claude.com/docs` with status 200. The installed Claude Code answered `2.1.334 (Claude Code)`. The command `brain sdd-cache` does not exist in Brain 0.13.0 ("unknown command: sdd-cache"), so no web source has a cache validator. Source: local reads and runs, checked 2026-12-01.
- T is the type file that Claude Code 2.1.334 wrote: `/Users/peterkloss/Dev/ACMElabs/brain-statusline-scratch/session-2/res282/mod/.claude-plugin/types/claude-code/index.d.ts`. Its first line is "Written by Claude Code 2.1.334." The copy that Claude Code wrote into the test mod of this research is identical (`cmp`). Source: T:1, checked 2026-12-01.
- O is the output folder of the tests: `/private/tmp/claude-501/-Users-peterkloss-Dev-ACMElabs-brain/9d9a0591-ec7c-4aba-9a43-100483f1193d/scratchpad/row38/out`. S is its parent folder, with the mod (`mod/hooks/mod.ts`), the harness, the stub and the plans. Source: local folder, checked 2026-12-01.

Method:

- The tests ran 16 sessions of Claude Code 2.1.334 with a throwaway mod `m38`, loaded by `--plugin-dir`: 15 interactive sessions in a pseudo-terminal (the method of RES-270, 160 by 45, fullscreen) and one `-p` session with `stream-json` input. Each session had a new throwaway `CLAUDE_CONFIG_DIR`, a dummy `ANTHROPIC_API_KEY`, no login, and `promptSuggestionEnabled: false`. Source: S/harness/run.ts, S/prun.ts, S/mkcfg.ts, checked 2026-12-01.
- No request went to a model. Each session had `ANTHROPIC_BASE_URL=http://127.0.0.1:38038`, a local stub that listens on the loopback address only. The stub saved each request body and answered with a fixed response. Markers in a typed prompt made it answer with a `Read` or `Agent` tool call, wait, or report a token count. It received 96 `/v1/messages` requests. Source: S/stub.ts, O/stub-log.txt, checked 2026-12-01.
- A timer of the mod (`$.clock.every`, 200 ms) read a control file and made each call, so each call was made outside any event, as a timer or a measurement of a real mod makes it. Two tests made the call inside a `session.measure` hook and inside a `turn.step` hook. Source: S/mod/hooks/mod.ts, checked 2026-12-01.
- The mod passed `claude plugin validate` before each run ("Validation passed with warnings"). Source: O/validate-final.txt, checked 2026-12-01.

The type file:

- `$.session.append` "Appends a row to a conversation of the session: the event `session.append`, the engine's own call for every row it keeps. A row for the model or a notice, of text blocks alone in this release". Signature: `append: (args: SessionAppendArgs) => Promise<SessionAppendResult>`. Source: T:3975-3991, checked 2026-12-01.
- A row of `type: "user"` is "a row the model reads and the person does not see as typed"; `"system"` is "a notice the model never reads". A `user` row "waits for the next request of its loop (on an idle main, the next turn that calls the model) and is stored where that request sends it, never between a call and its result". Source: T:16257-16268, checked 2026-12-01.
- A `user` row "goes out as a reminder under a line naming the plugin". "Right behind tool results it is a system message on a model that takes them, as a `tool.call` context is." "It is folded into the result instead on other models, when sent after a restart, and where managed PostToolUse hooks are set or managed settings have not loaded cleanly". Source: T:16270-16276, checked 2026-12-01.
- "It is never the person's words, even when it quotes them: a reminder to the model and to auto mode's server classifier, a plugin's message to its client classifier. A prompt is `$.prompt.submit`". Source: T:16282-16284, checked 2026-12-01.
- "A waiting row survives a restart once a copy of it is stored, which is when no loop is there to take it." "It is lost with the process while its loop runs, until a request of that loop carries it or the loop ends". "It is lost too on an idle headless session that exits before its next write, and when both a `/compact` and a restart come while it waits". Source: T:16286-16295, checked 2026-12-01.
- `agentId` on `$.session.append` is "The running subagent whose conversation the row joins; absent for main". Source: T:16329-16336, checked 2026-12-01.
- A row can have a `name` (`<plugin>.<word>`) and `data` (at most 100,000 characters). "The terminal draws a named row that has text": `next(e)` "ends in the text's first line, dim". "A `user` row is drawn once it has joined." `claude plugin validate` lists the name. Source: T:16303-16327, checked 2026-12-01.
- `$.prompt.submit` "Submits a prompt: the event `prompt.submit`, the same call the engine makes for a typed prompt; a turn of its own, once the session is idle. With `wait: false` it enters the running turn at that turn's next step." Its origin is `{ kind: 'plugin', name }`, "the name the model reads it under". Source: T:4051-4063, checked 2026-12-01.
- The call form of the event is `submit: (input: PromptSubmitArgs) => Promise<PromptSubmitResult>`, and `$.prompt.submit` is declared as that form (`EventCalls['prompt']['submit']`). Source: T:7229, T:4063, checked 2026-12-01.
- `PromptSubmitArgs` adds `asUser?: true` ("Submit the text as the person's own words, read bare without the \"The <plugin> plugin sent a message\" frame"; "the transcript still names the plugin"), `wait?: boolean` ("`false` lets the prompt enter the running turn of the main conversation, after the tool calls under way"; "It interrupts nothing") and `consent?: string`. Source: T:13738-13792, checked 2026-12-01.
- `PromptSubmitResult` is `{ text, context?, origin? }` or `{ drop: string }`: "The prompt did not enter: a hook's refusal, a settings hook's block beneath, or the engine's own (a Stop stands, a host's limit reached)". Source: T:13923-13959, checked 2026-12-01.
- `context` on `prompt.submit` is "What the model reads beside the prompt and the user never sees, each entry one block after the prompt as typed". "none empty, any length: past 100,000 characters (200,000 together) the model reads a head and path". Source: T:13879-13887, checked 2026-12-01.
- `context` on a `tool.call` result is "What the model reads after the tool's result and the user never sees". "One reminder, as a PostToolUse hook's is". Source: T:20447-20456, checked 2026-12-01.
- A `classic.<Event>` hook can return `additionalContext` ("text handed to the model with the event") for `UserPromptSubmit`, `SessionStart`, `PostToolUse`, `Stop` and others, and `block` ("the event's block, veto or re-prompt") for each event. Source: T:1800-1818, T:1886-1903, checked 2026-12-01.
- `prompt.attachment` "Fires once per message the engine injects for the model on its own (a reminder, a mode transition, a mentioned file), before its row is stored". Source: T:6089-6104, checked 2026-12-01.
- `PromptSectionResult` has `breakPromptCache`: "Sends a changed answer at the next turn, rewriting the cache from the system prompt on and dropping the model's earlier thinking. Left out, it waits for a new thread or a compaction". Source: T:13719-13729, checked 2026-12-01.
- For `prompt.context`: "A block whose name the engine does not route reaches the model in one copy, made when the conversation holds none (first request, after a compaction). While it stands, a later answer adds, changes and takes back none". Source: T:13029-13040, checked 2026-12-01.
- `session.measure` "Fires when the engine measures the session and a unit moved: after each main-thread turn, and when a rate-limit window moves a whole point". Source: T:6687-6698, checked 2026-12-01.
- `turn.step` is "one model request inside a turn, at the moment the engine is about to send it". "The transcript is not on it: `messageCount` says how many messages the request carries, and `$.session.messages()` reads them". Source: T:21589-21597, checked 2026-12-01.
- `lasts: "transcript"` on `$.state.set` "Keeps the value with the conversation: a resume or a fork brings it back, a rewind puts back what stood there, a compaction carries it, `/clear` starts without it." Limits: "At most 100,000 characters a value; 256 values and 400,000 characters a plugin." "The model can read the transcript file with its own tools, this value included". Source: T:18715-18737, checked 2026-12-01.
- `$.store` is "A JSON file of the plugin's own under the user's Claude Code configuration directory, which sessions share". Source: T:4736-4741, checked 2026-12-01.
- `session.start` "Fires once per process for each loaded plugin, before the first prompt, then once per fresh load of one (never `/clear`)". Source: T:6583-6598, checked 2026-12-01.
- A named row read: "a resume reads none that a compaction left behind". Source: T:17446-17454, checked 2026-12-01.
- `$.session.send` addresses "another agent or session". Source: T:3961-3974, checked 2026-12-01.
- T names no call that removes a `user` row that waits: a search for "waiting row", "take back" and "withdraw" finds only `$.ui.cancelNotify`. Source: T:3244, T:16286, checked 2026-12-01.
- The type file of 2.1.330 has `$.session.append` with the same text for a `user` row that waits. It has no `name` on the row. Source: `/Users/peterkloss/Dev/ACMElabs/brain-views-proto/prototypes/views-board-mod/.claude-plugin/types/claude-code/index.d.ts` lines 3497-3508 and 14143-14182, checked 2026-12-01.

The docs and the changelog:

- "it can start a turn by submitting a prompt with `$.prompt.submit({ text })`. Claude reads the text after a sentence that names your mod as the sender. To send it as the user's own words, without that sentence, add `asUser: true`. The call waits until the session is idle and then starts a new turn. It resolves when that turn starts, so don't `await` it in a handler that runs while Claude is working". Source: https://code.claude.com/docs/en/plugins/mods/api.md#start-a-turn-from-a-background-job, checked 2026-12-01.
- After the person stops a turn, "calls that start new work in the session are refused until the user's next input". A refused `$.prompt.submit` "Resolves with `{ drop: '<reason>' }` and queues no prompt"; a prompt still in the queue is dropped. The docs give a retry from a `turn.complete` hook. Source: https://code.claude.com/docs/en/plugins/mods/api.md#calls-and-background-work-after-the-user-interrupts-a-turn, checked 2026-12-01.
- In a `claude -p` run, "turns from your mod's prompts and from subagents it spawns count toward `--max-turns`", and a refused call gives a reason such as `the run reached its --max-turns limit` or `the host has ended its input`. Source: https://code.claude.com/docs/en/plugins/mods/api.md#calls-refused-in-non-interactive-runs, checked 2026-12-01.
- A `prompt.submit` hook can "Add text only Claude reads, after the prompt" with `next({ ...e, context: [...(e.context ?? []), extraText] })`. Source: https://code.claude.com/docs/en/plugins/mods/events.md#rewrite-or-stop-a-prompt, checked 2026-12-01.
- Where the built-in guard loads, "a hook that a user's mod registers on one of these events never runs": `classic.<Event>`, `prompt.compose`, `prompt.section`, `prompt.context`, `prompt.attachment`, `skill.prompt`, `attribution.text`, `telemetry.log`, `session.compact`, `settings.read`, and `session.append` for the doors `attachment`, `hook-context` and `compaction`. Source: https://code.claude.com/docs/en/plugins/mods/admin.md#know-which-hooks-of-a-users-mod-dont-run, checked 2026-12-01.
- The guard loads when "The machine has managed settings or a `managed-mcp.json` file" or "The session runs on `/login` credentials for a Team or Enterprise plan". Source: https://code.claude.com/docs/en/plugins/mods/admin.md#know-what-happens-by-default, checked 2026-12-01.
- The admin docs list calls to look for in the output of `claude plugin validate`, among them "`$.prompt.submit`: Submits a prompt, and can send it as the user's own words". Source: https://code.claude.com/docs/en/plugins/mods/admin.md#decide-whether-to-leave-mods-on, checked 2026-12-01.
- Changelog of 2.1.333: "Added `wait: false` to `$.prompt.submit` for mods: the prompt enters the running turn at its next step instead of waiting for the turn to end"; "Added `lasts: \"transcript\"` to `$.state.set`, so a mod's value comes back on resume and fork, follows a rewind and survives compaction"; "Added `name` and `data` to the rows a mod appends with `$.session.append`, read back with `$.session.messages({ name })`". Source: https://code.claude.com/docs/en/changelog.md (section 2.1.333), checked 2026-12-01.
- Changelog of 2.1.318: "Changed what a mod attaches at `prompt.submit` to stay in the user's turn rather than go out as a system message". Changelog of 2.1.293: "Fixed `claude plugin test` failing for mods that call `$.session.append`". No changelog line names the version that added `$.session.append` or `$.prompt.submit`. Source: https://code.claude.com/docs/en/changelog.md (sections 2.1.318 and 2.1.293), checked 2026-12-01.

Tests of way A (`$.session.append`):

- Idle session (run a1): the call resolved at once with the row (`isMeta: true`) and a `uuid`. No turn started, and the screen did not change in 7 s. The transcript file got a `plugin_note` entry with the text under `heldContent`. Source: O/a1-events.json, O/a1-snap-append-idle-later.txt, S/cfg/a1/projects/, checked 2026-12-01.
- The next prompt of the person (`hello one`) carried the text. The first user message of the request had three blocks: the note, a reminder of Claude Code, and `hello one`. The note block read `<system-reminder>\nNote from the m38 plugin, not from the user:\n<text>\n</system-reminder>`. The two later requests of the session carried the same block again. Source: O/a1-wire-004.json, O/a1-wire-006.json, checked 2026-12-01.
- The mod's own read agreed: `$.session.messages({ as: "api" })` in the `turn.step` hook of that request held the note. Source: O/a1-req-01.json, checked 2026-12-01.
- While a turn ran (run a2): the call came 1.5 s after the first request of a turn with three requests. The second request carried the text as a message with the role `system`, directly behind the tool result: `Note from the m38 plugin, not from the user:\n<text>`. The screen showed nothing of it. Source: O/a2-wire-012.json, O/a2-snap-append-busy.txt, checked 2026-12-01.
- After Esc (run a3): the call was accepted 5 s after the person stopped a turn. The text went with the next prompt of the person. Source: O/a3-events.json, O/a3-wire-043.json, checked 2026-12-01.
- From the `session.measure` hook (run a8): the call came after the turn, and the text went with the next prompt. Source: O/a8-events-*.json, O/a8-wire-025.json, checked 2026-12-01.
- From the `turn.step` hook (run a10): the hook of the second request of a turn read 300,000 tokens from `$.session.usage()` and made the call. That request did not carry the text. The third request of the same turn carried it. `session.measure` came only after the turn. Source: O/a10-events-*.json, O/a10-wire-051.json, O/a10-wire-052.json, checked 2026-12-01.
- A row with a `name` (run a3): nothing showed while it waited. After the next prompt, one line showed under the prompt: the start of the text, cut at the row's end. Source: O/a3-snap-append-named-idle.txt, O/a3-snap-after-named.txt, checked 2026-12-01.
- A text of 120,032 characters went out whole: the block in the request had 120,111 characters. Source: O/a8-wire-027.json, checked 2026-12-01.
- A row of `type: "system"` was stored (`subtype: informational`) and did not show on the normal screen. No request carried it. Source: S/cfg/a3/projects/, O/a3-snap-notice-toast-log.txt, checked 2026-12-01.

Tests of way B (`$.prompt.submit`):

- Idle session (run a1): `session.state` went to `busy` 34 ms after the call, and a turn ran. The request had a new user message: `The m38 plugin sent a message:\n<text>\n\nThis is how Claude Code surfaces a prompt a plugin submits between turns — it starts this turn in the user's place. Address the message above.` The call resolved with `{ text, origin: { kind: "plugin", name: "m38" } }` when the turn started. Source: O/a1-events.json, O/a1-wire-005.json, checked 2026-12-01.
- The screen showed `› Prompt from the m38 plugin`, then the full text behind the prompt mark `❯` in 10 rows, then the answer. Source: O/a1-snap-submit-idle.txt, checked 2026-12-01.
- While a turn ran, default `wait` (run a2): the prompt showed on the screen 2 s after the call, under the running turn. The turn went on for 10.5 s. The mod's turn started 20 ms after `session.state` went to `idle`. Source: O/a2-events.json, O/a2-snap-submit-busy.txt, checked 2026-12-01.
- While a turn ran, `wait: false` (run a2): the call resolved at the next request of the running turn, 2.4 s after the call. That request carried a message with the role `system`: `The m38 plugin sent a message while you were working:\n<text>\n\nThis is how Claude Code surfaces prompts a plugin submits mid-turn — within the running turn, often alongside the next tool result. Address the message above as you continue this turn.` The screen showed the prompt inside the turn. Source: O/a2-wire-021.json, O/a2-snap-submit-nowait-done.txt, checked 2026-12-01.
- `asUser: true` (run a9): the user message was the text alone, 1,519 characters. The screen still showed `› Prompt from the m38 plugin`. Source: O/a9-wire-033.json, O/a9-snap-submit-as-user.txt, checked 2026-12-01.
- With a draft in the prompt box (run a3): the mod's turn ran, and the draft was still in the box after it. Source: O/a3-snap-submit-over-draft.txt, checked 2026-12-01.
- After Esc (run a3): the call resolved at once with `{ drop: "the session was stopped and nobody has sent input since" }`. Nothing showed. Source: O/a3-events.json, checked 2026-12-01.
- The mod's own `prompt.submit` hook logged each prompt of the person and no prompt of the mod. Its `classic.UserPromptSubmit` hook logged both. Source: O/a1-events.json, checked 2026-12-01.

Tests of the hook ways:

- C (run a3): a `prompt.submit` hook added `context` to the prompt `hello with hook context`. The request carried `<system-reminder>\nprompt.submit hook additional context: <text>\n</system-reminder>` in the user message, before the prompt. The screen showed the prompt only. Source: O/a3-wire-043.json, O/a3-snap-stop-block.txt, checked 2026-12-01.
- D (run a3): a `classic.UserPromptSubmit` hook returned `additionalContext`. The request carried a message with the role `system` behind the prompt: `UserPromptSubmit hook additional context: <text>`. Source: O/a3-wire-043.json, checked 2026-12-01.
- E (run a3): a `tool.call` hook added `context` to the result of a `Read` call. The request carried a `system` message behind the tool result: `tool.call hook additional context: <text>`. Source: O/a3-wire-043.json, checked 2026-12-01.
- F (run a3): a `classic.Stop` hook returned `block`. Claude Code added a user message (a reminder, then `Stop hook feedback:\n<text>`) and made one more request in the same turn. The screen showed the two answers and nothing of the text. Source: O/a3-wire-043.json, O/a3-snap-stop-block.txt, checked 2026-12-01.
- G (run a9): `prompt.attachment` came seven times at the first prompt of the session. It did not come at a later prompt, where the hook was armed. No request carried the armed text. Source: O/a9-events-*.json, checked 2026-12-01.
- H (run a9): the `prompt.section` hook saw 29 section names before it was armed. After it was armed, two more turns ran, and Claude Code did not call the hook again. No request carried the text. Source: O/a9-sections.json, O/a9-events-*.json, checked 2026-12-01.
- `$.session.send({ to: { sessionId: <own ID> } })` resolved with `{ isDelivered: false, reason: "no live session on this machine has id …" }`. Source: O/a3-events.json, checked 2026-12-01.
- `$.ui.toast` drew a box at the top right (`m38` and the text). `$.ui.log` drew the line `⏺ m38: <text>` in the conversation. A `turn.complete` hook that returned another `text` drew `⏺ m38: <text>` under the answer. No request carried one of these texts. Source: O/a3-snap-notice-toast-log.txt, O/a9-snap-turn-complete-text.txt, O/a9-wire-043.json, checked 2026-12-01.

Tests of timing and compaction:

- `session.measure` came one time after each turn of the main agent, after `turn.complete`, in each run. No `session.measure` came between the requests of a turn with three requests. Source: O/a2-events.json, O/a10-events-*.json, checked 2026-12-01.
- Run a8: the first response of a turn reported 950,000 input tokens. Claude Code raised `session.compact` with `trigger: "auto"` before the second request of the same turn. The `session.measure` after the turn reported 1,200 tokens. The session had the notice "Auto now compacts near 400k tokens". Source: O/a8-events-*.json, checked 2026-12-01.
- A note that waited went with the first request after `/compact`, as the first block of the user message, before the summary. In this run a `session.compact` hook of the mod made the summary, so no summary request went out. Source: O/a4-wire-052.json, checked 2026-12-01.
- A note that waited was in no request after `/clear`. Source: O/a4-wire-054.json, checked 2026-12-01.
- A note that waited when the process ended went with the first prompt after `claude --continue`, in the same form. Source: O/a6b-wire-073.json, checked 2026-12-01.

Tests of the "already sent" state:

- The test wrote five marks after one turn: a variable of the module, `$.state.set`, `$.state.set` with `lasts: "transcript"`, `$.store.set` with the key `sent:<session ID>`, and a named row. Source: S/mod/hooks/mod.ts, O/a4-marks-1-after-mark.json, checked 2026-12-01.
- The mod declares the two `$.state` values in `types/index.d.ts` (`interface PluginState`), and `claude plugin validate` prints "declares state: m38.sent, m38.sentKept". A first run of the command failed with "m38.sent is not declared: the file at ./types/index.d.ts could not be taken as the types contract", while that file held a line `export {}`; that output was not saved. Source: O/validate-final.txt, S/mod/types/index.d.ts, checked 2026-12-01.
- After `/clear` (run a4): the session ID changed. The module variable was still 1. The two `$.state` values read `{ version: 0 }`. `$.store.get` with the new ID gave nothing, and the old key was still in the file. The named rows were gone. `session.end` came with `reason: "clear"`, and no `session.start` came. Source: O/a4-marks-6-after-clear.json, O/a4-events.json, checked 2026-12-01.
- After `/compact` in the same process (runs a4 and a11): each of the five marks was kept. Source: O/a4-marks-4-after-compact.json, O/a11-marks-2-after-compact.json, checked 2026-12-01.
- After a resume in a new process with `--continue` (run a6b): the session ID was the same. The module variable and the plain `$.state` value were gone. The `$.state` value with `lasts: "transcript"`, the `$.store` key and the named rows were there. Source: O/a6b-marks-4-after-resume.json, checked 2026-12-01.
- After `/compact` and then a resume (run a11b): the `$.state` value with `lasts: "transcript"` and the `$.store` key were there. The named rows were gone. Source: O/a11b-marks-4-after-resume.json, checked 2026-12-01.
- After a reload of the mod (run a5; the harness added a comment line to the mod's file; no turn ran in this session): the screen showed `m38: reloaded (15 hooks: …)`. `session.start` ran in the new copy. The module variable was 0. The two `$.state` values, the `$.store` key and the named row were kept. Source: O/a5-marks-3-after-reload.json, O/a5-snap-end.txt, checked 2026-12-01.
- The `$.store` file of the test mod is `<config folder>/plugins/store/m38_inline-<hash>.json`. Source: S/cfg/a4/plugins/store/, checked 2026-12-01.

Tests of the other kinds of session:

- `-p` session (run p1): `session.start` had `surface: null` and `isInteractive: false`. An A row from before the first message went with that message. B started a turn; the output stream had the rows of that turn (`assistant`, `result`, `command_lifecycle`) and no row with the mod's text. An A row from after the last turn was in no request. Source: O/p1-events-*.json, O/p1-wire-077.json, O/p1-stdout.jsonl, checked 2026-12-01.
- Sub-agent (run a7): the stub made the main agent call the `Agent` tool; the sub-agent ran in the background for 10 s. An A call with no `agentId` was in no request of the sub-agent, and went with the next request of the main agent. An A call with the `agentId` of the sub-agent went with the next request of the sub-agent only. B with `wait: false` started a turn of the main agent. `turn.start`, `turn.step`, `tool.call` and `session.append` carried the `agentId` for the sub-agent; `session.measure` had none. Source: O/a7-wire-013.json, O/a7-wire-014.json, O/a7-events-*.json, checked 2026-12-01.

Side effects:

- No file changed in `~/.claude`, `~/.claude.json` or the scratch folder `brain-statusline-scratch`. The only file that this research wrote in the repo is this record. Source: local runs, checked 2026-12-01.
- Each session made start requests to Anthropic with the dummy key, and the service refused them with 401 ("[Bootstrap] Fetch failed: 401"). No `/v1/messages` request left the machine. Source: O/a1-debug.log, O/stub-log.txt, checked 2026-12-01.
- Two dialogs opened that the plans did not expect. In run a5 the notice "Autocompact now defaults to 400k tokens" held the typed prompts; the harness then closed it with Esc in each later run. In the first run of a7 a notice about auto mode and the local address held the `Agent` call; no key went to it, and the run was made again with `--permission-mode default`. Source: O/a5-snap-start.txt, O/a7-first/, checked 2026-12-01.

## Follow-ups
- How far below the start of auto-compact must the last level of the context pill be, so that the main agent reads the message before a compaction? In run a8 an auto-compact came inside a turn, before the mod got a measurement.
- What does a real model do with the note of way A and with the prompt of way B? One session with a model response settles it. The test rules of this research did not allow it.

## Next action
None.
