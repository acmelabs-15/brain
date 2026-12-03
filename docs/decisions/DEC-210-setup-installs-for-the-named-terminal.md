---
id: DEC-210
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
# DEC-210: The rest of the statusline work is cut to what Peter uses

At the end of the session of 2026-12-03 the work on one evaluation case had grown into three repairs of the evaluation job on GitHub (row 72). Peter judged the checks and the setup logic as too much for a plugin that only he uses (his words: "I'm the only one using this", "this seems like an insane amount of work for just checking for what terminal is installed", "There's all this ... very extensive checking and testing going on"). He then decided the rest of SPEC-010 row by row, in the chat, and asked that the list is checked and not only agreed to.

What he decided:

1. **Row 33, the setup for Apple Terminal: no. Row 34, the checkpoint for Apple Terminal: no.** The supported terminals are Ghostty and iTerm2 ("we're just going to include ghosty and iterm2"). kitty, Apple Terminal and Linux are not supported.
2. **Row 72, the setup case of the evaluation: no.** Its branch is not merged.
3. **The evaluation workflow on GitHub goes, the whole file** `.github/workflows/evals.yml` ("The whole file", in the question dialog). An evaluation runs on Peter's Mac when he wants one.
4. **The setup has no search for installed terminals.** The statusline is a part of the plugin; the step that stays for a terminal is the font and the lines of its config.
5. **Row 30, the checkpoint of the setup and his switch: yes.** A person who has a `statusLine` command of their own gets guidance from the setup-brain skill; SPEC-010 R11.3 and DEC-128 have that decision, and the setup text has it built.
6. **Row 35, the docs: yes. Row 73, the new dialog (DEC-209): yes.**
7. **Row 37, the full checks, the review and the cleanup: yes, and not excessive. Row 38, the release checkpoint: yes.**

## Consequences
- Row 33 is built and merged since 2026-12-02. "No" means that the setup, the docs and the evaluation cases do not offer Apple Terminal any more; the cleanup takes its text, its script and its cases out.
- This changes DEC-149 and DEC-201 (no search, so no terminal question by a count), DEC-208 (the workflow that it changed is deleted; the federation rule of the repo stays unused) and the rules of SPEC-010 R11 and R14 that name kitty, Apple Terminal and Linux.
- With the workflow gone, the expired secret `ANTHROPIC_API_KEY` of the repo has no reader. Peter can delete it.
- The process gets lighter by the same decision: one test for each behavior, one repo check for each task, one look by Peter for each feature; no rehearsed tool set for a checkpoint, no run on his login and no evaluation run with a real model unless he asks.
- Changed by DEC-211 on 2026-12-03: the code of the cut is removed, not kept unused. The cut also takes the full font `Brain Mono` and the workflow `.github/workflows/statusline-setup.yml`, which this record does not name.
- Changed by DEC-212 on 2026-12-03: point 4 gets its rule. The setup asks which of Ghostty and iTerm2 it configures, checks only a picked terminal, and offers to install one that is not there (macOS only).
