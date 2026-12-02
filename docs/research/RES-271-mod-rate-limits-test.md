---
id: RES-271
status: resolved # in-progress | resolved
kind: task
from: IDEA-022#02 # a row (IDEA-NNN#NN, SPEC-NNN#NN), an idea or spec (IDEA-NNN, SPEC-NNN), or user
date: 2026-12-01
outcome: answered
---
# RES-271: Test: what rateLimits holds for a mod, for each model and in fast mode

<!-- Add outcome: answered, partial or blocked to frontmatter when an answer or a block is known. Only answered work can become resolved. -->

## Question
Test with a throwaway mod, for IDEA-022#06 and #08: does `rateLimits` of the mods API hold a weekly limit for each model (for Peter: Fable), and is the list empty in fast mode?

## Answer
The completion condition was: the exact `rateLimits` list that a mod gets, observed in real sessions on Peter's subscription login, for three session kinds: a normal session on a small model, a normal session on Fable, and a session in fast mode. For each kind: the list at session start and at `session.measure` after one turn, the proof of the mode, the value of `$.session.model()`, and the fast, effort and model rows of `$.config.list()`.

All three kinds are observed, on Claude Code 2.1.334, in non-interactive sessions (`claude -p`). Four runs were made, each with one tiny turn. Two of them were in fast mode.

1. **The list holds no weekly limit for one model.** After one turn the mod got one entry on the small model, and the same one entry on Fable: `{ "kind": "seven_day", "percentUsed": 6, "resetsAt": "2026-12-07T07:00:00.000Z" }`. No entry names a model.
2. **Claude Code gets a second weekly window on Fable, and the mod does not get it.** In the Fable run, the output stream of Claude Code reported two windows: `seven_day` at 6% and `seven_day_overage_included` at 12%. In the small-model run it reported `seven_day` only. UNVERIFIED: that the second window is the weekly limit for Fable.
3. **The list is empty in fast mode.** In two sessions in fast mode on Fable the list was `[]` at session start, at `session.measure` after the turn, and at session end. The API response named no window in fast mode; it reported only the state of the usage credits.
4. **The list is empty before the first turn.** At session start `rateLimits` was `[]` in all four runs. A mod has no limit to show until the first response comes.
5. **No `five_hour` entry came in a run.** The API reported no 5-hour window for this account in the two normal runs. UNVERIFIED: why.
6. **A mod can read the model and fast mode, and not the effort, from these two calls.** `$.session.model()` gives the full model id. `$.config.list()` has a `model` row, and a `fast` row when fast mode is possible in the session. It has no effort row.

What the evidence supports for rows 06 and 08: in a normal session a mod gets the 7-day limit inside Claude Code, with no token. For the weekly limit of Fable, and for each limit in a session in fast mode, a mod gets nothing. For these, the account job stays the only source that this test knows.

What stays unknown:

- An interactive session is not tested. All runs were `claude -p` sessions.
- A session that has a normal response and then a response in fast mode is not tested. The list can keep the old reading there, or become empty.
- The meaning of `seven_day_overage_included`.
- Where a mod reads the effort. The type file names `effort` on the input of the event `turn.step`. No run tested it.

Planned action, all done: apply the patch `harness/patch2.ts` and validate the mod; read the fast mode docs; run `claude -p` with the mod for each session kind; copy the dumps and write the findings.

Steps that are safe to repeat: the patch check, the validator run, the docs read and the summary script. They make no model call. A session run is one model call on Peter's account. 4 of the 8 permitted runs are used. Both permitted runs in fast mode are used, so a new run in fast mode needs Peter's approval.

## Findings
- Capability check: the Skill tool refused `brain:source-driven-development` with "Unknown skill". The skill file of the installed plugin was read in its place, and its process was used: fetch the official page, cite it, and mark each claim that is not observed as UNVERIFIED. Source: /Users/peterkloss/.claude/plugins/cache/acmelabs/brain/0.13.0/skills/source-driven-development/SKILL.md, checked 2026-12-01.
- Capability check: each source tool answered. The web tool returned the fast mode page with HTTP 200. The type file answered a search. `claude -p` with the mod answered on Peter's login. Source: local test on Claude Code 2.1.334, checked 2026-12-01.
- The installed Claude Code is 2.1.334, not 2.1.333. The type file in the mod is the one that 2.1.333 wrote; the runs did not write it again. Source: `claude --version` and the change time of the type file, checked 2026-12-01.
- Method: a Bun script started `claude -p` in the folder `slprobe-proj` with a clean environment (`HOME`, `USER`, `PATH`, `TERM` only), so the run used Peter's subscription login. The arguments were `--plugin-dir <mod> --model <model> --setting-sources project --tools "" --system-prompt "Reply with one word." --no-session-persistence --output-format stream-json --verbose` and the prompt `Reply with the one word: ok`. The mod wrote `$.session.usage()`, `$.session.model()` and the rows of `$.config.list()` at `session.start`, at each `session.measure` and at `session.end`. Source: `res-ratelimits/run.ts` in the lead's session scratchpad, checked 2026-12-01.
- How the mode of each run is known: the `init` message and the `result` message of the output stream have `fast_mode_state`, and the `usage` of the model's answer has `speed`. Each run also showed `apiKeySource: "none"`, which is a login with no API key. Source: local test on Claude Code 2.1.334, checked 2026-12-01.
- `claude plugin validate` accepted the mod after the patch ("Validation passed with warnings"). It listed the calls `$.config.list (via dump)` and `$.session.model (via dump)`. Source: local run on Claude Code 2.1.334, checked 2026-12-01.
- Run 1, small model (`--model haiku`), normal mode. Proof of the mode: `fast_mode_state: "off"` with `fast_mode_disabled_reason: "sdk_opt_in_required"`, and `speed: "standard"`. At session start the mod got `rateLimits: []`. At `session.measure` after the turn it got `[{ "kind": "seven_day", "percentUsed": 6, "resetsAt": "2026-12-07T07:00:00.000Z" }]` with `changed: ["context", "rateLimits", "cost"]`. Source: local test on Claude Code 2.1.334, run `r1-haiku`, checked 2026-12-01.
- Run 1, the other values: `$.session.model()` returned `claude-haiku-5-5`. The `model` row of `$.config.list()` was `{ key: "model", label: "Model", value: "haiku", kind: "choice" }`, so the row holds the name as the user gave it. The list had 41 rows; it had no `fast` row and no effort row. Source: local test on Claude Code 2.1.334, run `r1-haiku`, checked 2026-12-01.
- Run 1, the output stream of Claude Code reported one window in its `rate_limit_event`: `rateLimitType: "seven_day"` and `unifiedWindows: { seven_day: { utilization: 0.06, resetsAt: 1796626800, status: "allowed" } }`. The time 1796626800 is 2026-12-07T07:00:00Z. No `five_hour` window was in the event. Source: local test on Claude Code 2.1.334, run `r1-haiku`, checked 2026-12-01.
- Run 2, Fable (`--model claude-fable-5-2`), normal mode. Proof of the mode: `fast_mode_state: "off"` with `fast_mode_disabled_reason: "sdk_opt_in_required"`, and `speed: "standard"`. At session start the mod got `rateLimits: []`. At `session.measure` after the turn it got `[{ "kind": "seven_day", "percentUsed": 6, "resetsAt": "2026-12-07T07:00:00.000Z" }]` with `changed: ["context", "rateLimits", "cost"]`. Source: local test on Claude Code 2.1.334, run `r2-fable`, checked 2026-12-01.
- Run 2, the other values: `$.session.model()` returned `claude-fable-5-2`. The `model` row was `{ key: "model", label: "Model", value: "claude-fable-5-2", kind: "choice" }`. The list had 41 rows; it had no `fast` row and no effort row. Source: local test on Claude Code 2.1.334, run `r2-fable`, checked 2026-12-01.
- Run 2, the output stream reported two windows in its `rate_limit_event`: `seven_day` with `utilization: 0.06`, and `seven_day_overage_included` with `utilization: 0.12`; the two have the same `resetsAt`, 1796626800. The mod's list held only `seven_day`. So Claude Code got a second weekly window on Fable and did not put it in `rateLimits`. Source: local test on Claude Code 2.1.334, run `r2-fable`, checked 2026-12-01.
- UNVERIFIED: that `seven_day_overage_included` is the weekly limit for Fable. Evidence for it: the window came on Fable and not on the small model. The file of the account job, written 79 minutes before the runs, held 3% for 7 days and 5% for Fable with the same reset time; the runs showed 6% and 12%. Both pairs have a model figure near two times the 7-day figure. Source: `~/.claude/statusline-credits.json` (keys `seven_day`, `models`, `usage_at` only) and run `r2-fable`, checked 2026-12-01.
- Run 3, Fable in fast mode, started with `--settings '{"fastMode": true}'` and `--input-format stream-json`; the first input message was `/fast on`, the second was the prompt. Claude Code answered the command with "↯ Fast mode ON · $16/$80 per Mtok (this session only)" and made no model call for it. Proof of the mode: `fast_mode_state: "on"` in `init` and in `result`, and `speed: "fast"` in the answer's `usage`. Source: local test on Claude Code 2.1.334, run `r3-fable-fast`, checked 2026-12-01.
- Run 3, the mod's values: `rateLimits: []` at session start, `[]` at `session.measure` after the turn with `changed: ["context", "cost", "promptCache"]`, and `[]` at session end. `$.session.model()` returned `claude-fable-5-2`. The list had 42 rows: the `model` row as in run 2, and a new row `{ key: "fast", label: "Fast mode (Fable 5.2)", value: true, kind: "boolean" }`. It had no effort row. Source: local test on Claude Code 2.1.334, run `r3-fable-fast`, checked 2026-12-01.
- Run 4, Fable in fast mode, started with `--settings '{"fastMode": true}'` only, with no `/fast` command. Proof of the mode: `fast_mode_state: "on"` in `init` and in `result`, with no `fast_mode_disabled_reason`, and `speed: "fast"`. The mod's values were the same as in run 3: `rateLimits: []` at session start, at `session.measure` and at session end; the `fast` row with `value: true`; the model `claude-fable-5-2`. Source: local test on Claude Code 2.1.334, run `r4-fable-fast-setting`, checked 2026-12-01.
- In the two runs in fast mode the `rate_limit_event` of the output stream named no window: `{ status: "allowed", rateLimitType: "overage", overageStatus: "allowed", overageResetsAt: 1798761600, isUsingOverage: false, overageInUse: true }`. It had no `unifiedWindows`. The time 1798761600 is 2027-01-01T00:00:00Z. So the empty list of the mod agrees with what the API reported. Source: local test on Claude Code 2.1.334, runs `r3-fable-fast` and `r4-fable-fast-setting`, checked 2026-12-01.
- `session.measure` came two times after the one turn in the normal runs: first with `changed: ["context", "rateLimits", "cost"]`, then with `changed: ["promptCache"]`. In the runs in fast mode it came one time. Source: local test on Claude Code 2.1.334, checked 2026-12-01.
- `$.config.list()` rejected at `session.end` in each run; the mod wrote its error row there. `$.session.usage()` and `$.session.model()` answered at `session.end`. Source: local test on Claude Code 2.1.334, checked 2026-12-01.
- The type file agrees with the empty list at session start: `rateLimits` is "The rate-limit windows the last API response reported (`five_hour`, `seven_day`, a gateway's `spend_limit`); empty when none has a reading". It names no kind for one model, and `kind` is a `string`. Source: `claude-code/index.d.ts` written by Claude Code 2.1.333 lines 17540-17556 and 18037-18041, checked 2026-12-01.
- `$.session.model()` returns a `string`, and a row of `$.config.list()` is `ConfigRow`: `key`, `label`, `description`, `kind`, `value`, `options`, `provider`, `isLocked`. Source: `claude-code/index.d.ts` 2.1.333 lines 2607-2643 and 10416, checked 2026-12-01.
- The type file names the effort on the input of the event `turn.step`: `effort?: 'low' | 'medium' | 'high' | 'xhigh' | 'max' | number`, "the level its loop, `CLAUDE_CODE_EFFORT_LEVEL`, turn or session set, or the model's default". UNVERIFIED: that a mod can show the effort from it before the first turn. Source: `claude-code/index.d.ts` 2.1.333 lines 21558-21592, checked 2026-12-01.
- The runs did not load Peter's user settings (`--setting-sources project`). So his `effortLevel` and his `model` setting were not in force, and the rows show the values of the command line. Source: `res-ratelimits/run.ts` and `~/.claude/settings.json` lines 48 and 252, checked 2026-12-01.
- The docs on fast mode in a non-interactive session: "`/fast` works only in a session launched with fast mode in its `--settings` value, for example `claude -p --settings '{"fastMode": true}'`; the toggle then applies to that session only and isn't saved as your default." A `-p` session with no such value reports that fast mode is not available. Source: https://code.claude.com/docs/en/fast-mode#toggle-fast-mode, checked 2026-12-01.
- The docs name the models that allow fast mode on the Anthropic API: Fable 5.2, Opus 5.5 and Opus 5. Fast mode on Fable 5.2 needs Claude Code 2.1.321 or later. Source: https://code.claude.com/docs/en/fast-mode, checked 2026-12-01.
- The docs and run 4 do not agree on one point. The docs say of the `fastMode` key in the user settings file: "On Fable 5.2, that setting alone has no effect until you run `/fast` while using Fable 5.2." In run 4 the key in `--settings` alone put a `-p` session on Fable in fast mode. UNVERIFIED: what the key does in the user settings file, and in an interactive session. Source: https://code.claude.com/docs/en/fast-mode#toggle-fast-mode and run `r4-fable-fast-setting`, checked 2026-12-01.
- The docs give the cause of the empty list: on a subscription, "fast mode is available via usage credits only and not included in the subscription rate limits". Source: https://code.claude.com/docs/en/fast-mode, checked 2026-12-01.
- The raw output of each run and the mod's dumps are in `res-ratelimits/<run>/` in the lead's session scratchpad. `bun res-ratelimits/summary.ts <run>` prints a short form. The scratchpad is a temporary folder. Source: the session scratchpad, checked 2026-12-01.

## Follow-ups
- New question: what does a mod get in an interactive session? This test used `claude -p` only. In a normal `-p` session the list has no `fast` row. UNVERIFIED: that a normal interactive session has a `fast` row with `value: false`.
- New question: what does `rateLimits` hold after a normal response and then a response in fast mode in one session? It can keep the old reading or become empty. The answer says if the pill must show the age of a reading.
- New question: does a call of `$.model.complete` on a small model give the mod a reading in a session in fast mode? Each such call is a model call on the user's account.
- New question: what is `seven_day_overage_included`, and can Anthropic put the window of one model into `rateLimits`? Claude Code has the figure in memory on Fable and holds it back from the mod.
- New question for the model pill: where does the mod read the effort? `$.config.list()` has no effort row. The input of `turn.step` has `effort`, but only when a model request starts.
- New question: no `five_hour` window came for this account. The spec must say what the pill row shows when a window is absent.
- Side effect, cost: the two runs in fast mode used usage credits. Claude Code's own estimate is $0.025 and $0.020. The two normal runs counted against the subscription limits.
- Side effect, files: no entry for the probe project is in `~/.claude.json`, and no folder for it is in `~/.claude/projects`. The key `fastModeChosenOnFableOrMythos` in `~/.claude.json` was `false` before the runs and is `false` after them. `~/.claude/settings.json` did not change.
- Side effect, files that Claude Code writes at each start: at the times of the runs, `~/.claude/sessions`, one file in `~/.claude/plugins/store` (`cc-plugin-agents-md_builtin-…json`) and one new backup of `~/.claude.json` in `~/.claude/backups` changed. Other live sessions write the same places, so the cause of each write is not proven. Nothing was restored, because no saved setting changed.
- State of the throwaway files: the mod now has the `dump()` patch, and `slprobe-config.json` holds `{ "sl": "none", "tick": false }`.

## Next action
None.
