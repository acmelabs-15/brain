---
id: DEC-138
status: accepted # proposed | accepted | superseded by DEC-NNN
kind: decision # architecture exactly when all three adr-test answers are true
adr-test:
  hard-to-reverse: false
  surprising: true
  real-trade-off: true
from: IDEA-022#34 # a row (IDEA-NNN#NN, SPEC-NNN#NN), an idea or spec (IDEA-NNN, SPEC-NNN), or user
evidence: [RES-281, RES-282] # the RES files this decision rests on
decided: 2026-12-01 by Peter
---
# DEC-138: The levels of the context pill follow the token count and the window, not auto-compact

## Context
The context pill of Peter's script has two rules and takes the worse level: 200,000 and 400,000 tokens, and 70% and 90% of the context window. Peter asked if the token counts fit only a window of 1M tokens, and wanted a rule that works for each size of the context window, also for a size that no model has today. The research found no threshold for each window size: the drop of quality follows the token count and the kind of task, and Anthropic names "around ~300-400k tokens" for its 1M model (RES-281). Since Claude Code 2.1.334 a session on a 1M model starts auto-compact at about 367,000 tokens by default, and a mod can read that start (RES-282).

## Decision
Peter decided on 2026-12-01, in two answers.

The purpose of the context pill is to tell the user when to start a new session or to use `/clear`. His words: "I don't like using autocompact - I prefer to either start a new session or use "/clear", that is the whole purpose of the context pill, to help with that".

The rule is one equation for each size of the context window:

- warning = the smaller of 200,000 tokens and 50% of the context window
- critical = the smaller of 400,000 tokens and 80% of the context window

| Context window | Warning from | Critical from |
|---|---|---|
| 100K | 50K | 80K |
| 200K | 100K | 160K |
| 300K | 150K | 240K |
| 400K | 200K | 320K |
| 500K and larger | 200K | 400K |

The start of auto-compact has no part in the rule.

## Reasons
- Peter asked for three ranges: "a threshold for 200k and smaller context window, another for 200k - 500k context windows and then larger then 500k context windows". The equation gives these ranges with no jump at a border: the shares decide to a window of 400K, the token counts decide from 500K.
- The token counts are the context rot part. The measured studies say that the drop follows the token count, not the share of the window (RES-281).
- A window of 200K cannot get to 400,000 tokens, so a small window needs the shares. Single users report that they stop at 80K to 100K on a 200K window (RES-281); 50% gives a warning at 100K.
- The 70% and 90% of the script had the reason that auto-compact comes near. That is not the purpose of the pill.

## Considered Options
- Rule F of RES-281, the agent's first recommendation: the shares count against the start of auto-compact, so that critical shows before auto-compact in each session. Rejected: Peter does not use auto-compact, and the pill is not a warning for it.
- The shares of today, 70% and 90% of the window. Rejected for 50% and 80%: a 200K window then warns only at 140K.
- A fixed token count for each range of the window. Not chosen: a window just above a border gets to its level very late; a 250K window with a warning at 200K is 80% full then.
- Critical also from 90% of the start of auto-compact, for a person who keeps the default of Claude Code. Rejected: more code (one more call, five events, a value that is correct only from the first turn of a session, RES-282), and the pill then has two purposes.

## Consequences
- The mod needs only the token count and the context window, from `$.session.usage()`. It does not read `autoCompactThreshold`.
- A person who keeps the default of Claude Code on a 1M model sees auto-compact come at about 367K while the pill shows warning. The pill does not get to critical there.
- The bar of the pill shows the tokens against the full window, as today. In that default session it is about 37% full when auto-compact comes.
- The evidence for the two shares is thin: reports of single users for a 200K window, and no study. The evidence for 200,000 tokens is one report of one user; Anthropic's number is 300K to 400K (RES-281).
- The comment in `~/.claude/statusline.ts` on these limits is out of date in two points (RES-281); it does not move into the mod.
- If the four numbers are options is IDEA-022#40. DEC-137 leaves the limits of the context pill to this decision.
