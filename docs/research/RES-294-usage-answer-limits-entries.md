---
id: RES-294
status: resolved # in-progress | resolved
outcome: answered
kind: task
from: IDEA-022#77 # a row (IDEA-NNN#NN, SPEC-NNN#NN), an idea or spec (IDEA-NNN, SPEC-NNN), or user
date: 2026-12-01
---
# RES-294: The entries of limits in the usage answer

## Question
Test, with Peter's approval (DEC-170), for the spec of the statusline. The mod gets the account data from the usage address through `$.session.authorize()` (DEC-125, RES-275). The progress icon of the model pill shows the weekly limit of the model that the session uses.

For each entry of `limits` in the answer of the usage address: which values do `kind`, `group` and `scope.model.display_name` have, and which key names do `scope` and `scope.model` have? Does the answer hold a model id that the mod can compare with the model of the session (`$.session.model()`, such as `claude-fable-5-2`), or only a family name (such as `Fable`)?

Needed by the spec of the statusline, for the rule that finds the weekly limit of the model of the session.

## Answer
Sufficient answer, five parts: (1) for each entry of `limits`, the values of `kind` and `group`, the key names of `scope` and of `scope.model`, the value of `scope.model.display_name`, and the value of each id-like field of `scope.model`; (2) the top-level key names of the answer; (3) one clear statement: a model id that the mod can compare with `$.session.model()` is there or is not there, with the evidence; (4) the model string that `$.session.model()` gave in the same session; (5) a list of each side effect. Each part has an answer below.

The test ran one time, on Claude Code 2.1.334, with Peter's login of a Max plan. One session ran and one request went to the usage address. The address answered with status 200. No model call ran.

The record holds no usage percentage, no reset time, no id of an account and no token. `<number>` and `<time>` stand in their place.

**Short answer: the usage answer holds no model id. The mod can compare only the family name `Fable`.** The key `scope.model.id` exists, but its value is null.

### 1. The entries of `limits`

The list `limits` had 2 entries. Each entry has the keys `kind`, `group`, `percent`, `severity`, `resets_at`, `scope`, `is_active` and `percent_precise`.

| Field | Entry 0 | Entry 1 |
| --- | --- | --- |
| `kind` | `weekly_all` | `weekly_scoped` |
| `group` | `weekly` | `weekly` |
| `scope` | null | an object with the keys `model` and `surface` |
| `scope.model` | not there | an object with the keys `id` and `display_name` |
| `scope.model.display_name` | not there | `Fable` |
| `scope.model.id` | not there | null |
| `scope.surface` | not there | null |
| `is_active` | false | true |
| `percent`, `percent_precise` | `<number>` | `<number>` |
| `resets_at` | `<time>` | `<time>` |

- Entry 0 is the limit for all models. Entry 1 is the weekly limit of one model family.
- `scope.model.id` is the only id-like field of `scope.model`. No other key of `scope.model` exists.
- The list `weekly_scoped_shares` had 1 entry. Its `limit_index` is 1, which is the position of entry 1 in `limits`.

### 2. The top-level keys

The answer had 37 top-level keys.

- With a value: `seven_day`, `extra_usage`, `limits`, `spend`, `member_dashboard_available`, `seven_day_breakdown`, `weekly_scoped_shares`.
- Null: `five_hour`, `seven_day_oauth_apps`, `seven_day_opus`, `seven_day_sonnet`, `seven_day_cowork`, `seven_day_omelette`, `tangelo`, `iguana_necktie`, `omelette_promotional`, `nimbus_quill`, `cinder_cove`, `copper_kite`, `brass_thimble`, `harbor_lantern`, `maple_sundial`, `wattle_ember`, `promo_credits`, `amber_ladder`, `granite_teacup`, `amber_cistern`, `amber_cistern_offer`, `juniper_tide`, `cedar_ember`, `starry_waterfall`, `amber_gauge`, `pace`, `indicator`, `message_limit`, `usage_scopes`, `usage_credits_settings_path`.

No top-level key names an organization, an account or a person.

### 3. A model id is not there

**A model id that the mod can compare with `$.session.model()` is not there.**

- The answer has a place for the id: the key `scope.model.id`. Its value was null in the one entry with a model.
- A search of each string of the answer found one model name only: `Fable`, at `limits[1].scope.model.display_name`.
- The rows of `seven_day_breakdown` name products, not models. Their keys are `claude_code`, `chat`, `cowork` and `other`.
- So the rule of the spec must compare the family name `Fable` with the model of the session. The id `claude-fable-5-2` holds the name in lower case (`fable`).
- The mod can read `scope.model.id` first when it is a string, and use the name when it is null. UNVERIFIED: that Anthropic fills `scope.model.id` at a later time, and which form the id then has.

What stays unknown:

- The answer of one login at one time is the only evidence. The login is of a Max plan and its entry is for Fable.
- UNVERIFIED: the entries of a login with no weekly limit of a model, of a login with two such limits, and of a Team or Enterprise seat.
- UNVERIFIED: the meaning of `is_active`, of `scope.surface` and of `usage_scopes`. `five_hour` was null, and `limits` had no entry with a group other than `weekly`.

### 4. The model of the session

`$.session.model()` gave `claude-haiku-5-5` in the same session. The session ran with `--model haiku`, as the method of RES-275 does.

- The answer had no entry for Haiku. So this session had no weekly limit of its model, and the limit for all models applies to it (RES-284).
- On Fable, `$.session.model()` gives `claude-fable-5-2` (RES-271). This test did not start a session on Fable.

### 5. The method

- The mod `row77` is a copy of the mod of RES-275 with one address. It registers `/row77` and answers it itself. It calls `$.session.model()`, then `$.session.authorize()`, then one `$.http.fetch` with `auth` set to the handle.
- The request had the same headers as in RES-275: `anthropic-beta: oauth-2025-04-20`, `accept: application/json` and `user-agent: brain-statusline-test/0`.
- The session was `claude -p "/row77" --plugin-dir <mod> --model haiku --tools "" --system-prompt "Reply with the one word: ok" --strict-mcp-config --setting-sources project --no-session-persistence --max-turns 1 --output-format json`. The environment had only `HOME`, `USER`, `PATH`, `TERM`, `CLAUDE_CODE_DISABLE_TERMINAL_TITLE=1` and `ROW77_MODE=live`.
- The session used the real config folder for the login, as RES-275 did. No prompt went to a model.
- A guard file stops a second request, and the run script refuses a second run.
- The raw answer is in one file only: `/Users/peterkloss/Dev/ACMElabs/brain-statusline-scratch/session-4/row77/out/live-raw.json`. It holds the percentages and the reset times. It holds no token and no id of an account.

## Findings
- Capability check: Bun answers `1.4.4` and the `claude` command answers `2.1.334 (Claude Code)`. Source: local run of `bun --version` and `claude --version`, checked 2026-12-01.
- The test mod `row77` passes `claude plugin validate`. The command lists the calls `$.clock.sleep`, `$.command.register`, `$.env.get`, `$.fs.read`, `$.fs.write`, `$.http.fetch`, `$.session.authorize` and `$.session.model`, the host `api.anthropic.com`, and the variables `ROW77_DRY_NAME`, `ROW77_DRY_URL` and `ROW77_MODE`. Source: local run on Claude Code 2.1.334 with /Users/peterkloss/Dev/ACMElabs/brain-statusline-scratch/session-4/row77/mod, checked 2026-12-01.
- The dry runs proved the capture before the request. Five sessions ran with a throwaway config folder, a dummy API key, no `USER` variable and `ANTHROPIC_BASE_URL` on a closed local port. In each, the mod answered `/row77` itself (`num_turns: 0`, `total_cost_usd: 0`). The mod saved the raw text of a made-up answer and gave a copy with no number and no time in the command text. A local stand-in on 127.0.0.1 gave status 200 in one run and status 429 with `retry-after` in one run; the mod read the status, the header and the error type. In one run the guard file stopped a second request. Source: local runs of /Users/peterkloss/Dev/ACMElabs/brain-statusline-scratch/session-4/row77/run-dry.ts (cases `file`, `ok`, `again`, `refuse`) and one earlier run of the case `file` from a shell script, on Claude Code 2.1.334, checked 2026-12-01.
- Before the request, the output file of Peter's job had no key `usage_retry_at`, so the usage address did not refuse his login then. Only the key names and the age of `usage_at` were read. Source: /Users/peterkloss/.claude/statusline-credits.json (key names), checked 2026-12-01.
- In the session on the login, `$.session.authorize()` gave a handle of kind `bearer` on the first call. Source: /Users/peterkloss/Dev/ACMElabs/brain-statusline-scratch/session-4/row77/out/live-out.json:6-9, checked 2026-12-01.
- One request went to the usage address and got status 200: the debug log reads "$.http.fetch (row77): GET https://api.anthropic.com/api/oauth/usage" and "$.http.fetch (row77): 200 in 276ms, 2594 chars". The answer had no `retry-after` header. Source: /Users/peterkloss/Dev/ACMElabs/brain-statusline-scratch/session-4/row77/out/live-debug.log:191 and :228, and live-out.json:10-15 in the same folder, checked 2026-12-01.
- No model call ran in the session: the result has `num_turns: 0`, `total_cost_usd: 0` and `fast_mode_state: "off"`. Source: /Users/peterkloss/Dev/ACMElabs/brain-statusline-scratch/session-4/row77/out/live-result.json, checked 2026-12-01.
- `$.session.model()` gave `claude-haiku-5-5` in that session, which ran with `--model haiku`. Source: /Users/peterkloss/Dev/ACMElabs/brain-statusline-scratch/session-4/row77/out/live-out.json:5 and /Users/peterkloss/Dev/ACMElabs/brain-statusline-scratch/session-4/row77/run-live.sh:18, checked 2026-12-01.
- `limits` is a list of 2 entries. Each entry has the keys `kind`, `group`, `percent`, `severity`, `resets_at`, `scope`, `is_active` and `percent_precise`. Source: /Users/peterkloss/Dev/ACMElabs/brain-statusline-scratch/session-4/row77/out/live-out.json:71-98, checked 2026-12-01.
- Entry 0 of `limits` has `kind` `weekly_all`, `group` `weekly`, `scope` null and `is_active` false. Source: /Users/peterkloss/Dev/ACMElabs/brain-statusline-scratch/session-4/row77/out/live-out.json:73-79, checked 2026-12-01.
- Entry 1 of `limits` has `kind` `weekly_scoped`, `group` `weekly` and `is_active` true. Its `scope` has the keys `model` and `surface`; `surface` is null. Its `scope.model` has the keys `id` and `display_name`; `id` is null and `display_name` is `Fable`. Source: /Users/peterkloss/Dev/ACMElabs/brain-statusline-scratch/session-4/row77/out/live-out.json:83-95, checked 2026-12-01.
- The answer has 37 top-level keys; 7 have a value and 30 are null. The names are in Answer part 2. Source: local run of `bun extract.ts live` on /Users/peterkloss/Dev/ACMElabs/brain-statusline-scratch/session-4/row77/out/live-raw.json, checked 2026-12-01.
- A search of each string of the answer for a model name (`claude`, `fable`, `mythos`, `opus`, `sonnet`, `haiku`, `model`) found `Fable` at `limits[1].scope.model.display_name`, the product name `Claude Code` in `seven_day_breakdown`, and one long text at `spend.disclaimer`. It found no model id. Source: local run of `bun extract.ts live` (part 4 of its output) on /Users/peterkloss/Dev/ACMElabs/brain-statusline-scratch/session-4/row77/out/live-raw.json, checked 2026-12-01.
- A search of each key name of the answer for `model`, `id`, `uuid`, `slug`, `name` or `key` found only `limits[].scope.model`, `limits[].scope.model.id` (null), `limits[].scope.model.display_name`, and `key` and `display_name` of the rows of `seven_day_breakdown`. Source: local run of `bun extract.ts live` (part 5 of its output), checked 2026-12-01.
- The 4 rows of `seven_day_breakdown` have the keys `claude_code`, `chat`, `cowork` and `other`, with the display names `Claude Code`, `Chats`, `Cowork` and `Other`. Source: /Users/peterkloss/Dev/ACMElabs/brain-statusline-scratch/session-4/row77/out/live-out.json:129-157, checked 2026-12-01.
- `weekly_scoped_shares` is a list of 1 entry, and its `limit_index` is 1. Source: local run of `bun extract.ts live` (part 3 of its output), checked 2026-12-01.
- The answer holds no string in the form of a UUID and no string with `@`: the copy replaces such a string with `<uuid>` or `<redacted>`, and the copy has neither mark. Source: /Users/peterkloss/Dev/ACMElabs/brain-statusline-scratch/session-4/row77/out/live-out.json and /Users/peterkloss/Dev/ACMElabs/brain-statusline-scratch/session-4/row77/mod/hooks/mod.ts:18-38, checked 2026-12-01.
- The plan of the login is `max`: the debug log reads "cc-plugin-sec-default@builtin not seated: no managed settings and not a Team or Enterprise organization (max)". Source: /Users/peterkloss/Dev/ACMElabs/brain-statusline-scratch/session-4/row77/out/live-debug.log:43, checked 2026-12-01.
- The user report of RES-284 agrees with the observed values: it names kind "weekly_scoped" with scope.model.display_name "Fable". Source: docs/research/RES-284-account-data-id-and-handle-cases.md:174, checked 2026-12-01.
- `$.session.model()` gives `claude-fable-5-2` in a session on Fable. Source: docs/research/RES-271-mod-rate-limits-test.md:52, checked 2026-12-01.
- `~/.claude/settings.json` and `~/.claude/statusline.ts` did not change: the SHA-256 of each file is the same before and after the session. Source: local run of `shasum -a 256`, saved in /Users/peterkloss/Dev/ACMElabs/brain-statusline-scratch/session-4/row77/out/before.sha and after.sha, checked 2026-12-01.
- After the request, the output file of Peter's job had no key `usage_retry_at`. The job did not ask the usage address again before this check, so this does not prove that its next request gets an answer. Source: /Users/peterkloss/.claude/statusline-credits.json (key names), checked 2026-12-01.

## Follow-ups
- New question for the spec: the rule that maps the model of the session to the entry of `limits`. The evidence gives two inputs: `scope.model.id` (null today) and `scope.model.display_name` (`Fable`). The model id of the session holds the family name in lower case.
- New question for the spec: what the mod does with an entry of a `kind` that it does not know, and with an entry whose `scope` has a `surface` and no `model`.
- New question, no test planned: the meaning of `is_active`. It was false for the limit for all models and true for the limit of Fable.
- A question for Peter: is it correct to keep the raw answer in the scratch folder until the spec is built? It holds his usage percentages and reset times, and no token and no id.
- Side effect, sessions: one session ran on Peter's login. Five dry sessions ran with a dummy API key and a throwaway config folder; they had no login. `claude plugin validate` ran two times with the throwaway config folder, and `claude --version` ran one time.
- Side effect, requests of the session on the login: one request to the usage address (status 200). Claude Code sent two requests of its own: one GET to `https://api.anthropic.com/v1/mcp_servers` and one telemetry batch to `https://api.anthropic.com/api/event_logging/v2/batch`. No request went to the credits address and none to a model.
- Side effect, requests of the dry sessions: the debug logs show no request to Anthropic. Two requests went to the local stand-in on 127.0.0.1.
- Side effect, the count for the usage address: this request adds one to the requests of Peter's login. His job asked the address less than one minute before the check that preceded this test.
- Side effect, files of Claude Code: the session on the login wrote `~/.claude.json` two times at its start, as each session does. The folders `backups`, `sessions` and `plugins/store` under `~/.claude` have a newer change time; other open sessions write there too, so the cause is not certain. No setting changed.
- Side effect, read-only reads under `~/.claude`: the key names of `statusline-credits.json`, and the hashes of `settings.json` and `statusline.ts`. The keychain was not read.
- Side effect, test files: all are in `/Users/peterkloss/Dev/ACMElabs/brain-statusline-scratch/session-4/row77/`. The folder holds the mod, the run scripts, `extract.ts`, the made-up answer `fixture.json`, the throwaway config folder `cfg-dry`, and the folder `out` with the raw answer, the copy, the results and the debug logs. The debug log of the live session holds no token, no mail address and no UUID. The README of the scratch folder has no row for `session-4`.

## Next action
None.
