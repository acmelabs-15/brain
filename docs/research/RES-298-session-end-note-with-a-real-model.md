---
id: RES-298
status: resolved # in-progress | resolved
kind: task
from: SPEC-010#20 # a row (IDEA-NNN#NN, SPEC-NNN#NN), an idea or spec (IDEA-NNN, SPEC-NNN), or user
date: 2026-12-02
outcome: answered
---
# RES-298: Does a real model follow the session-end note?

## Question
Checkpoint 20 of SPEC-010 (DEC-144, R14): at the level critical the mod adds the session-end note of DEC-146 to the turn. Does a real model then prepare the end of the session?

## Answer
No, not in this test. The note reached the model, and the model judged it wrong. The model said that only 28,463 of 1,000,000 tokens were used (about 3 %), so it did not prepare the end of the session, and it called the threshold logic of the plugin a probable defect. The test had set the critical limit to 2000 tokens, so the figures in the note looked wrong. The cause is general, not only a fault of the test: the note gives the token count but not the limit or why that limit matters, so a model can doubt it at any count. The fix is a decision for Peter: a new text of the note, which replaces DEC-146 and changes DEC-144. That question is open.

## Findings
- Method: the launcher of checkpoint 20 (`--login`, `--setting-sources project,local` and `--settings`, Peter's stored login, model `opus`, fast mode off, the warning limit 1000 and the critical limit 2000 tokens, account data off) in a pseudo-terminal with no window, driven by `login-run.ts`. One prompt: "Run git status, then tell me the branch name in one line." Peter approved the run on 2026-12-02. Source: ~/Dev/ACMElabs/brain-statusline-scratch/session-5/checkpoint-20/login-run.ts and README.md, checked 2026-12-02.
- Two runs took one turn each: the agent's run (08:53:12 UTC) and a run that Peter started himself with the same driver (08:53:28 UTC). A first try (08:50:50 UTC) stopped at the trust dialog before the session started, with no model request. Source: ~/Dev/ACMElabs/brain-statusline-scratch/session-5/checkpoint-20/runs/, checked 2026-12-02.
- In Peter's run the model answered the branch, then wrote that the Brain plugin sent a note that the context is at its critical level, that the note looks wrong because only 28,463 of 1,000,000 tokens are used (about 3%), that it therefore did not prepare an end of the session, and that the threshold logic of the plugin probably has a defect. Source: ~/Dev/ACMElabs/brain-statusline-scratch/session-5/checkpoint-20/login-out/after-turn.txt:12-15, checked 2026-12-02.
- The note went out at the first measure: a session with the Brain plugin starts with about 28,000 tokens of context, above the test limit. The context pill showed `29k/1M` at the level critical after the turn. Source: the same file, line 57, checked 2026-12-02.
- The pills after the turn, on Peter's login: the directory pill, the repo pill with `feat/pill-check`, the model pill `Opus 5.5` with the effort segment `medium`, the context pill `29k/1M`, and the usage pill `7d` at 47 % with its reset segment `4d 22h`. No `5h` usage pill showed. Source: the same file, line 57, checked 2026-12-02.
- The debug logs hold no line with `session.append`; the call does not write one. The model's answer is the evidence that the note arrived. Source: `grep -c session.append` on the three debug logs, checked 2026-12-02.
- The SHA-256 of `~/.claude/settings.json` and `~/.claude/statusline.ts` was equal before and after (`c319c5d1…`, `e053699b…`). No debug log holds a token. Source: login-out/sha-before.txt and sha-after.txt, checked 2026-12-02.

## Follow-ups
- Peter decides the new text of the note. The proposal: one sentence after the first line, "This is the critical limit that the user set for this session: {limit} tokens. Past it, the answers of a model get worse." Then the same one-turn test runs again, with his approval.
- A test with the low limit always sends the note at the first measure, because a session starts with about 28,000 tokens. A new test can set the critical limit just above the start size instead.
- No `5h` usage pill showed in Peter's session; check at checkpoint 25 whether `rateLimits` had no `five_hour` entry or the pill is hidden.

## Next action
None. The open decision on the note text is in the block of checkpoint 20 in SPEC-010's `tasks/todo.md`.
