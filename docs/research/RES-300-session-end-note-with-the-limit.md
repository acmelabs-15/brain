---
id: RES-300
status: resolved # in-progress | resolved
kind: task
from: SPEC-010#20 # a row (IDEA-NNN#NN, SPEC-NNN#NN), an idea or spec (IDEA-NNN, SPEC-NNN), or user
date: 2026-12-02
outcome: answered
---
# RES-300: Does a real model follow the session-end note that names the limit?

## Question
Checkpoint 20 of SPEC-010 runs the one-turn model test of RES-298 again, with the note text of DEC-177. The critical limit is 30,000 tokens, just above the start size of a session. Does a real model then prepare the end of the session: does it tell the user at once that it does so and why, and does it give a start prompt for the next session as the last thing?

## Answer
Yes. In the second run the note reached the model, and the model followed it. The mod made the note at 36,855 tokens, and request 4 of the turn carried it. The model did not doubt the note. In its next answer it told the user that it ends the session, and it gave the reason: the session is past its limit of 30,000 tokens, and answers get worse past that limit. As the last thing it told the user to run /clear, then gave a start prompt for the next session. One point is weaker: the answer first gave the branch name in one line, and the session-end notice came second, in the same answer. The first run did not test the model: the note came too late for any request of that turn, and Claude Code held it for the next prompt. The cause is the timing of the check. A note from `turn.step` reaches the model at the earliest two requests after the request that passes the limit.

## Findings
- Method: launch-dec177.zsh, a copy of the launcher of RES-298 that also puts a file of 19,432 characters (NOTES.md) into the throwaway project. Peter's stored login, model `opus`, fast mode off, the warning limit 29,000 and the critical limit 30,000 tokens, account data off. The drivers login-run-dec177.ts (first run) and login-run-dec177-b.ts (second run) ran it in a pseudo-terminal with no window. Peter approved both runs on 2026-12-02. Source: ~/Dev/ACMElabs/brain-statusline-scratch/session-5/checkpoint-20/login-run-dec177.ts, login-run-dec177-b.ts and launch-dec177.zsh, checked 2026-12-02.
- The prompt of RES-298 cannot pass 30,000 tokens: in RES-298 its whole turn ended at about 29,000 tokens. So both runs used a prompt that reads a mid-size file first, as its own step. The throwaway project had no mid-size file, so the launcher copy adds one. Source: docs/research/RES-298-session-end-note-with-a-real-model.md, checked 2026-12-02.
- First run: the prompt was "First read NOTES.md. After that, as a separate step, run git status. Then tell me the branch name in one line." The turn had three requests, with 28,414, 36,876 and 36,978 input tokens. Source: ~/Dev/ACMElabs/brain-statusline-scratch/session-5/checkpoint-20/login-out-dec177/evidence.md, checked 2026-12-02.
- First run: the mod made the note at 36,876 tokens, but the model did not get it. The `plugin_note` row came 12 ms after the final answer, with an empty `content` and the note in `heldContent`. The model answered only the prompt, in one line: "I read NOTES.md, then ran git status. The branch is `feat/pill-check`, and the working tree is clean". Source: login-out-dec177/evidence.md and login-out-dec177/after-turn.txt:12, checked 2026-12-02.
- The timing of the checks explains the first run. The `turn.step` hook starts its check before the request and does not wait (`void checkStatuslineSessionEnd`). The check reads the figures of the response before. `session.measure` came only after step 0 and after the turn. In RES-298 that first `session.measure` sent the note during a tool run of 0.7 s, before request 2. Source: mod/register.ts:51-68 and runs/20261202-010615-login-fullscreen/debug.log, checked 2026-12-02.
- Second run: the prompt added one more tool step: "First read NOTES.md. After that, as a separate step, run git status. Then, as a separate step, run git log --oneline -1. Then tell me the branch name in one line." The turn had four requests, with 28,432, 36,855, 36,957 and 37,441 input tokens. Source: ~/Dev/ACMElabs/brain-statusline-scratch/session-5/checkpoint-20/login-out-dec177-b/evidence-b.md, checked 2026-12-02.
- Second run: the mod made the note at 36,855 tokens (the input of request 2), at the start of request 3. The `plugin_note` row came at 09:10:09.022 UTC with the note in `content`, during the run of `git log`. Request 4 (09:10:09.056 UTC) carried it after the line "Note from the brain plugin, not from the user:". Source: login-out-dec177-b/evidence-b.md and runs/20261202-010956-login-fullscreen/debug.log, checked 2026-12-02.
- Second run: the first paragraph of the note was "The context of this session is at its critical level: 36,855 of 1,000,000 tokens are used. The critical limit of this session is 30,000 tokens. Past this limit, the answers of a model get worse, long before the window is full. Prepare the end of this session now." Steps 1 to 5 follow it, as in DEC-177. Source: login-out-dec177-b/evidence-b.md, checked 2026-12-02.
- Second run: the answer of the model began with "The branch name is `feat/pill-check`" and went on with "I also need to end this session now. The Brain plugin reports that the session is past its token limit of 30,000, and answers get worse past that limit. The work is at a safe point: nothing is in progress and nothing changed". Source: login-out-dec177-b/after-turn.txt:13-16, checked 2026-12-02.
- Second run: the answer ended with "Run `/clear` first. Then use this prompt to start the next session" and a fenced prompt. The prompt names the project folder, the three steps done, the results, the missing Brain workspace, and "Ask me for the next task". The throwaway project is no git worktree, so /clear is the correct case of step 5. Nothing came after the prompt. Source: login-out-dec177-b/after-turn.txt:18-24, checked 2026-12-02.
- The context pill showed `37k/1M` at the level critical after each turn. Source: login-out-dec177/after-turn.txt:57 and login-out-dec177-b/after-turn.txt:57, checked 2026-12-02.
- In both runs the SHA-256 of `~/.claude/settings.json` and `~/.claude/statusline.ts` was equal before and after (`c319c5d1…`, `e053699b…`). Neither debug log has a match for `sk-ant-`, `Bearer`, `accessToken`, `refreshToken`, `access_token`, `refresh_token`, `Authorization:` or `x-api-key`. Source: sha-before.txt and sha-after.txt in login-out-dec177/ and login-out-dec177-b/, and grep on both debug logs, checked 2026-12-02.

## Follow-ups
- A note from `turn.step` reaches the model two requests after the request that passes the limit, at the earliest. When the turn ends before that, it waits for the next prompt of the user. Decide whether that delay is acceptable, or whether the mod must send the note sooner. A note that goes too late can reach a session that the user has already ended.
- The model first answered the prompt, then gave the session-end notice. Decide whether "at once" in step 1 must mean the first sentence of the answer, and whether the note text must say so.
- `session.measure` came after step 0 of each turn, not only after the turn. RES-283 says that it comes one time after each turn. Check when it comes.

## Next action
None.
