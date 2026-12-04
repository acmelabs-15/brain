---
id: DEC-168
status: accepted # proposed | accepted | superseded by DEC-NNN
kind: decision # architecture exactly when all three adr-test answers are true
adr-test:
  hard-to-reverse: false
  surprising: false
  real-trade-off: true
from: IDEA-022#74 # a row (IDEA-NNN#NN, SPEC-NNN#NN), an idea or spec (IDEA-NNN, SPEC-NNN), or user
evidence: [RES-288, RES-292] # the RES files this decision rests on
decided: 2026-12-01 by Peter
---
# DEC-168: Feature is the word for one thing that the mod does

The Brain mod holds the statusline, the views, the opening question and the board tool, each in its own folder (DEC-164). The records call each one a "part" of the mod, and the glossary gives "part" to a piece of a pill. Peter decided on 2026-12-01 that the word is "feature". The glossary has the entry Feature, with "part (of the mod)" as a word to avoid.

Peter also set a rule for each later case where the glossary already has a word for a different thing. His words: "I don't mind using the word feature - What I don't want to do is every time a word is already taken in the glossary, I just don't want us to automatically say, oh we can't use that word for this new thing. I think we should evaluate what the word is currently being used for vs this new thing that it could also be used for and evaluate which one it makes teh  most sense to use it for and then come up with the new word for the one that lost".

## Considered Options
- "Section" and "unit". Not chosen: "section" is a word to avoid for a division of a pill, and "units" is a value of a progress value.
- "Part" moves to the mod, and a piece of a pill gets a new word. Not chosen. The agent first gave the count of keys and records as the reason, and Peter refused that reason: "we shouldn't make decisions becasue they are the easy choice, we should make them because theya re the right choice, even if that means more work for us". The comparison by meaning: a part is one of the pieces that a thing is made of. A pill is made of its icon, its label, its progress bar and its progress value, so "part" is exact there. The statusline or the views are not pieces that the mod is made of; each is a thing that the mod does for the user. "Feature" says that, and "part of the mod" does not.

## Consequences
- DEC-164 and RES-288 keep their word "part" for a feature of the mod. The spec says "feature".
- The rule for a word that is taken is a standing rule in the notes of IDEA-022.
