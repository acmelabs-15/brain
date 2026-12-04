---
id: DEC-143
status: accepted # proposed | accepted | superseded by DEC-NNN
kind: decision # architecture exactly when all three adr-test answers are true
adr-test:
  hard-to-reverse: false
  surprising: true
  real-trade-off: true
from: IDEA-022#39 # a row (IDEA-NNN#NN, SPEC-NNN#NN), an idea or spec (IDEA-NNN, SPEC-NNN), or user
evidence: [RES-283] # the RES files this decision rests on
decided: 2026-12-01 by Peter
---
# DEC-143: The mod tells the main agent to prepare the end of the session, as a part of the statusline spec

Peter wants more than a color from the context pill: when the pill gets to its last level, the mod tells the main agent to prepare the end of the session. His words of 2026-12-01: "I think it would be great if the mod could, when the last threshold of the context rot has been reached send a message to the main agent", and "This should also probably be something the user can disable via the settings." A mod can send such a message with no act of the person (RES-283). Peter decided on 2026-12-01 that this message is a part of the statusline spec and of its first release, and not an idea of its own.

## Considered Options
- An idea of its own, in the same mod. This was the agent's recommendation: a person with no statusline can then get the message too, and the statusline spec stays smaller. Not chosen by Peter.

## Consequences
- The last level is critical, by the rule of DEC-138. That rule does not follow auto-compact, so in a session with the default of Claude Code a compaction can come before the level (RES-283).
- The way and the moment of the message are IDEA-022#55, its text is IDEA-022#56, and its option and the rule for a person with no statusline are IDEA-022#57.
- No test showed what a real model does with the message. That test needs a model response, so it needs Peter's approval (RES-283).
- `claude plugin validate` lists the call that sends the message among the calls of the Brain mod, so a person who reviews the plugin sees it (RES-283).
