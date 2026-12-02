---
id: DEC-146
status: superseded by DEC-177 # proposed | accepted | superseded by DEC-NNN
kind: decision # architecture exactly when all three adr-test answers are true
adr-test:
  hard-to-reverse: false
  surprising: false
  real-trade-off: true
from: IDEA-022#56 # a row (IDEA-NNN#NN, SPEC-NNN#NN), an idea or spec (IDEA-NNN, SPEC-NNN), or user
evidence: [RES-283] # the RES files this decision rests on
decided: 2026-12-01 by Peter
---
# DEC-146: The text of the session-end message

## Context
The mod sends a note that tells the main agent to prepare the end of the session (DEC-143, DEC-144). Claude Code puts the line `Note from the brain plugin, not from the user:` before the text of a note (RES-283). Peter gave a text for the message at the end of the second session, as "something along the lines of" his words.

## Decision
Peter decided on 2026-12-01 that the note has this text. `{used}` and `{window}` are the token count and the context window of the session at that moment.

```text
The context of this session is at its critical level: {used} of {window} tokens are used. Prepare the end of this session now.

1. Tell the user at once that you prepare the end of the session, and why.
2. Bring the work in progress to a safe point. Wait for each sub-agent and each workflow that runs, and handle its result as usual.
3. Make each change that the next session needs to continue with no problem. Put no state, no log and no "start from here" note into a file; that is against the Brain rules. That information goes into the prompt of step 5.
4. If the user asks for new work, do not start it. Tell the user that the next session does it, and put it into the prompt of step 5.
5. As the last thing, give the user the prompt that starts the next session.
   - In a git worktree: tell the user, outside the prompt, to start the next session in the main checkout, with the cd command. The prompt tells the next agent to switch into this worktree first.
   - In all other cases: tell the user to run /clear first, then give the prompt.
```

## Reasons
- Each point of Peter's text is in the five steps. An agent follows numbered steps in order more surely than one long paragraph.
- The first line gives the token count, so that the agent can tell the user why.

## Peter's words
"A lot of context has been used during this session, it is time to start getting ready to end this session by making any changes that you need to make so that the next session can pick up right where you left off with out any problems. Once you've finished making those changes provide a prompt that the user can use to kick of the next session, it should potentially include things like: - If this a work tree the next session should be started from the main codebase and then switch to this work tree - your prompt should communicate this both to the user (not in the prompt) and to the agent (in the prompt). - Do not add any information to files that is stateful or like a log or a start from here or any other type of custom message that goes against brain standards - instead include that information in the prompt that the user will use to kick off the next session. If you have any delegated sub-agents or dynamic workflows in flight you should wait for those to complete and handle processing them as you normally would before the user starts the next session. Once you have handled all of these things only then should you provide the user with the prompt for the next session, providing the prompt to the user should be the last thing you do. That being said do inform the user immediately that you're preparing to end the session and why so that they aren't confused/try to kick off new work. If they do kick off new work tell them it will be done in the next session and that you will include it in your kick off prompt for the next session. If you're not doing work in a tree instead of starting a new conversation in the main codebase, instead of providing the user with the 'cd' instructions to the main repo directory instruct them to use the /clear command before providing them with the kick off prompt."

## Considered Options
- Peter's own words as one paragraph, with only the spelling corrected. Not chosen: the steps are not in order there.

## Consequences
- The text names the Brain rules, so it fits a session that works with Brain. The mod ships only with Brain.
- The text is fixed in the mod. It is no option.
- No test showed what a real model does with this text as a note. The test at the first build checkpoint (DEC-144) uses this text.
