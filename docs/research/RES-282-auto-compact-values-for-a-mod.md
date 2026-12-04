---
id: RES-282
status: resolved # in-progress | resolved
kind: research
from: IDEA-022#29
date: 2026-12-01
outcome: answered
---
# RES-282: The auto-compact values that a mod gets

## Question
Which values does the mods API give a mod for the start of auto-compact (`autoCompactThreshold`, `isAutoCompactEnabled`, `rawMaxTokens`, `autocompactSource`, and `window`, `tokens`, `percent`, `maxTokens`) in a session with each window case, and does a change show at once?

## Answer
Sufficient answer: five parts. (1) For each window case, the exact values that `$.session.usage()` and `$.session.usage({ breakdown })` give a mod for each breakdown kind of the type file, observed in a real session of Claude Code with a throwaway mod, with the session kind (interactive in a pseudo-terminal, or `-p`). The cases are: (a) a model with a 1M window and the default auto-compact; (b) the same with the full window (`/autocompact 1M` or the setting); (c) a model with a 200K window; (d) auto-compact off; (e) a custom window. (2) Whether the values are present before the first model turn. (3) How the mod learns of a change, and the cost of the breakdown call in milliseconds. (4) What the type file and the docs say about each field, quoted, and the minimum Claude Code version of `autoCompactThreshold` if a source names it. (5) Contrary evidence and what stays unknown, each marked UNVERIFIED.

The work is complete. Each of the five parts has an answer. 44 test sessions ran on Claude Code 2.1.334: 16 interactive sessions and 28 `-p` sessions. This record does not choose a rule.

Short answer:

- A mod gets `autoCompactThreshold` from `$.session.usage({ breakdown: 'summary' })` in the two session kinds. The value is present before the first model turn. The call takes about 2 ms.
- In each run with auto-compact on, `autoCompactThreshold` is `rawMaxTokens` less 33,000. With auto-compact off, the field is absent and `isAutoCompactEnabled` is false.
- A window that the person sets shows at once: with `/autocompact`, the `/config` menu, the flag, the variable, or a setting that is there at the start. A 200K window and a model change show at once too.
- A change of `autoCompactWindow` in the settings file while the session runs did not show in 8 s.
- One case does not show at once: the `auto` default of 400K. Before the first turn of a session the mod gets 1,000,000 and 967,000, while `/autocompact` and `/context` already say "auto (400k tokens)". At the first turn the mod gets 400,000 and 367,000, and they stay.
- So a mod can rely on the value from the first turn. It cannot rely on it before the first turn in a session on `auto`. Before the first response the mod also has no `tokens`, so the context pill has no fill to compare then.
- No one event tells of each change. The mod must hear five events (`command.run`, `config.set`, `classic.ConfigChange`, `classic.PostModelSwitch`, `session.measure`), or read on a timer. A `ui.render` hook does not run again when only this value changes.
- RES-281 read the two figures of RES-272 as a difference of the session kind. That reading is not correct. The difference is before and after the first turn.

In this record, `C` is `autoCompactThreshold`.

Part 1: the values for each window case.

`tokens` and `percent` are absent in each row, because no session got a model response. `maxTokens` is the same number as `rawMaxTokens` in each dump. "tty" is an interactive session in a pseudo-terminal. "-p" is a `claude -p` session.

| Case | How the session got it | Kind | `window` | `rawMaxTokens` | `autoCompactThreshold` | `isAutoCompactEnabled` | `autocompactSource` |
|---|---|---|---|---|---|---|---|
| (a) 1M model, default, before the first turn | no setting; Haiku 5.5, Sonnet 5.5, Opus 5.5, Fable 5.2 | tty, -p | 1000000 | 1000000 | 967000 | true | `model-default` |
| (a) 1M model, default, from the first turn | no setting; Haiku 5.5, then Sonnet 5.5 | tty, -p | 1000000 | 400000 | 367000 | true | `experiment` |
| (b) full window | `/autocompact 1M` | tty | 1000000 | 1000000 | 967000 | true | `settings` |
| (b) full window | `--autocompact 1M`; `autoCompactWindow: 1000000`; `modelSettings` for the model | -p | 1000000 | 1000000 | 967000 | true | `settings` |
| (c) 200K window | `CLAUDE_CODE_DISABLE_1M_CONTEXT=1` on Haiku 5.5 | tty, -p | 200000 | 200000 | 167000 | true | `model-default` |
| (c) 200K window | `--model claude-opus-4-6` | tty, -p | 200000 | 200000 | 167000 | true | `model-default` |
| (c) 200K window | `--model claude-haiku-4-5` | -p | 200000 | 200000 | 167000 | true | `auto` |
| (d) off | `/config` row "Auto-compact"; `$.config.set`; a change of the settings file | tty | 1000000 | 1000000 | absent | false | `auto` |
| (d) off | `DISABLE_AUTO_COMPACT=1`; `autoCompactEnabled: false` | -p | 1000000 | 1000000 | absent | false | `auto` |
| (e) custom 500K | `/autocompact 500k`; `/config` row "Auto-compact window" | tty | 1000000 | 500000 | 467000 | true | `settings` |
| (e) custom 200K | the slider of `/autocompact` | tty | 1000000 | 200000 | 167000 | true | `settings` |
| (e) custom 600K, 100K | `--autocompact 600k`, `--autocompact 100k` | -p | 1000000 | 600000, 100000 | 567000, 67000 | true | `settings` |
| (e) custom 300K | `autoCompactWindow: 300000` at the start | -p | 1000000 | 300000 | 267000 | true | `settings` |
| (e) custom 250K, 400K | `CLAUDE_CODE_AUTO_COMPACT_WINDOW` | -p | 1000000 | 250000, 400000 | 217000, 367000 | true | `env` |
| (e) custom 150K on a 200K window | `/autocompact 150k`, `--autocompact 150k` | tty, -p | 200000 | 150000 | 117000 | true | `settings` |
| (e) custom 500K on a 200K window | `/autocompact 500k` | tty | 200000 | 200000 | 167000 | true | `settings` |

More cases:

- Opus 4.6 with `[1m]` (`-p`): `window` 1000000, `rawMaxTokens` 1000000, `C` 967000, source `auto`.
- A model ID that Claude Code does not recognize (`-p`): 1000000, 1000000, 967000, source `unknown-model`. `modelLabel` is absent.
- Off with `autoCompactWindow: 300000` (`-p`): `rawMaxTokens` stays 1000000, and `C` is absent.
- `CLAUDE_AUTOCOMPACT_PCT_OVERRIDE=50` (`-p`): the values do not change. Alone: 1000000 and 967000. With a 400K window from the variable: 400000 and 367000.
- A session with no network (a dead proxy, tty): 1000000, 967000 and `model-default`, also after a turn. `/autocompact` says "1m tokens (default for this model)" there.

The breakdown kinds:

- The type file names two kinds: `summary` and `full`.
- `full` gave the same eight values as `summary` in the same session. It took 314 ms and 425 ms. Each call sent 34 token-count requests, and the API refused each one because of the dummy key.
- The plain call `$.session.usage()` gives no breakdown. Its answer was `{ startedAt, context: { window }, rateLimits: [], cost: { usd: 0 } }` in each run.
- The breakdown is absent while the session ends: the last read gave `context: { window: 1000000 }` only.

Other fields of the breakdown:

- `percentage` is `totalTokens` over `rawMaxTokens`. `totalTokens` is an estimate, and it is present before the first turn: about 24,000 in a tty session and about 3,100 in a `-p` session with no tools.
- The breakdown has a row `autocompact_buffer` with 33,000 tokens when auto-compact is on. It has a row `compact_buffer` with 3,000 tokens when auto-compact is off. Haiku 4.5 and Opus 4.6 with `[1m]` had no buffer row.
- The grid has 20 columns for a window of 1,000,000 and 10 columns for a smaller window.
- The statusline JSON gave `context_window_size` 1000000 or 200000, the same as `window`. It did not change with the auto-compact window.

Part 2: before the first model turn.

- The values are present at `session.start`, and in the first `ui.render` of the `StatusLine` site, in the two session kinds.
- For a session on `auto`, the values before the first turn are the model's own default, not the `auto` window. On a 1M model the mod gets 1000000 and 967000.
- In one session, `/context` printed "24k / 400k (6%)", and 0.13 s later the mod got `rawMaxTokens: 1000000`.
- At the first turn the session settles the window. In the tty sessions the read in the `turn.start` hook still gave 1000000, and the read in the first `turn.step` hook, 10 ms to 20 ms later, gave 400000, 367000 and `experiment`. In the `-p` session the read in the `turn.start` hook already gave 400000.
- This is the same when the mod answers the turn and when the request goes to the API and fails.
- The settled value stays: after `/model sonnet`, after `/clear`, and after `/autocompact 1M` then `/autocompact auto`.

Part 3: how the mod learns of a change.

| Change | Event that the mod hears | When a read has the new value |
|---|---|---|
| `/autocompact <size>` typed | `command.run` with `command: "autocompact"` and the size in `args` | When `next(e)` returns: 20 ms to 50 ms after Enter |
| The slider of `/autocompact` | `command.run` with `args: ""`, which ends when the person presses Enter | When `next(e)` returns |
| `/config` row "Auto-compact window" | `config.set` with `key: "autoCompactWindow"`, `value: "500000"` (a text), `previous: "auto"` | In the next read, at most 120 ms later |
| `/config` row "Auto-compact" | `config.set` with `key: "autoCompact"`, `value: false`, `previous: true` | 30 ms later |
| A settings file changed from outside | `classic.ConfigChange` with `source: "user_settings"`, 1.0 s after the write | `autoCompactEnabled`: 0.25 s after the event. `autoCompactWindow`: not in 8 s, before the first turn |
| `/model sonnet` | `classic.PostModelSwitch`, and `config.set` with `key: "model"` | In the next read, at most 0.25 s later |
| The first turn on `auto` | no event of its own; `session.measure` comes after the turn | In the `session.measure` hook |
| `/clear` | `classic.SessionEnd` and `classic.SessionStart` | The value did not change |

- `session.measure` came one time, after the first turn, with `changed: ["context", "cost"]`. It did not come after a command, a setting change or a model change.
- A typed `/autocompact` raised no `config.set` and no `classic.ConfigChange`.
- `$.config.list()` has no row for the auto-compact window (42 rows). It has `autoCompact` and `idleCompaction`.
- A `ui.render` hook at the `StatusLine` site that reads the breakdown does not run again for this value. It ran again only when a prop changed. `isWorking` changes at the start and at the end of each command and each turn, so the hook ran after a typed `/autocompact`.
- With no prop change, the hook did not run: 6.5 s after a change of the settings file, and 20 s while the `/config` menu was open.
- So the mod needs `$.ui.invalidate('ui.render')` from the hooks of the table, or a timer.
- The cost of the `summary` call: a median of 2.3 ms in a tty session (1,180 calls, 12.3 ms at most) and 1.5 ms in a `-p` session (1,100 calls, 6.8 ms at most). The first call of a session took 3.9 ms to 8.1 ms (tty) and 8.1 ms to 19.1 ms (`-p`).
- The cost of the plain call: 0.12 ms on average.
- A timer of 250 ms with one `summary` call ran 2,327 ticks in the tty sessions: 5.9 ms for each tick on average, 36.2 ms at most, and no error.

Part 4: what the type file and the docs say.

- `autoCompactThreshold?: number`: "The token count at which auto-compaction runs; absent when it is off."
- `isAutoCompactEnabled: boolean`: "Whether auto-compaction is on for the session."
- `rawMaxTokens: number`: "The window measured against, in tokens: the model's limit, or a smaller compaction window (`autocompactSource` says which)."
- `maxTokens: number`: "The window measured against, the same figure as `rawMaxTokens`."
- `autocompactSource`: "How that window was settled (ContextWindowSource)". Its values: "`auto` is the model's own limit; the rest name a compaction window by who set it: the `CLAUDE_CODE_AUTO_COMPACT_WINDOW` variable, the settings, the account, an experiment, the model's default, or an unrecognised model's."
- `window`: "The context window of the session's model, in tokens (the status line's `context_window_size`)."
- `tokens` and `percent`: "the last API response's input side against the model's window, absent until the first response of the live window: a fresh session, or one just compacted, until its next response."
- `breakdown`: "present only when the call passed `breakdown`, and only with a session bound. It measures against the compaction window (`rawMaxTokens`), which may be smaller than `window`".
- The kinds: "`full` sends one token-count request per tool and memory file, as /context does; `summary` estimates locally and sends none."
- `session.measure`: "compare them with your own threshold here, call the op for the breakdown."
- The docs do not name the four fields. The mods API page says only: "`usage()` returns context window use and plan limits." The reference page sends the reader to "the type declarations on GitHub".
- No source names a minimum version of `autoCompactThreshold`. The changelog does not name the breakdown.
- The public type file has the field first in the file that Claude Code 2.1.271 wrote (commit of 2026-09-13). The file before it, of 2.1.269, has `usage: () => Promise<SessionUsage>` with no `breakdown` argument.
- The 400K default itself is of Claude Code 2.1.334 (RES-281).

Part 5: contrary evidence and what stays unknown.

- Contrary: the type file says that the breakdown is "as /context breaks it down". Before the first turn of a session on `auto`, the two differ: 400K in `/context`, 1,000,000 for the mod.
- Contrary to RES-281: the figures `maxTokens: 1000000` and `maxTokens: 400000` of RES-272 are not a difference of the session kind. In run 7 of RES-272, each dump before the failed model request has 1000000, and each dump after it has 400000.
- Contrary: `CLAUDE_AUTOCOMPACT_PCT_OVERRIDE=50` did not change `C`. The docs say that it sets "the percentage (1-100) of the auto-compact window at which auto-compaction triggers". UNVERIFIED: that auto-compact starts at `C` when this variable is set.
- Contrary: the word `auto` of `autocompactSource` is not the `auto` of `/autocompact`. A session on the `auto` setting has `model-default` or `experiment`. The source `auto` came with auto-compact off, with Haiku 4.5 and with Opus 4.6 `[1m]`.
- Contrary: the `--autocompact` flag has the source `settings`, the same as a saved setting.
- UNVERIFIED: the values on Peter's login. The test sessions had a dummy key and no account. The type file names two sources that Anthropic controls: `experiment` and `clientdata` ("the account"). So another account can get another window.
- One dump of RES-272 from Peter's login, after a real turn with 286,166 input tokens, has `maxTokens: 604046`. This fits the docs case "Raised for that conversation". UNVERIFIED: `C` in that case. If the rule of 33,000 holds, it is 571,046.
- UNVERIFIED: `tokens` and `percent` beside the breakdown after a real response. A turn that the mod answers gives no `tokens`.
- UNVERIFIED: the values after an auto-compaction, after `/compact`, and in a resumed conversation. The docs say that a resumed conversation past 400K gets "1M until the conversation compacts".
- UNVERIFIED: that a session takes an `autoCompactWindow` from a changed settings file at its next turn.
- UNVERIFIED: the values and the time of a `full` breakdown with a login.
- UNVERIFIED: why a session with no network gets the 1M default.
- UNVERIFIED: that the cached flag `tengu_glimmering_blanket` is the source of the 400K window. It holds 400000 for 13 model IDs, and the name of the source `experiment` fits a flag.
- UNVERIFIED: the classic renderer, the Desktop app and VS Code. Each tty session was fullscreen.
- Only Claude Code 2.1.334 is tested. The docs say that Anthropic "can set a different window" for a later model.

What the evidence supports for IDEA-022#10 (Peter decides):

- A rule that uses `C` can read it in a `session.measure` hook. The value is settled there. In RES-272 the same event carried `tokens` after a real response.
- Before the first response the mod has no `tokens`. A rule needs an answer for that time: `C` is not yet the right one on `auto`.
- `C` is always 33,000 below the auto-compact window. A share of `C` gives these token counts:

| Session | `C` | 70% of `C` | 90% of `C` |
|---|---|---|---|
| 200K window | 167000 | 116900 | 150300 |
| 1M window on `auto`, from the first turn | 367000 | 256900 | 330300 |
| 1M window with the full window | 967000 | 676900 | 870300 |
| Custom window of 500K | 467000 | 326900 | 420300 |

- The rule needs a branch for `C` absent (auto-compact off). `rawMaxTokens` is then the model's window.
- `autocompactSource` tells the mod if the person set the window (`settings`, `env`) or if Claude Code did.

## Findings

Capability check:

- The Skill tool loaded `brain:source-driven-development`. Its source hierarchy, retrieval safety and citation rules are applied. Source: /Users/peterkloss/.claude/plugins/cache/acmelabs/brain/0.13.0/skills/source-driven-development/SKILL.md:1, checked 2026-12-01.
- The file read tool answered: the type file names its writer in line 1, "Written by Claude Code 2.1.334". Source: /Users/peterkloss/Dev/ACMElabs/brain-statusline-scratch/res-inputs/mod/.claude-plugin/types/claude-code/index.d.ts:1, checked 2026-12-01.
- A live fetch answered with HTTP 200 for each docs page that this record cites, with `last-modified: Wed, 02 Dec 2026 00:44:52 GMT` for the mods pages. Source: https://code.claude.com/docs/en/plugins/mods/api.md, checked 2026-12-01.
- Brain 0.13.0 has no `sdd-cache` command ("unknown command: sdd-cache"). The validators in this record are the `last-modified` headers of the fetch. Source: /Users/peterkloss/.claude/plugins/cache/acmelabs/brain/0.13.0/scripts/brain.ts:1, checked 2026-12-01.
- The installed Claude Code is 2.1.334, and each session reported that version (`$.session.version()`: `builtAt: "2026-12-01T17:13:32Z"`). Source: O/look-first-dump-start.json, checked 2026-12-01.

In the lines below, `T` is the type file of Claude Code 2.1.334: /Users/peterkloss/Dev/ACMElabs/brain-statusline-scratch/res-inputs/mod/.claude-plugin/types/claude-code/index.d.ts

`O` is the output folder of the test: /private/tmp/claude-501/-Users-peterkloss-Dev-ACMElabs-brain/2ac43589-2754-425f-b09a-0e90d79651bd/scratchpad/res282/out

`R` is the output folder of RES-272: /Users/peterkloss/Dev/ACMElabs/brain-statusline-scratch/res-inputs/out

What the type file says:

- The breakdown has two kinds: "`full` with the token-count API per category, `summary` from the last response's usage and local estimates". Source: T:2743, checked 2026-12-01.
- `ContextWindowSource` is `'env' | 'settings' | 'clientdata' | 'experiment' | 'model-default' | 'unknown-model' | 'auto'`. "`auto` is the model's own limit; the rest name a compaction window by who set it: the `CLAUDE_CODE_AUTO_COMPACT_WINDOW` variable, the settings, the account, an experiment, the model's default, or an unrecognised model's". Source: T:3037, checked 2026-12-01.
- "The plain call costs nothing; `"full"` counts each category with the token-count API as /context does, `"summary"` estimates locally, and `context.breakdown` comes back in the SDK's `get_context_usage` shape". Source: T:3802, checked 2026-12-01.
- `totalTokens`: "Tokens in use, unclamped: past `rawMaxTokens` when over the window." `maxTokens`: "The window measured against, the same figure as `rawMaxTokens`". Source: T:16689, checked 2026-12-01.
- `rawMaxTokens`: "The window measured against, in tokens: the model's limit, or a smaller compaction window (`autocompactSource` says which)". Source: T:16697, checked 2026-12-01.
- `autocompactSource`: "How that window was settled (ContextWindowSource); the SDK's reply carries it under this name too, outside its typed schema". Source: T:16702, checked 2026-12-01.
- `percentage`: "`totalTokens` over `rawMaxTokens` as a whole percentage, 0 to 100 and past it when over". Source: T:16707, checked 2026-12-01.
- `autoCompactThreshold?: number`: "The token count at which auto-compaction runs; absent when it is off". Source: T:16742, checked 2026-12-01.
- `isAutoCompactEnabled: boolean`: "Whether auto-compaction is on for the session". Source: T:16746, checked 2026-12-01.
- `tokens` and `percent` are "the last API response's input side against the model's window, absent until the first response of the live window: a fresh session, or one just compacted, until its next response". Source: T:16795, checked 2026-12-01.
- `window`: "The context window of the session's model, in tokens (the status line's `context_window_size`)". Source: T:16805, checked 2026-12-01.
- `breakdown` is "present only when the call passed `breakdown`, and only with a session bound. It measures against the compaction window (`rawMaxTokens`), which may be smaller than `window`, and estimates every category, so its `totalTokens` need not equal `tokens`". Source: T:16815, checked 2026-12-01.
- The `breakdown` argument: "`full` sends one token-count request per tool and memory file, as /context does; `summary` estimates locally and sends none". Source: T:18096, checked 2026-12-01.
- `session.measure` "Fires when the engine measures the session and a unit moved: after each main-thread turn, and when a rate-limit window moves a whole point." Its input "Never carries `breakdown`": "compare them with your own threshold here, call the op for the breakdown". Source: T:6688, checked 2026-12-01.
- A `ui.render` hook fires "once per input value (props, viewport width), plugin load or `$.ui.invalidate("ui.render")`", and "on a write of `$.state` it read while drawn". A read of `$.session.usage` is not in this list. Source: T:5753, checked 2026-12-01.
- `config.set` "Fires when a `/config` row is about to change, from the menu or a plugin's `$.config.set`". Source: T:6211, checked 2026-12-01.
- For `turn.step`: "An answer without `next` sends no request". Source: T:6785, checked 2026-12-01.

What the docs say:

- The mods API page names the call in one table row: "[`usage()`] returns context window use and plan limits." It names none of `autoCompactThreshold`, `isAutoCompactEnabled`, `rawMaxTokens` and `autocompactSource`. Source: https://code.claude.com/docs/en/plugins/mods/api.md, checked 2026-12-01, last-modified: Wed, 02 Dec 2026 00:44:52 GMT
- The reference page says: "The type declarations on GitHub document the events, mods API methods, and props a mod can use". Source: https://code.claude.com/docs/en/plugins/mods/reference.md, checked 2026-12-01.
- A search for the four field names finds nothing in the mods pages `api.md`, `reference.md` and `events.md`, in `model-config.md`, `settings-reference.md`, `env-vars.md`, `statusline.md`, `commands.md`, `cli-reference.md` and in the changelog. Source: https://code.claude.com/docs/en/changelog.md, checked 2026-12-01.
- The docs index has two entries for auto-compact: "Model configuration" ("Configure which model Claude Code uses, effort levels, extended context, and the auto-compact window") and "Troubleshooting". Source: https://code.claude.com/docs/llms.txt, checked 2026-12-01.
- "By default, your session uses `auto`, an auto-compact window that Anthropic tunes per model for the best cost and performance." "On `auto` at 400K, compaction runs at about 367K tokens." With `/autocompact 1M`, "compaction runs at about 967K tokens". Source: https://code.claude.com/docs/en/model-config.md#compaction-near-400k-on-a-1m-model, checked 2026-12-01, last-modified: Wed, 02 Dec 2026 00:44:55 GMT
- "To check your session's auto-compact window, run `/autocompact` with no value. In a resumed conversation, wait for a reply from Claude first". Source: https://code.claude.com/docs/en/model-config.md#compaction-near-400k-on-a-1m-model, checked 2026-12-01.
- A window from the command and the flag is "100K tokens or more", and "Whichever way you set the window, Claude Code caps it at the model's context window". Source: https://code.claude.com/docs/en/model-config.md#set-the-auto-compact-window, checked 2026-12-01.
- A session can run past 400K on `auto`: with "more than about 180K tokens of system prompt, tools, and instruction files with each request" the window is "Raised for that conversation", and a resumed conversation past 400K gets "1M until the conversation compacts". Source: https://code.claude.com/docs/en/model-config.md#sessions-that-run-past-400k-on-auto, checked 2026-12-01.
- `autoCompactEnabled` "Appears in `/config` as **Auto-compact**". `DISABLE_AUTO_COMPACT` "turns auto-compact off for one session; whichever of the two turns it off, the other can't turn it back on". Source: https://code.claude.com/docs/en/settings-reference.md#autocompactenabled, checked 2026-12-01.
- `CLAUDE_AUTOCOMPACT_PCT_OVERRIDE` sets "the percentage (1-100) of the auto-compact window at which auto-compaction triggers". "On native 1M models outside cloud sessions, it makes the default window 1M". Source: https://code.claude.com/docs/en/env-vars.md, checked 2026-12-01.
- The changelog of 2.1.334 has: "Added an Auto-compact window row to `/config` to see and change the size that `/autocompact` sets", and "Changed auto-compact's per-model auto setting to near 400K on most current 1M models, `-p` and SDK runs too (rolling out; on now with third-party providers or telemetry off)". Source: https://code.claude.com/docs/en/changelog.md, checked 2026-12-01.
- An older changelog entry names a built-in auto-compact window and one of the server: "Fixed the first request in a fresh environment or after a model switch using the built-in output limit and auto-compact window, not the server's; that request may now wait up to 1.5 seconds". Source: https://code.claude.com/docs/en/changelog.md, checked 2026-12-01.
- The docs say of a `turn.step` hook that it can "answer without calling the model". Source: https://code.claude.com/docs/en/plugins/mods/events.md#follow-a-turn, checked 2026-12-01.

The first version of the field:

- The public type file of today has `autoCompactThreshold` with the same text as `T`. Source: https://raw.githubusercontent.com/anthropics/claude-code/main/mods/types/claude-code.d.ts, checked 2026-12-01.
- A binary search over the 201 commits of that file finds the field first in commit `6434626b` of 2026-09-13. Line 1 of that file is "Written by Claude Code 2.1.271". Source: https://raw.githubusercontent.com/anthropics/claude-code/6434626b1776d626b1a71ccd6421e57ee431ac13/mods/types/claude-code.d.ts, checked 2026-12-01.
- The commit before it, `50f8bb0b` of 2026-09-12, has a file "Written by Claude Code 2.1.269" with `usage: () => Promise<SessionUsage>` and no `breakdown`. The search assumes that the field did not leave the file and come back. Source: https://raw.githubusercontent.com/anthropics/claude-code/50f8bb0b7cfa9a8db1f21733638293d806c60fd1/mods/types/claude-code.d.ts, checked 2026-12-01.
- The changelog entries of 2.1.270 (12 September 2026) and 2.1.271 (14 September 2026) do not name the breakdown. Source: https://code.claude.com/docs/en/changelog.md, checked 2026-12-01.

The method of the test:

- A throwaway mod (`acv`) read `$.session.usage()` and `$.session.usage({ breakdown: 'summary' })` at `session.start`, at each `/acv <name>` command and on a timer of 250 ms. It logged each event that it heard and each `ui.render` of the `StatusLine` site. It passed `claude plugin validate` before each run. Source: /private/tmp/claude-501/-Users-peterkloss-Dev-ACMElabs-brain/2ac43589-2754-425f-b09a-0e90d79651bd/scratchpad/res282/mod/hooks/mod.tsx:1, checked 2026-12-01.
- The interactive sessions used the pseudo-terminal method of RES-270 (`Bun.spawn` with `terminal`, `@xterm/headless` 5.5.0), 160 by 45, fullscreen. The `-p` sessions got their input as `stream-json`. Each session had a new throwaway `CLAUDE_CONFIG_DIR`, a dummy `ANTHROPIC_API_KEY` and no login. Source: /private/tmp/claude-501/-Users-peterkloss-Dev-ACMElabs-brain/2ac43589-2754-425f-b09a-0e90d79651bd/scratchpad/res282/harness/run.ts:1, checked 2026-12-01.
- Each config folder but three was "warm": it had the feature flags that the first session cached. The cached flag `tengu_glimmering_blanket` holds `windows` with 400000 for 13 model IDs of the Opus, Sonnet, Haiku, Fable and Mythos models. Source: /private/tmp/claude-501/-Users-peterkloss-Dev-ACMElabs-brain/2ac43589-2754-425f-b09a-0e90d79651bd/scratchpad/res282/cfg-warm.claude.json, checked 2026-12-01.
- Each `-p` session but run q1 reported `num_turns: 0` and `total_cost_usd: 0`. Each one reported `apiKeySource: "ANTHROPIC_API_KEY"`. Source: O/p1-stdout.jsonl, checked 2026-12-01.
- For the first turn test, the mod answered each `turn.step` itself and did not call `next`. The debug log has, for each of the four turns: "acv (user) answered turn.step without next()" and "turn.step: a hook answered without the request". Source: O/n3-debug.log:503, checked 2026-12-01.
- A session with a dead proxy (`HTTPS_PROXY=http://127.0.0.1:9`) proved the method first: each request of Claude Code failed with `ECONNREFUSED`, the mod answered the turn, and the log has no API request line. Source: O/n2-debug.log:505, checked 2026-12-01.
- For the second turn test, the team lead allowed one prompt (`hi`) in each of two sessions with the dummy key: run q1 (`-p`) and run q2 (tty). The mod passed the request on. Before each prompt the harness checked that the session had the API key and no login. `promptSuggestionEnabled` was false. Source: /private/tmp/claude-501/-Users-peterkloss-Dev-ACMElabs-brain/2ac43589-2754-425f-b09a-0e90d79651bd/scratchpad/res282/plan-q2.json, checked 2026-12-01.
- In run q1 the one request (`/v1/messages`, source `sdk`) got "401 ... invalid x-api-key". The result was "Invalid API key · Fix external API key" with `num_turns: 1` and `total_cost_usd: 0`. The log has no other API request line. Source: O/q1-debug.log:346, checked 2026-12-01.
- In run q2 the one request (`/v1/messages`, source `repl_main_thread`) got "401 ... invalid x-api-key". The screen showed "Invalid API key · Fix external API key", and `session.measure` carried `cost: { usd: 0 }`. The log has no other API request line. Source: O/q2-debug.log:511, checked 2026-12-01.

What a run showed, case (a):

- In a tty session on Haiku 5.5 with no setting, before a turn: `context: { window: 1000000 }`, and in the breakdown `maxTokens: 1000000`, `rawMaxTokens: 1000000`, `autocompactSource: "model-default"`, `autoCompactThreshold: 967000`, `isAutoCompactEnabled: true`, `apiUsage: null`. Source: O/i1-dump-cmd-a.json, checked 2026-12-01.
- The same values came in the first session of a new config folder, and at `session.start`. Source: O/look-first-dump-start.json, checked 2026-12-01.
- The same values came in a `-p` session, while `/autocompact` there answered "Auto-compact window for Haiku 5.5: auto (400k tokens)". Source: O/p1-stdout.jsonl, checked 2026-12-01.
- The same values came in `-p` sessions on Sonnet 5.5, Opus 5.5 and Fable 5.2, each with "auto (400k tokens)" from `/autocompact`. Source: O/p-fable-dump-cmd-a.json, checked 2026-12-01.
- The same values came with `DISABLE_TELEMETRY=1`, in a warm and in a new config folder, and with `--autocompact auto`. Source: O/p-notel-cold-dump-cmd-a.json, checked 2026-12-01.
- The dialog of `/autocompact` showed "Current setting for Haiku 5.5: auto (400k tokens)" in the session whose breakdown gave 1000000. Source: O/i1-snap-autocompact-dialog.txt, checked 2026-12-01.
- `/context` printed "**Tokens:** 24k / 400k (6%)" and "Auto-compact window: auto (400k tokens)". The read of the mod 0.13 s later gave `rawMaxTokens: 1000000` and `source: "model-default"`. Source: O/i2-events.json, checked 2026-12-01.
- At the first turn, the read in the `turn.start` hook gave 1000000 and 967000. The read in the `turn.step` hook, 10 ms later, gave `maxTokens: 400000`, `rawMaxTokens: 400000`, `autoCompactThreshold: 367000` and `source: "experiment"`. Source: O/n3-events.json, checked 2026-12-01.
- The debug log has "autocompact: tokens=[REDACTED] level=ok effectiveWindow=380000" at the start of that turn. Source: O/n3-debug.log:488, checked 2026-12-01.
- `session.measure` came 50 ms after `turn.start`, with `context: { window: 1000000 }` and `changed: ["context", "cost"]`. The read in its hook gave 400000 and 367000. Source: O/n3-events.json, checked 2026-12-01.
- With a request that went to the API and failed, the tty session gave the same: 1000000 and 967000 in the `turn.start` hook, and 400000, 367000 and `experiment` in the `turn.step` hook 20 ms later, in the `session.measure` hook and in the dump after the turn. The result of the step had `stopReason: null` and `usage: null`. Source: O/q2-events.json, checked 2026-12-01.
- In the `-p` session with a failed request, the read in the `turn.start` hook already gave 400000, 367000 and `experiment`. The dump after the turn gave the same, and `/autocompact` answered "auto (400k tokens)". `session.measure` came 0.2 s after `turn.start` with `changed: ["context", "cost"]`. Source: O/q1-events.json, checked 2026-12-01.
- After the turn that the mod answered: `window: 1000000`, `rawMaxTokens: 400000`, `autoCompactThreshold: 367000`, `autocompactSource: "experiment"`, `percentage: 7`, a grid of 10 columns, and no `tokens`. Source: O/n3-dump-cmd-b.json, checked 2026-12-01.
- The values stayed after `/model sonnet` with no new turn, after a second turn, and after `/clear`. After `/autocompact 1M` they were 1000000, 967000 and `settings`. After `/autocompact auto` they were 400000, 367000 and `experiment` again, with no new turn. Source: O/n3-dump-cmd-f.json, checked 2026-12-01.
- In the dumps of RES-272 run 7, `maxTokens` is 1000000 at the start and after the first command, and 400000 in each dump after the `!` command that started a failed model request. Source: R/r7-dump-cmd-b.json, checked 2026-12-01.
- In RES-272 run 6, which had no turn, `maxTokens` is 1000000 in each dump. Source: R/r6-dump-cmd-end.json, checked 2026-12-01.
- In RES-272 run 3, a `-p` session on Peter's login with one real turn, the breakdown gave `maxTokens: 604046` and `totalTokens: 286166`, beside `context: { tokens: 286166, window: 1000000, percent: 29 }`. Source: R/r3-dump-cmd-after.json, checked 2026-12-01.
- With a dead proxy, `/autocompact` showed "Current setting for Haiku 5.5: 1m tokens (default for this model)". The breakdown gave 1000000, 967000 and `model-default` before and after a turn, and the debug log has `effectiveWindow=980000`. Source: O/n2-debug.log:498, checked 2026-12-01.

What a run showed, cases (b) and (e):

- `/autocompact 1M` gave `rawMaxTokens: 1000000`, `autoCompactThreshold: 967000` and `autocompactSource: "settings"`. `$.settings.read({ key: "modelSettings" })` then gave `{ "claude-haiku-5-5": { autoCompactWindow: 1000000 } }`. Source: O/i1-dump-cmd-b.json, checked 2026-12-01.
- `/autocompact 500k` gave 500000, 467000 and `settings`, with `percentage: 5` and a grid of 10 columns. `window` stayed 1000000. Source: O/i1-dump-cmd-c.json, checked 2026-12-01.
- `/autocompact auto` gave 1000000, 967000 and `model-default` again, before a turn. Source: O/i1-dump-cmd-d.json, checked 2026-12-01.
- The `-p` sessions gave: `--autocompact 1M`: 1000000, 967000, `settings`. `--autocompact 600k`: 600000, 567000, `settings`. `--autocompact 100k`: 100000, 67000, `settings`. Source: O/p-flag-600k-dump-cmd-a.json, checked 2026-12-01.
- `autoCompactWindow: 300000` in the settings at the start gave 300000, 267000 and `settings`. `autoCompactWindow: 1000000` and a `modelSettings` entry gave 1000000, 967000 and `settings`. Source: O/p-set-300k-dump-cmd-a.json, checked 2026-12-01.
- `CLAUDE_CODE_AUTO_COMPACT_WINDOW=250000` gave 250000, 217000 and `env`. The value 400000 gave 400000, 367000 and `env`. Source: O/p-env-400k-dump-cmd-a.json, checked 2026-12-01.
- `CLAUDE_AUTOCOMPACT_PCT_OVERRIDE=50` alone gave 1000000, 967000 and `model-default`, and `/autocompact` said "1m tokens (default for this model)". With `CLAUDE_CODE_AUTO_COMPACT_WINDOW=400000` it gave 400000 and 367000. Source: O/p-pct50-400k-dump-cmd-a.json, checked 2026-12-01.
- A model ID that Claude Code does not recognize gave 1000000, 967000 and `unknown-model`, with no `modelLabel`. Source: O/p-unknown-dump-cmd-a.json, checked 2026-12-01.

What a run showed, case (c):

- With `CLAUDE_CODE_DISABLE_1M_CONTEXT=1` on Haiku 5.5: `window: 200000`, `rawMaxTokens: 200000`, `autoCompactThreshold: 167000`, `autocompactSource: "model-default"`, in a tty and in a `-p` session. `/autocompact` showed "200k tokens (default for this model)". Source: O/i8-dump-cmd-a.json, checked 2026-12-01.
- In that session `/autocompact 150k` gave 150000, 117000 and `settings`. `/autocompact 500k` answered "set to 500k tokens (capped to model limit of 200k)" and gave 200000, 167000 and `settings`. Source: O/i8-dump-cmd-c.json, checked 2026-12-01.
- A session that started with `--model claude-opus-4-6` and the dummy key gave `window: 200000`, 200000, 167000 and `model-default`, with `modelLabel: "Opus 4.6"`, in a tty and in a `-p` session. Source: O/i9-dump-cmd-a.json, checked 2026-12-01.
- After `/model haiku` in that session, the next dump gave `window: 1000000`, 1000000, 967000 and `model-default`. Source: O/i9-dump-cmd-b.json, checked 2026-12-01.
- A typed `/model claude-opus-4-6` in a running session with the dummy key answered "Authentication failed. Please check your API credentials", and the model did not change. So a test session gets a 200K model only at its start. Source: O/i2-snap-model-opus46.txt, checked 2026-12-01.
- `--model claude-haiku-4-5` gave `window: 200000`, 200000, 167000 and the source `auto`. `--model claude-opus-4-6[1m]` gave 1000000, 967000 and `auto`. The breakdown of these two had no buffer row. Source: O/p-haiku45-dump-cmd-a.json, checked 2026-12-01.
- The statusline JSON gave `context_window_size: 1000000` on Haiku 5.5, and 200000 with `CLAUDE_CODE_DISABLE_1M_CONTEXT=1` and on Opus 4.6. It did not change after `/autocompact` set a window of 200K. Source: O/i7-statusline-text.json, checked 2026-12-01.

What a run showed, case (d):

- With the `/config` row "Auto-compact" off, the breakdown has no key `autoCompactThreshold`, `isAutoCompactEnabled` is false, `rawMaxTokens` is 1000000, the source is `auto`, and the buffer row is `compact_buffer` with 3,000 tokens. Source: O/i1-dump-cmd-e.json, checked 2026-12-01.
- `DISABLE_AUTO_COMPACT=1` and `autoCompactEnabled: false` gave the same values in `-p` sessions. `/autocompact` there said "Auto-compact is off (see /config)". Source: O/p-off-env-dump-cmd-a.json, checked 2026-12-01.
- With `autoCompactEnabled: false` and `autoCompactWindow: 300000`, `rawMaxTokens` was 1000000 and `autoCompactThreshold` was absent, while `/autocompact` said "300k tokens (from settings)". Source: O/p-off-set-300k-dump-cmd-a.json, checked 2026-12-01.
- When auto-compact went on again, the values of before came back (1000000, 967000, `model-default`). Source: O/i1-dump-cmd-f.json, checked 2026-12-01.

What a run showed, the breakdown kinds and the cost:

- `full` gave the same `maxTokens`, `rawMaxTokens`, `autocompactSource`, `autoCompactThreshold`, `isAutoCompactEnabled`, `totalTokens`, `percentage` and `model` as `summary`. The two calls took 425.45 ms and 314.07 ms. Source: O/i3-dump-cmd-full-b.json, checked 2026-12-01.
- The two `full` calls sent 68 requests to `/v1/messages/count_tokens`. Each got "401 ... invalid x-api-key". Source: O/i3-debug.log:475, checked 2026-12-01.
- The 20 `summary` calls of each dump took, over all tty dumps (1,180 calls): 1.45 ms at least, 2.25 ms in the median, 3.59 ms at the 95th percentile, 12.32 ms at most. Over all `-p` dumps (1,100 calls): 0.84 ms, 1.47 ms, 2.24 ms and 6.80 ms. Source: O/i1-dump-cmd-a.json, checked 2026-12-01.
- The first `summary` call of a session took 3.9 ms to 8.07 ms in 13 tty sessions and 8.08 ms to 19.09 ms in 27 `-p` sessions. Source: O/p1-dump-start.json, checked 2026-12-01.
- The 20 plain calls of each dump took 0.12 ms on average, and 0.57 ms for the slowest average of a dump. Source: O/i1-dump-cmd-a.json, checked 2026-12-01.
- The timer of 250 ms ran 2,327 ticks in twelve tty sessions: 5.94 ms for each tick on average, 36.24 ms at most, no error. In the 27 `-p` sessions it ran 1,438 ticks: 4.49 ms on average, 47.07 ms at most. Source: O/i2-poll.json, checked 2026-12-01.
- While a session ended, the read gave `context: { window: 1000000 }` with no breakdown. Source: O/i1-events.json, checked 2026-12-01.

What a run showed, the events:

- A typed `/autocompact 1M` gave `command.run` with `{ command: "autocompact", args: "1M", origin: { kind: "composer" } }`. `next(e)` gave `{ ref: 1 }`. The mod heard no `config.set`, no `classic.*` event and no `session.measure` for it. Source: O/i1-events.json, checked 2026-12-01.
- The `ui.render` hook of the `StatusLine` site ran 20 ms after the end of that command, because `isWorking` went to false. Its read had `source: "settings"`. The timer saw the new value 50 ms after the Enter key. Source: O/i1-events.json, checked 2026-12-01.
- The slider of `/autocompact` gave `command.run` with `args: ""`. The command ended when the person pressed Enter in the slider, and the timer saw 200000 and 167000 within 0.25 s. No `config.set` came. Source: O/i7-events.json, checked 2026-12-01.
- In the `/config` menu, the row "Auto-compact window" opens a list from "auto (400k tokens)" to "1m tokens". The choice "500k tokens" gave `config.set` with `{ key: "autoCompactWindow", value: "500000", previous: "auto", origin: { kind: "composer" } }`. The timer saw 500000 and 467000 120 ms later. Source: O/i6-events.json, checked 2026-12-01.
- The Space key on the row "Auto-compact" gave `config.set` with `{ key: "autoCompact", value: false, previous: true }`. The timer saw `enabled: false` 30 ms later. Source: O/i6-events.json, checked 2026-12-01.
- While the `/config` menu was open, the `ui.render` hook did not run: its render 4 was at the start of the command, and render 5 was 26 s later, when the menu closed. Three values changed in that time. Source: O/i6-events.json, checked 2026-12-01.
- `$.config.list()` gave 42 rows. The rows with "compact" are `autoCompact` ("Auto-compact") and `idleCompaction` ("Idle compaction"). No row has the key `autoCompactWindow`. Source: O/i1-dump-cmd-a.json, checked 2026-12-01.
- `$.config.set({ key: "autoCompact", value: false })` from the mod resolved to `{ value: false }` in 4.34 ms, and raised `config.set` with `origin: { kind: "plugin", name: "acv" }`. Source: O/i1-events.json, checked 2026-12-01.
- A write of `autoCompactEnabled: false` into the settings file from outside gave `classic.ConfigChange` with `{ source: "user_settings", file_path }` 1.02 s later. The timer saw `enabled: false` 0.24 s after the event. The `ui.render` hook did not run until the next command, 6.5 s later. Source: O/i4-events.json, checked 2026-12-01.
- A write of `autoCompactWindow: 300000` into the settings file from outside gave `classic.ConfigChange` too. The breakdown stayed at 1000000 and 967000 for the 8 s to the next dump, and for the 12 s to the next write. The session had no turn. Source: O/i4-dump-cmd-b.json, checked 2026-12-01.
- `/model sonnet` gave `classic.PreModelSwitch`, `config.set` with `{ key: "model", value: "sonnet", previous: "haiku" }`, `classic.PostModelSwitch` and `command.run`, all within 60 ms. The timer saw `model: "claude-sonnet-5-5"` 0.24 s after the Enter key. Source: O/i2-events.json, checked 2026-12-01.
- `/clear` gave `classic.SessionEnd` with `reason: "clear"` and `classic.SessionStart` with `source: "clear"`. Source: O/n3-events.json, checked 2026-12-01.
- `session.measure` came one time in the session with three turns: after the first turn. The two later turns changed no unit. Source: O/n3-events.json, checked 2026-12-01.

## Follow-ups
- Side effect, requests with the dummy key that were not planned: four `/v1/messages` requests left test sessions, and the API refused each one ("invalid x-api-key"). No model answered, the cost is 0, and no session had a login. Three were in run i2: `/model` with a full model ID (`claude-opus-4-6`, `claude-haiku-4-5`, `claude-opus-4-6[1m]`) makes Claude Code check the model with a request. One was in run n3: the prompt suggestion feature sent a request after the second turn that the mod answered.
- Side effect, the two prompts that the team lead allowed: run q1 (`-p`) and run q2 (tty) each sent the one prompt `hi` with the dummy key. Each made one `/v1/messages` request. Each request failed with "invalid x-api-key" (HTTP 401), no model answered, and the cost is 0. No session had a login, and no prompt was sent again.
- For a later test: do not type `/model` with a full model ID. Set `promptSuggestionEnabled` to false before a turn. Count the "API REQUEST" lines of the debug log after each run.
- Side effect, token-count requests: 102 requests to `/v1/messages/count_tokens` left test sessions with the dummy key (34 from one `/context`, 68 from two `full` breakdown calls). The API refused each one. They are not model calls.
- Side effect, two failed tries of run n1: the first try started after a change of the mod that `claude plugin validate` refused, and Claude Code did not load the mod. In the second try the harness typed before the session was ready, because a dead proxy makes the start slow. In the two tries the typed lines stayed in the prompt box, and the session sent nothing. The harness now stops when the validation fails.
- Side effect, files: no file under `~/.claude`, `~/.config` or `~/Library/Fonts` changed. `~/.claude/settings.json` has the change time of before the tests (1 December, 14:35:50). The sessions used `HOME` of Peter and a throwaway `CLAUDE_CONFIG_DIR`. No session opened a browser.
- State of the test tools: the harness, the mod, the plans and the outputs are in the session scratchpad (`res282`), a temporary folder. A reboot can clear it. The sources `O/...` of this record are there.
- New question for the spec: what does the context pill show before the first response, when `tokens` is absent and `C` is not yet settled on `auto`?
- New question: does `tokens` come with the settled `C` in the same `session.measure` on Peter's login, and which `autocompactSource` does his account get? One session on the login with one short turn answers it. It needs Peter's approval, `--strict-mcp-config` and `promptSuggestionEnabled: false`.
- New question: what is `C` in a conversation whose window Claude Code raised (more than about 180K tokens in each request), and after a resume? The dump of RES-272 run 3 has only `maxTokens: 604046`.
- Correction for RES-281: its parts 2 and 7 say that a `-p` run gave 1M and an interactive run gave 400K. The cause is the first turn, not the session kind. Its table of rule F has `C` values marked UNVERIFIED; this record confirms 167,000, 367,000, 967,000 and 467,000.
- Possible report to Anthropic: the breakdown of the mods API differs from `/context` before the first turn of a session on `auto`. The type file says that the two are the same.
- Gap for the domain-modeling skill: the glossary has no entry for "auto-compact", "auto-compact window" and "context window" (RES-281 names the same gap).
- Age of this record: one build (2.1.334), on the day of the 400K default. The source name `experiment` is a sign that Anthropic can change the default with no new build. Check the values again before the spec fixes a number.

## Next action
None.
