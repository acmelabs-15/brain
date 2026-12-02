---
id: DEC-166
status: accepted # proposed | accepted | superseded by DEC-NNN
kind: decision # architecture exactly when all three adr-test answers are true
adr-test:
  hard-to-reverse: false
  surprising: false
  real-trade-off: false
from: IDEA-022#72 # a row (IDEA-NNN#NN, SPEC-NNN#NN), an idea or spec (IDEA-NNN, SPEC-NNN), or user
evidence: [RES-293] # the RES files this decision rests on
decided: 2026-12-01 by Peter
---
# DEC-166: A segment shows when it has content, and the default look is the look of today

DEC-163, point 6, says: "A segment with no icon and the label `none` does not show." By default six segments have no icon and the label `none`: the branch segment, the effort segment, the three reset segments and, when a user sets its label to `none`, the fast segment. The first five show their data in the script of today, so the sentence had two readings (RES-293, follow-up 1). Peter decided on 2026-12-01 that the statusline with each option at its default looks exactly as the statusline of today. His words: "i want the default statusline to look exactly like it does today - my feeling is that just like all of the none plugin settings, if they are not defined in the settings.json they take a default value - we should do the same".

So the rule has two parts:

- A segment with data shows while its switch is on and its data is there, with or without an icon and a label. These are the branch segment, the effort segment, the three reset segments, and the total segment and the reloads segment of the usage credits pill.
- The fast segment has no data of its own. It shows only while fast mode is on in the session, its switch is on, and it has an icon or a label. The sentence of DEC-163 holds only for this segment.

Peter corrected the first form of the rule, "a segment shows when it has data, an icon or a label", in the next dialog: "this I don't think fully covers everything - the fast segment is only shown when 'fast mode' is enabled."

## Considered Options
- The sentence is a rule for each segment. Rejected: the five segments with data then do not show by default, and the look of today is gone.

## Consequences
- The agent's reading: Peter gave the condition and did not pick an option in the dialog. Only the rule above meets his condition.
- An option that `settings.json` does not hold has its default (DEC-134, DEC-142), and each default gives the look of today, with the exceptions that a decision names (DEC-165, the notes on the table of RES-293).
- The spec has one check for it: the mod with each option at its default draws the same pills as `~/.claude/statusline.ts` for the same input, with the exceptions that a decision names.
