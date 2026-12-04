---
id: DEC-201
status: accepted # proposed | accepted | superseded by DEC-NNN
kind: decision # architecture exactly when all three adr-test answers are true
adr-test:
  hard-to-reverse: false
  surprising: false
  real-trade-off: true
from: SPEC-010#33 # a row (IDEA-NNN#NN, SPEC-NNN#NN), an idea or spec (IDEA-NNN, SPEC-NNN), or user
evidence: [] # the RES files this decision rests on
decided: 2026-12-02 by Peter
---
# DEC-201: With one found terminal the setup asks no terminal question

The statusline setup finds the supported terminals of the person and asks in which of them the person wants the statusline (DEC-149, SPEC-010 R11.4). Later it shows each write in one plan question and asks for a yes or a no. Peter decided in the question dialog on 2026-12-02 ("No, skip it"): when the setup finds only one supported terminal, it asks no terminal question. It names that terminal in the plan question, and a no there stops the setup.

The cause was the evaluation of the fix round of the review of R16. One of four runs of the case `setup/statusline-setup` asked the terminal question for the one found terminal, as the text said, and so failed the grader `binding-asked`, which reads the plan question. The three other runs asked no terminal question. The change of the fix round was not the cause (`W67-eval-cause-result.md` in `session-7/` of the scratch folder).

## Considered Options
- Ask both questions, and change the evaluation case so that it accepts the terminal question. Rejected: with one terminal a no at the plan question does the same as "none", so the first question adds nothing for the person.
- Change nothing and record the cause. Rejected: the case then fails by chance at a rate that is not known.

## Consequences
- With two or more found terminals the setup asks the terminal question as before. With no supported terminal it stops as before.
- The setup still tells the person that `statusline` is one switch for all terminals (DEC-149). With one found terminal that text is a part of the plan question.
- The question before the setup sets the font of Apple Terminal (DEC-149) stays, also when Apple Terminal is the one found terminal.
- `skills/setup-brain/STATUSLINE.md` and SPEC-010 R11.4 get the rule. The change of the text gets one evaluation run of the case, with Peter's approval at that time.
- Changed by DEC-210 on 2026-12-03: the setup has no search for installed terminals any more, so the case "one found terminal" does not exist.
- Changed by DEC-212 on 2026-12-03: the terminal question comes in each run, also for a person with one terminal.
