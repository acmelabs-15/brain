---
id: RES-305
status: resolved # in-progress | resolved
kind: task
from: SPEC-010#25 # a row (IDEA-NNN#NN, SPEC-NNN#NN), an idea or spec (IDEA-NNN, SPEC-NNN), or user
date: 2026-12-02
outcome: answered
---
# RES-305: The two login runs of checkpoint 25 of SPEC-010

## Question
Checkpoint 25 of SPEC-010 asks for one session on Peter's login with the account data, and one run in fast mode for the fast segment and the usage pills (R14). What do the two runs show?

## Answer
Run 1 shows the account data in the pills on the login: each account pill equals what the mod's own functions give from the shared account file. Run 2 shows that a session starts in fast mode from a settings value and draws the fast segment. In run 2 the API refused fast mode for the account, so no answer came. Peter then changed the account, and run 3 shows the case of DEC-157: after an answer in fast mode the usage pill and the progress icon of the model pill show the account data of the shared file.

## Findings
- Method: `login-run.ts` of the scratch folder `session-5/checkpoint-25/` starts one Claude Code 2.1.334 session on the stored login in a pseudo-terminal of 300 by 50 cells, with the Brain plugin from the worktree, `statusline` and `statuslineAccountData` on, in a throwaway git repo. It reads the pill rows as cells and the debug log. Peter approved each run in the question dialog. Source: `session-5/build-results/CP25-tools-result.md` and `CP25-prompt-result.md`, checked 2026-12-02.
- Run 1 (18:33 UTC, Opus 5.5, fast mode off, no prompt): the pills directory, repo, model, context, usage `7d` and usage credits show. The three names have their fixed cut at 20 cells, the effort segment shows `medium`, and the context pill has the colors of the level warning. Usage `7d` shows "7d 2% | 6d 0h" and the usage credits pill "credits $0/$40 | total $207". The usage answer has no `five_hour` entry and no spend limit, so no pill shows for them. Source: `session-5/checkpoint-25/results/20261202T183312Z-login/result.md`, checked 2026-12-02.
- Run 1: the mod sent 1 request to the usage address and 1 to the credits address, each with status 200. The debug log holds no text of a credential. `~/.claude/settings.json` and `~/.claude/statusline.ts` have the same SHA-256 before and after. Source: `session-5/checkpoint-25/results/20261202T183312Z-login/result.md`, checked 2026-12-02.
- Claude Code itself sends one request to the model address at a start on a login: `[API REQUEST] /v1/messages … source=quota_check`. No prompt was typed. Its model and its cost are not known, and the docs do not describe it. A session with a dummy key does not send it. Source: `session-5/checkpoint-25/runs/20261202-103312-login-fullscreen/debug.log` line 205, checked 2026-12-02.
- Run 2 (19:15 UTC, Opus 5.5, fast mode on from `"fastMode": true` in the `--settings` value, one prompt): before the prompt the model pill shows "Opus 5.5 | medium | fast", and Claude Code shows its fast mode mark. So the start in fast mode from the settings value works on the login, with no dialog and no write to the user settings. Source: `session-5/checkpoint-25/results/20261202T191547Z-login-fast-prompt/result.md`, checked 2026-12-02.
- Run 2: the API refused the request of the turn with status 429, `rate_limit_error`, "Usage credits are required for fast mode." Claude Code logged "Fast mode overage rejection: org_level_disabled_until — Fast mode disabled · usage credit limit reached", turned fast mode off and sent the request again 2 ms later with no fast mode. The tool stopped at the fast mode message and closed the session 0.2 seconds later; the debug log has no `turn 1 end` line. Source: `session-5/checkpoint-25/runs/20261202-111547-login-fast-fullscreen/debug.log` lines 3066 to 3073, checked 2026-12-02.
- Run 2: at that time `cachedExtraUsageDisabledReason` in `~/.claude.json` was `org_level_disabled_until`, and no usage credits pill showed. That is the rule of DEC-157 for a config file that says that extra usage is off. In run 1, 42 minutes before, the pill showed. Source: `session-5/checkpoint-25/results/20261202T191547Z-login-fast-prompt/result.md` and `~/.claude.json`, checked 2026-12-02.
- Run 2: at the read 0.2 seconds after the refusal, the fast mode mark of Claude Code did not show, and the model pill still showed the fast segment. The mod repaints each second, so the read does not say if the segment goes at the next repaint. Source: `session-5/checkpoint-25/results/20261202T191547Z-login-fast-prompt/result.md`, checked 2026-12-02.

- Run 3 (19:18 UTC, after Peter changed the account; Opus 5.5, fast mode on, the one prompt "Reply with the one word: ok"): the turn ended after 1.0 second with `turns=1` and `stop=end_turn`; Claude Code gives its cost as $0.7021. The debug log has 1 request with `source=quota_check` and 1 with `source=repl_main_thread`. After the answer the model pill shows "Opus 5.5 | medium | fast", the context pill "44k/1M", the usage pill "7d 8% | 5d 23h" and the progress icon step 2 of 20; each equals what the mod's functions give from the shared account file (8 %). The usage credits pill shows its label with no amounts, as the shared file gives it. The mod sent no request: neither address was due. Source: `session-5/checkpoint-25/results/20261202T191857Z-login-fast-prompt/result.md`, checked 2026-12-02.
- Run 3: before the prompt the usage pill showed "7d 9%", and the shared file had 8 %. The mod asked no address in this run, so the 9 % can only come from `rateLimits` of Claude Code, which the usage pills take first (R2). So `rateLimits` is not empty before the first answer on this login, against the expectation that the test tool took from RES-271. After the answer in fast mode the pill showed the saved 8 %: the figure of the shared file can be up to 30 minutes older than the figure of Claude Code (DEC-156). This is an inference from the two reads; no log line shows `rateLimits`. Source: the same file, checked 2026-12-02.

## Follow-ups
- Not tested: the fast segment after Claude Code turns fast mode off for a session (run 2 read the screen 0.2 seconds after the refusal). A look at it fits the fast mode test of the Model dialog at checkpoint 56.
- The docs of the account data (R6.8) can name the quota check as a request of Claude Code, not of the mod.

## Next action
None.
