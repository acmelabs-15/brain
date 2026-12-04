---
id: DEC-212
status: accepted # proposed | accepted | superseded by DEC-NNN
kind: decision # architecture exactly when all three adr-test answers are true
adr-test:
  hard-to-reverse: false
  surprising: false
  real-trade-off: true
from: SPEC-010 # a row (IDEA-NNN#NN, SPEC-NNN#NN), an idea or spec (IDEA-NNN, SPEC-NNN), or user
evidence: [] # the RES files this decision rests on
decided: 2026-12-03 by Peter
---
# DEC-212: The statusline setup asks which of Ghostty and iTerm2 it configures, and offers to install a picked terminal that is not there

DEC-210 took the search for installed terminals out of the setup and gave no rule for which terminal the setup then writes. Peter gave the rule on 2026-12-03, in the question dialog, in his own words: "use the ask-user-question skill to ask the user if the agent should configure any of the terminals for the statusline - they select which ones they want configured - only iterm2 and ghosttyy - skill provides the steps for the configuration - check for terminal - if not installed, all the skill needs to provide are the code snippets for installing the specific terminal ... if not installed hvae the agent use teh ask-user-question to ask the user if they want the agent to install the terminal - if yes it does - if no it bails - if installed/after install step - what to add to the terminal config file and where it is - and that's it." On the platform: "just do mac only - yes it should include the building/installing of any fonts that are required for the statusline to work correctly".

What he decided:

1. **The setup asks which terminals it configures:** Ghostty, iTerm2, the two, or none. It asks in each run, with the question tool.
2. **A check of a picked terminal only.** The setup checks that the app of a picked terminal is there. It does not look for other terminals and counts nothing.
3. **A picked terminal that is not there:** the setup asks if it installs the app. On a yes it runs the install command of the setup text. On a no it stops for that terminal.
4. **The install commands are for macOS only.** The agent's choice, which Peter saw in the question: the Homebrew install of each app; with no Homebrew the text names the download page and stops for that terminal.
5. **Then the font and the config.** The setup builds and installs each font that the statusline needs, and writes the config of each picked terminal: which lines, and where the file is. The two built config writers (`terminals.ts` for Ghostty, `iterm2.ts` for iTerm2) stay as these steps; Peter did not correct this reading.
6. **With no terminal picked** the setup does not enable the statusline, as before.

## Considered Options
- The terminal that the session runs in, with no question. Not chosen.
- Always the two terminals, with a skip where a config is not there. Not chosen.
- Install commands for Linux too. Not chosen: Linux is cut (DEC-210, DEC-211).

## Consequences
- This changes point 4 of DEC-210: a check stays, but only for a terminal that the person picked.
- The count rule of DEC-149 and DEC-201 is gone: the terminal question comes in each run.
- The stop "with no supported terminal found" of the setup text goes. The stops that stay: no terminal picked, and a no to the install of the only picked terminal.
- An install is a new step that changes the person's machine. It needs its own yes, and the plan question names it.
- Changed by DEC-216 on 2026-12-03: the setup has no plan question. After the yes to the statusline it runs its steps with no more question; only the install of a terminal keeps its own question.
