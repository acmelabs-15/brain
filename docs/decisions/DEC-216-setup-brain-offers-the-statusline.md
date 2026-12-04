---
id: DEC-216
status: accepted # proposed | accepted | superseded by DEC-NNN
kind: decision # architecture exactly when all three adr-test answers are true
adr-test:
  hard-to-reverse: false
  surprising: false
  real-trade-off: true
from: SPEC-010#30 # a row (IDEA-NNN#NN, SPEC-NNN#NN), an idea or spec (IDEA-NNN, SPEC-NNN), or user
evidence: [RES-270] # the RES files this decision rests on
decided: 2026-12-03 by Peter
---
# DEC-216: Setup-brain ends with the offer of the statusline, and its questions are short

The setup of the statusline started only on the request "set up the statusline". It asked a terminal question and then one plan question that listed each write (DEC-149, DEC-212), and it moved a person's own `statusLine` command out of the user settings (DEC-128). Peter decided a new flow on 2026-12-03, in the chat, in his own words:

"when you run "/setup-brain" it should do whatever steps it normally does to install - then when it's done should prompt you with the ask-user-question skill 'enable the brain statusline?' with yes/no options - if yes - check for already installed statusline by user - if yes - ask-user-question skill - you already have a statusline defined - to enable brain's i'll need to remove yours, proceed?' with yes/no and better prompt - if yes unless terminal needs to be installed, just run the setup/install steps - ask-user-question prompts should not be long - concise and clear"

The flow:

1. `/setup-brain` runs its normal steps.
2. At its end it asks one question through ask-user-question: enable the Brain statusline, yes or no.
3. On a yes, it checks for a statusline of the person's own.
4. With one, it asks one more question, yes or no: the Brain statusline takes its place.
5. On a yes, the setup runs its steps with no more question. The one exception is a terminal that must be installed first.
6. Each question is short, concise and clear.

One step changed by a second answer. The words of step 4 said that the setup removes the person's statusline. That stood against DEC-215: the command is in the user settings, so a removal takes it away in each project. Peter then chose, in the question dialog: "Brain replaces it here only". Nothing is removed. The mod draws over the command where the statusline is on (RES-270), and the person's own statusline shows in each other project. The command still runs there unseen.

What the agent reads into the flow, for the spec change; Peter did not say these:

- The plan question with the list of each write goes. The yes of step 2 covers the font file, the terminal config and the key binding. The last message lists each file that changed.
- The setup must know which terminals it configures, and it does not search for them (DEC-210). So the terminal question of DEC-212 stays, as one short question.
- The request "set up the statusline" still starts the same flow at step 3.

## Considered Options
- The setup removes the person's command from the user settings and keeps a copy. Not chosen: each project without Brain then has no statusline.

## Consequences
- Changes DEC-128: the setup moves no command, and the branch "put the old statusline back" has nothing to put back for a new setup.
- Changes DEC-149 and DEC-212: no plan question.
- The mod draws at the `StatusLine` site also while a command is set, when the statusline is on.
- The setup text, the settings script, the docs and the evaluation cases of the setup change. The plan gets new rows, with Peter's approval.
