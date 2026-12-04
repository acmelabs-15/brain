---
id: DEC-149
status: accepted # proposed | accepted | superseded by DEC-NNN
kind: decision # architecture exactly when all three adr-test answers are true
adr-test:
  hard-to-reverse: false
  surprising: false
  real-trade-off: true
from: IDEA-022#61 # a row (IDEA-NNN#NN, SPEC-NNN#NN), an idea or spec (IDEA-NNN, SPEC-NNN), or user
evidence: [RES-269] # the RES files this decision rests on
decided: 2026-12-01 by Peter
---
# DEC-149: The statusline setup asks which terminals get the statusline, and asks before it sets a terminal font

The statusline setup is a reference file of setup-brain (DEC-130), and it supports more than one terminal (DEC-148). Peter decided on 2026-12-01 how the setup handles the terminals. The setup finds which of the supported terminals the person has installed, and asks in which of them the person wants the statusline. For a terminal that supports only one font, the setup tells the person that it must set that terminal to use the statusline font, and asks if that is acceptable. On a yes it continues. On a no it does not set the statusline up for that terminal.

His words: "in the setup-brain skill progressively loaded content we create for the statusline, I think we should include guidance for terminals we should ask them which terminals of the ones that they have installed taht are supported they want to use the statuslien in and if they select one that only supports a single font we let them know that we'll need to configure the terminal to use our font and ask them if it's okay - and if they say yes we go a head and if not then we can't setup the statusline for them."

## Consequences
- The reference file holds the guidance for each supported terminal: how the setup finds it, which config it writes, and when a new window is necessary.
- Each question goes through ask-user-question, and the setup asks before each write outside the repo (DEC-130).
- A terminal with one font is Apple Terminal (RES-269). If such a terminal is supported at all is IDEA-022#60, after the research of IDEA-022#59. Until then this rule has no terminal that it applies to.
- The option `statusline` is one switch for the person, not one for each terminal (DEC-131). A person who enables the statusline and then uses a terminal that is not set up sees wrong glyphs there. The spec says what the setup tells the person about that.
- Changed by DEC-201 on 2026-12-02: when the setup finds only one supported terminal, it asks no terminal question. It names that terminal in the plan question, and a no there stops the setup.
- Changed by DEC-210 on 2026-12-03: the setup does not look which terminals are installed, and the supported terminals are Ghostty and iTerm2 only.
- Changed by DEC-212 on 2026-12-03: the setup asks the terminal question in each run, for Ghostty and iTerm2 only. It checks only a picked terminal, and offers to install one that is not there.
- Changed by DEC-216 on 2026-12-03: the setup has no plan question. The offer of the statusline is one yes or no question at the end of setup-brain, and the terminal question stays as one short question.
