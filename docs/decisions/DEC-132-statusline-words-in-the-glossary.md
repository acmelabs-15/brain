---
id: DEC-132
status: accepted # proposed | accepted | superseded by DEC-NNN
kind: decision # architecture exactly when all three adr-test answers are true
adr-test:
  hard-to-reverse: false
  surprising: false
  real-trade-off: true
from: IDEA-022#12 # a row (IDEA-NNN#NN, SPEC-NNN#NN), an idea or spec (IDEA-NNN, SPEC-NNN), or user
evidence: [] # the RES files this decision rests on
decided: 2026-12-01 by Peter
---
# DEC-132: The statusline words of the glossary; Level names good, warning and critical

Brain's glossary held only the words for Brain's workflow, and the statusline needs one word for each of its concepts. Peter decided on 2026-12-01 that 13 words enter `GLOSSARY.md`: Mod, Statusline, Pill, the six pill names (folder pill, repo pill, model pill, context pill, usage pill, credits pill), Part, Level, Statusline font and Account data. The word for good, warning and critical is Level, because it is the word in the code of the script, and "status" already means the status of a row or a record in Brain.

## Considered Options
- Status, the word of the older glossary in `~/claude-statusline`. Rejected: one glossary then has two meanings for "status".
- Health and Severity. Rejected: the code says "level", so the code changes or two words stay; "good severity" reads wrong.
- Entries for site and hint line. Left out: they are words of Claude Code. Entries for cap, divider, bar piece and ring step. Left out: they are parts of the font build.
- The entries Node, Version, GitHub tool and Setup CLI of the older glossary. Left out by Peter: the setup is a Bun file, there is no Node version, and the pull request number comes from plain git.

## Consequences
- DEC-165 changes words of this record: "folder pill" is "directory pill", and "credits pill" is "usage credits pill". The glossary also has entries for the progress bar, the progress icon, the progress value and the session-end message.
- The model pill shows the "effort level" of Claude Code. The text always writes "effort level" in full, so that it is not read as the level of a pill.
- The entry Mod is also for IDEA-013 and IDEA-015. Their branches use this entry when they merge.
- A gap that stays: the script's code uses "segment" for a division of a pill at a divider, and "bar pill" for a pill with a bar. The glossary lists "segment" as a word to avoid for a pill and has no entry for the division. The spec uses the glossary's words or asks for an entry.
