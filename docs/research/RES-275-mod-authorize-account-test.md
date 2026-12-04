---
id: RES-275
status: resolved # in-progress | resolved
kind: task
from: IDEA-022#20 # a row (IDEA-NNN#NN, SPEC-NNN#NN), an idea or spec (IDEA-NNN, SPEC-NNN), or user
date: 2026-12-01
outcome: answered
---
# RES-275: Test: account data through $.session.authorize()

## Question
Test, with Peter's permission, for IDEA-022#08: does a request of a mod through `$.session.authorize()` get an answer from the usage address and from the credits address, with no token in the mod and no client name of Claude Code?

## Answer
The completion condition was: one request to `/api/oauth/usage` and one request to `/api/oauth/organizations/<org>/prepaid/credits` on `api.anthropic.com`, each with `auth` set to the handle of `$.session.authorize()`, from a throwaway mod on Peter's login, and for each the status code and the key names of the JSON in this record. Both are observed, on Claude Code 2.1.334.

Permission: Peter allowed this test on 2026-12-01 through the question dialog ("Yes, run the test (Recommended)"). The scope that he allowed: one session, one request to each of the two addresses, no client name of Claude Code, no model call, and only status codes and key names in the record.

**Yes: the two addresses answer a mod's request through `$.session.authorize()`.** Each answered with status 200. The mod never held the token: it got an opaque handle of kind `bearer`, and Claude Code set the login header. The mod sent no client name of Claude Code; it sent `user-agent: brain-statusline-test/0` and `anthropic-beta: oauth-2025-04-20`. No model call ran.

What the answers hold, by key name:

- Usage address: `five_hour`, `seven_day`, a list `limits` (2 entries, each with `kind`, `group`, `percent`, `resets_at`, `scope`), `extra_usage` (`is_enabled`, `monthly_limit`, `used_credits`, `decimal_places`), `spend`, and `seven_day_breakdown` with 4 rows of `key`, `display_name`, `percent` and `percent_of_limit`. These are the fields that Peter's job reads today, and more.
- Credits address: `amount`, `currency`, `balance`, `auto_reload_settings` (`enabled`, `threshold_in_minor_units`, `reload_to_in_minor_units`), and a list `tranches`. These are the fields that the job reads today, and more.

So a mod can do the work of the account job with no keychain read, no token in plugin code and no script outside the mod.

What the run differs from the permission: three sessions ran, not one. The first two sessions sent no request, because my test started Claude Code with no `USER` variable and Claude Code then found no login. The third session sent the one request to each address. The total stays at one request for each address, with no model call and at no cost.

What stays unknown:

- If `anthropic-beta: oauth-2025-04-20` is necessary. The test sent it on its one try; it did not try without it.
- What the usage address gives when it refuses (status 429) through this path, and if the request counts against the same limit as `/usage` and Peter's job. It uses the same login, so the same limit is probable (RES-268).
- The path in an interactive session, on a login of a Team or Enterprise plan, and with `CLAUDE_CODE_DISABLE_NONESSENTIAL_TRAFFIC` set. The type file says that a request with `auth` is refused under that variable.
- If the mod can get the organization id with no read of `~/.claude.json`. The test read it from a file that the test wrote. `$.session.identity()` names an organization id; RES-268 says that it gives the account fields only under a managed pin.
- Which entry of `limits` or `seven_day_breakdown` is the weekly limit of Fable. The record holds key names only, as agreed.

## Findings
- Method: a throwaway mod `slauth` (plugin folder `res-auth/mod` in the session scratchpad) registers `/slauth` and answers it itself. Its hook calls `$.session.authorize()`, then `$.http.fetch(url, { auth: handle, headers, timeoutMs: 15000, redirect: "manual" })` for each address, and writes only the status, the `retry-after` header and the key names with the type of each value. A run was `claude -p "/slauth" --plugin-dir <mod> --model haiku --tools "" --system-prompt <one line> --strict-mcp-config --setting-sources project --no-session-persistence --max-turns 1 --output-format json` in a clean environment (`HOME`, `USER`, `PATH`, `TERM`). Source: local test on Claude Code 2.1.334, checked 2026-12-01.
- `claude plugin validate` lists the calls of the mod: "calls: $.command.register, $.fs.read (via probe), $.fs.write, $.http.fetch (via probe), $.session.authorize (via probe)". Source: local run on Claude Code 2.1.334, checked 2026-12-01.
- `$.session.authorize()` gave `{ handle: <string>, kind: "bearer" }` on its first call, before any model request of the session. Source: local test on Claude Code 2.1.334, session 3, checked 2026-12-01.
- The usage address answered: the debug log reads "$.http.fetch (slauth): GET https://api.anthropic.com/api/oauth/usage" and "$.http.fetch (slauth): 200 in 478ms, 2607 chars". Source: local test on Claude Code 2.1.334, session 3, checked 2026-12-01.
- The credits address answered: the debug log reads "$.http.fetch (slauth): GET https://api.anthropic.com/api/oauth/organizations/<org>/prepaid/credits" and "$.http.fetch (slauth): 200 in 751ms, 1396 chars". Source: local test on Claude Code 2.1.334, session 3, checked 2026-12-01.
- The top-level keys of the usage answer: `five_hour` (null in this answer), `seven_day` (`utilization`, `utilization_precise`, `resets_at`, and four more), `extra_usage` (`is_enabled`, `monthly_limit`, `used_credits`, `utilization`, `currency`, `decimal_places`, `disabled_reason`, `user_disabled`, `spend_limit_reached`, and four more), `limits` (a list of 2; the first entry has `kind`, `group`, `percent`, `severity`, `resets_at`, `scope`, `is_active`, `percent_precise`), `spend` (`used`, `limit`, `percent`, `severity`, `enabled`, `cap`, `balance`, `auto_reload`, and more), `seven_day_breakdown` (`as_of`, `window_started_at`, `rows`: a list of 4 with `key`, `display_name`, `percent`, `percent_of_limit`), `weekly_scoped_shares` (a list of 1), and about 30 more keys that were null. Source: local test on Claude Code 2.1.334, session 3, checked 2026-12-01.
- The top-level keys of the credits answer: `amount`, `currency`, `balance`, `balance_credits`, `auto_reload_settings` (`enabled`, `threshold_in_minor_units`, `reload_to_in_minor_units`), `credit_expiry_policy`, `tranches` (a list of 3), `promo_tranches` (an empty list), and 8 more keys that were null. Source: local test on Claude Code 2.1.334, session 3, checked 2026-12-01.
- No model call ran in any of the three sessions: each result had `num_turns: 0` and `total_cost_usd: 0`, and its text was "slauth: slauth: done". Source: local test on Claude Code 2.1.334, checked 2026-12-01.
- With no login, `$.session.authorize()` gives null. In sessions 1 and 2 the environment had no `USER` variable, Claude Code found no login, and the debug log reads "$.session.authorize (slauth): no first-party credential (No API key available)". Anthropic's own telemetry mod got the same line in that session. Three tries in one session, one of them after a wait of 4 seconds, all gave null. Source: local test on Claude Code 2.1.334, session 2, checked 2026-12-01.
- The built-in guard was not loaded in these sessions: "cc-plugin-sec-default@builtin not seated: no managed settings and not a Team or Enterprise organization (none)". Source: local test on Claude Code 2.1.334, session 2, checked 2026-12-01.
- No public built-in mod refuses `session.authorize` for a person's mod: a code search of the repository `anthropics/claude-code` finds the call only in `mods/telemetry`. Source: https://github.com/anthropics/claude-code/tree/main/mods, checked 2026-12-01.

## Follow-ups
- Side effect: three sessions ran, where the permission named one. Sessions 1 and 2 sent no request. Peter knows it from the report of 2026-12-01.
- Side effect, files: the test wrote the organization id to a file in the scratchpad and removed it after the run, with the debug log. The files that stay in `res-auth/` hold no id, no amount and no token. Each run had `--no-session-persistence`. Claude Code wrote its usual start files under `~/.claude`, as RES-271 describes; no setting changed.
- New question for the spec: how often the mod asks each address. Peter's job asks the usage address once in 30 minutes and waits an hour after a refusal, because Anthropic refuses after a small number of requests for each login token (RES-268).
- New question for the spec: where the mod gets the organization id for the credits address.
- New question for the spec: what the mod does on a login of a Team or Enterprise plan, with a gateway or an API key (the handle is then null or of kind `api-key`), and under `CLAUDE_CODE_DISABLE_NONESSENTIAL_TRAFFIC`.

## Next action
None.
