---
id: DEC-177
status: accepted # proposed | accepted | superseded by DEC-NNN
kind: decision # architecture exactly when all three adr-test answers are true
adr-test:
  hard-to-reverse: false
  surprising: false
  real-trade-off: true
from: SPEC-010#20 # a row (IDEA-NNN#NN, SPEC-NNN#NN), an idea or spec (IDEA-NNN, SPEC-NNN), or user
evidence: [RES-298] # the RES files this decision rests on
decided: 2026-12-02 by Peter
---
# DEC-177: The session-end note names the critical limit and its reason

## Context
In the model test of checkpoint 20 (RES-298) the session-end note of DEC-146 reached the model, and the model judged it wrong. The note gave the token count and the window, but not the limit or why the limit matters. The model saw about 3 % of the window used and did not prepare the end of the session.

## Decision
Peter decided on 2026-12-02 that the note has this text. It replaces DEC-146. `{used}` and `{window}` are the token count and the context window of the session at that moment. `{limit}` is the critical limit of the context pill at that moment (SPEC-010 R3.2): with the defaults, 400,000 tokens for a window of 1,000,000.

```text
The context of this session is at its critical level: {used} of {window} tokens are used. The critical limit of this session is {limit} tokens. Past this limit, the answers of a model get worse, long before the window is full. Prepare the end of this session now.

1. Tell the user at once that you prepare the end of the session, and why.
2. Bring the work in progress to a safe point. Wait for each sub-agent and each workflow that runs, and handle its result as usual.
3. Make each change that the next session needs to continue with no problem. Put no state, no log and no "start from here" note into a file; that is against the Brain rules. That information goes into the prompt of step 5.
4. If the user asks for new work, do not start it. Tell the user that the next session does it, and put it into the prompt of step 5.
5. As the last thing, give the user the prompt that starts the next session.
   - In a git worktree: tell the user, outside the prompt, to start the next session in the main checkout, with the cd command. The prompt tells the next agent to switch into this worktree first.
   - In all other cases: tell the user to run /clear first, then give the prompt.
```

## Reasons
- The limit and its reason let the model see why the note comes far below the window, so it does not take the note as a defect (RES-298).
- The sentence does not say that the user set the limit: with the defaults the user set nothing, and the sentence must be true in both cases.

## Considered Options
- The words of the proposal in RES-298, "This is the critical limit that the user set for this session: {limit} tokens. Past it, the answers of a model get worse." Rejected: not true when the limits are the defaults.
- Keep the text of DEC-146 and run the test again with a limit just above the start size of a session. Rejected: a model can still doubt the note at 40 % of the window, for the same cause.

## Consequences
- DEC-146 is superseded. Steps 1 to 5 of its text stay unchanged.
- DEC-144 changes in one point: its note now carries the critical limit. The mod fills `{limit}` with the same limit that sets the level critical, so the note and the context pill always agree.
- The one-turn model test of checkpoint 20 runs again with Peter's approval, with a critical limit just above the start size of a session (about 28,000 tokens).
