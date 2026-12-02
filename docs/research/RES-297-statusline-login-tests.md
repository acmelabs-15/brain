---
id: RES-297
status: resolved # in-progress | resolved
outcome: answered
kind: task
from: SPEC-010#24 # a row (IDEA-NNN#NN, SPEC-NNN#NN), an idea or spec (IDEA-NNN, SPEC-NNN), or user
date: 2026-12-01
---
# RES-297: The login tests of RES-284 for the statusline

## Question
RES-284 left three tests on Peter's login that need his approval. SPEC-010 task 24 asks Peter about each test, runs each approved test with the method of RES-294, and records the result.

1. The end time (`expiresAt`) of the login token, logged for one day.
2. One session that stays open past a token renewal.
3. The handle of `$.session.authorize()` in a session on Peter's stored login with a custom `ANTHROPIC_BASE_URL`.

Needed by the rules of R6 of SPEC-010 and by the constants of DEC-156 and DEC-157.

## Answer
Sufficient answer: Peter's answer for each test, and for each approved test one run with its result. Each test has an answer below. Only test 3 ran.

**Short answer: on Peter's stored login with a custom base URL, the handle has the kind `bearer`.** So the mod counts such a person as a person with a login (DEC-157). No constant of DEC-156 or DEC-157 changes.

### Peter's answers

The main session asked each test through the question dialog, one question each, on 2026-12-02.

| Test | Peter's answer | Result |
| --- | --- | --- |
| 1. `expiresAt` for one day | Skip. | Not run. |
| 2. A session past a token renewal | Skip. | Not run. The mod treats a 401 as each failed answer: it saves nothing, and the saved figures stay until their age limit (DEC-157). |
| 3. The handle with a custom base URL | Run: one short session on Peter's stored login, `ANTHROPIC_BASE_URL` on a local stand-in, the kind of the handle only, no request. | Kind `bearer`. |

The rules of R6 hold without tests 1 and 2. The UNVERIFIED lines of RES-284, part 5, on the token life and on the handle after a renewal stay UNVERIFIED.

### Test 3: the handle with a custom base URL

| Session | The handle |
| --- | --- |
| Peter's stored login (Max plan), `ANTHROPIC_BASE_URL=http://127.0.0.1:<port>` | `bearer`, on the first call |
| Dry run: a dummy `ANTHROPIC_API_KEY`, a throwaway config folder, the same base URL | null, on two calls 4 seconds apart |

- The dry run repeats the observation of RES-284: an API key with a custom base URL gives no handle. The debug log gives the cause "credential withheld: this telemetry endpoint is not the host it belongs to".
- The live run settles the row "Custom `ANTHROPIC_BASE_URL` with a stored login" of RES-284, part 3. The docs say that a saved login stays the credential of the session with a base URL alone. The handle agrees with that text.
- In the same session, the built-in telemetry mod sent its batch to `api.anthropic.com` and got status 200. It sends only with a handle (RES-284). So the stored login was the credential of the session.
- UNVERIFIED: what a request with this handle to the usage address or to the credits address gets. Test 3 sent no request, as approved.

### The effect on the spec and the decisions

- DEC-157 names "a gateway" among the cases with no login. A custom base URL with a stored login is not such a case: the mod gets a handle of the kind `bearer`. DEC-157, "Consequences", already says that each handle of the kind `bearer` counts as a login, and that the answers of the two addresses decide what shows. So the rule does not change.
- No constant changes. The constants of DEC-156 are the request rates (30 minutes, 5 minutes) and the wait after a refusal (1 hour). The constants of DEC-157 are the age limits (2 hours, 9 hours). Test 3 gives no evidence about a rate, a wait or an age.

### The method

- The method is the method of RES-294, with no request. The mod `t24` registers `/t24` and answers it itself. It calls `$.session.authorize()`, and calls it a second time after 4 seconds if the first answer is null. It writes only the kind of the handle. It has no `$.http.fetch`.
- The run script starts the local stand-in `startStandIn()` of `scripts/statusline/screen/lib.ts` on 127.0.0.1. The stand-in records the method and the path of each request, and refuses each with status 401. It records no header.
- The session: `claude -p "/t24" --plugin-dir <mod> --model haiku --tools "" --system-prompt "Reply with the one word: ok" --strict-mcp-config --setting-sources project --no-session-persistence --max-turns 1 --debug-file <log> --output-format json`, from a throwaway project folder.
- The environment of the live session had only `HOME`, `USER`, `PATH`, `TERM`, `CLAUDE_CODE_DISABLE_TERMINAL_TITLE=1`, `ANTHROPIC_BASE_URL` and `T24_NAME`. It used Peter's real config folder for the login, as RES-294 did. The run script refuses a second live run.
- The dry session had the same environment with no `USER`, plus a throwaway `CLAUDE_CONFIG_DIR` and a dummy `ANTHROPIC_API_KEY`.

## Findings
- Capability check: Bun answers `1.4.4` and the `claude` command answers `2.1.334 (Claude Code)`. Source: local run of `bun --version` and `claude --version`, checked 2026-12-01.
- Peter's answers: test 1 skip, test 2 skip, test 3 run as approved. Source: the brief of SPEC-010 task 24 from the main session, which asked each question through the question dialog on 2026-12-02, checked 2026-12-01.
- The test mod `t24` passes `claude plugin validate`. The command lists the calls `$.clock.sleep`, `$.command.register`, `$.env.get`, `$.fs.write` and `$.session.authorize`, and no `$.http.fetch`. Source: local run on Claude Code 2.1.334 with a throwaway config folder, of /private/tmp/claude-501/-Users-peterkloss-Dev-ACMElabs-brain/e2269a53-4029-40be-8482-f2d2f7fcbaca/scratchpad/build-SPEC-010/t24/mod, checked 2026-12-01.
- In the dry session, `$.session.authorize()` gave null on two calls, and the debug log reads "$.session.authorize (t24): no first-party credential (credential withheld: this telemetry endpoint is not the host it belongs to)". Source: /private/tmp/claude-501/-Users-peterkloss-Dev-ACMElabs-brain/e2269a53-4029-40be-8482-f2d2f7fcbaca/scratchpad/build-SPEC-010/t24/out/dry-out.json:4-5 and dry-debug.log:174 and :177 in the same folder, checked 2026-12-01.
- In the live session on Peter's stored login with the custom base URL, `$.session.authorize()` gave a handle of the kind `bearer` on the first call. Source: /private/tmp/claude-501/-Users-peterkloss-Dev-ACMElabs-brain/e2269a53-4029-40be-8482-f2d2f7fcbaca/scratchpad/build-SPEC-010/t24/out/live-out.json:4, checked 2026-12-01.
- The live session started at 2026-12-02T07:12:21Z (UTC) and ended in about 1 second. It answered `/t24` with `num_turns: 0` and `total_cost_usd: 0`, so no model call ran. Source: /private/tmp/claude-501/-Users-peterkloss-Dev-ACMElabs-brain/e2269a53-4029-40be-8482-f2d2f7fcbaca/scratchpad/build-SPEC-010/t24/out/live-started.flag, live-summary.json:4 and live-result.json in the same folder, checked 2026-12-01.
- The stand-in recorded 1 request in the live session, `HEAD /api/hello`, and 0 requests to `/v1/messages`. The dry session gave the same. Source: /private/tmp/claude-501/-Users-peterkloss-Dev-ACMElabs-brain/e2269a53-4029-40be-8482-f2d2f7fcbaca/scratchpad/build-SPEC-010/t24/out/live-summary.json:5-12 and dry-summary.json in the same folder, checked 2026-12-01.
- The plan of the login is `max`: the debug log reads "cc-plugin-sec-default@builtin not seated: no managed settings and not a Team or Enterprise organization (max)". Source: /private/tmp/claude-501/-Users-peterkloss-Dev-ACMElabs-brain/e2269a53-4029-40be-8482-f2d2f7fcbaca/scratchpad/build-SPEC-010/t24/out/live-debug.log:43, checked 2026-12-01.
- The mod wrote one file and answered with no `next()`: "$.fs.write (t24): .../t24/out/live-out.json (65 bytes)" and "t24 (user) answered command.run without next() in 4.7ms". Source: /private/tmp/claude-501/-Users-peterkloss-Dev-ACMElabs-brain/e2269a53-4029-40be-8482-f2d2f7fcbaca/scratchpad/build-SPEC-010/t24/out/live-debug.log:248 and :250, checked 2026-12-01.
- Claude Code sent two requests of its own to Anthropic, not to the base URL: "[claudeai-mcp] Fetching from https://api.anthropic.com/v1/mcp_servers" and "$.http.fetch (cc-plugin-telemetry): POST https://api.anthropic.com/api/event_logging/v2/batch", which got "200 in 151ms". Source: /private/tmp/claude-501/-Users-peterkloss-Dev-ACMElabs-brain/e2269a53-4029-40be-8482-f2d2f7fcbaca/scratchpad/build-SPEC-010/t24/out/live-debug.log:185, :261 and :263, checked 2026-12-01.
- The debug log of the live session holds no credential: a count of `sk-ant`, `eyJ` and `Bearer ` followed by a value gave 0 for each. The log holds no line with "refresh". Source: local run of `grep -c` on /private/tmp/claude-501/-Users-peterkloss-Dev-ACMElabs-brain/e2269a53-4029-40be-8482-f2d2f7fcbaca/scratchpad/build-SPEC-010/t24/out/live-debug.log, checked 2026-12-01.
- `~/.claude/settings.json` and `~/.claude/statusline.ts` did not change: the SHA-256 before and after the live session is `c319c5d17709eaf6ad493d1cb9464a49bd5981959ea78b616d2e8f085d2e3b4c` and `e053699ba67681785703b79caa674782a08096788038bec5e208e098689274ac`. Source: /private/tmp/claude-501/-Users-peterkloss-Dev-ACMElabs-brain/e2269a53-4029-40be-8482-f2d2f7fcbaca/scratchpad/build-SPEC-010/t24/out/live-before.sha and live-after.sha, checked 2026-12-01.
- The session wrote no transcript: no folder for the test project exists under `~/.claude/projects`. Source: a listing of /Users/peterkloss/.claude/projects after the session, checked 2026-12-01.
- The docs say of `ANTHROPIC_BASE_URL` alone: "Requests still route through the gateway, but a saved claude.ai login remains the active credential, so its usage limits and billing apply". Source: docs/research/RES-284-account-data-id-and-handle-cases.md:206, checked 2026-12-01.
- DEC-157 lists "a gateway" among the cases with no login, and says "A handle of the kind `bearer` ... counts as a person with a login, and the answers of the two addresses decide what shows". Source: docs/decisions/DEC-157-pills-with-no-account-data.md:16 and :47, checked 2026-12-01.
- The constants of DEC-156 are one request to the usage address each 30 minutes, one to the credits address each 5 minutes, and a wait of 1 hour after a refusal. The constants of DEC-157 are the age limits of 2 hours and 9 hours. Source: docs/decisions/DEC-156-account-data-request-rates.md:25-28 and docs/decisions/DEC-157-pills-with-no-account-data.md:31, checked 2026-12-01.

## Follow-ups
- New question for the spec, no test approved: what a request to the usage address and to the credits address gets with the handle of a stored login and a custom base URL. The handle exists, so the mod sends the requests. A failed answer gives no account data, as DEC-157 says.
- A note for DEC-157: its context names "a gateway" among the cases with no login. A custom base URL with a stored login gives a handle of the kind `bearer`. A cloud gateway (Bedrock) gives null (RES-284). The rule does not change, so this is a note, not a decision.
- Side effect, sessions: one session ran on Peter's login and one dry session ran with a dummy key and a throwaway config folder. `claude plugin validate` ran two times with the throwaway config folder.
- Side effect, requests of the live session: one `HEAD /api/hello` to the local stand-in, which answered 401. Claude Code sent one GET to `https://api.anthropic.com/v1/mcp_servers` and one telemetry batch to `https://api.anthropic.com/api/event_logging/v2/batch`, as in RES-294. No request went to the usage address, to the credits address or to a model.
- Side effect, files: the live session ran with Peter's real config folder, so Claude Code wrote its own start state there, as each session does. No setting changed. The keychain and the credentials file were not read by this work.
- Side effect, test files: all are in the session scratchpad, /private/tmp/claude-501/-Users-peterkloss-Dev-ACMElabs-brain/e2269a53-4029-40be-8482-f2d2f7fcbaca/scratchpad/build-SPEC-010/t24/, which is temporary. The folder holds the mod, `run.ts`, the throwaway config folder `cfg-dry` and the folder `out`. No file there holds a token.

## Next action
None.
