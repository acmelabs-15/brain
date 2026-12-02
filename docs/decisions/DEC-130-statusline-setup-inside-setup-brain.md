---
id: DEC-130
status: accepted # proposed | accepted | superseded by DEC-NNN
kind: decision # architecture exactly when all three adr-test answers are true
adr-test:
  hard-to-reverse: false
  surprising: false
  real-trade-off: true
from: IDEA-022#19 # a row (IDEA-NNN#NN, SPEC-NNN#NN), an idea or spec (IDEA-NNN, SPEC-NNN), or user
evidence: [RES-274, RES-269] # the RES files this decision rests on
decided: 2026-12-01 by Peter
---
# DEC-130: The statusline setup is a part of setup-brain, read on demand

A person needs a setup for the statusline: the font build, the lines for the terminal config, and the check for a `statusLine` command (DEC-124, DEC-128). Peter decided on 2026-12-01 that a skill does this setup, and he delegated the choice of its home to the agent: "maybe it just becomes part of the setup-brain skill - whatever makes the most sense". The agent first chose a skill of its own. Peter then asked: "should setup statusline be progressively disclosed content that is part of the setup-brain skill?" The agent agreed and changed its choice: the statusline setup is a reference file of setup-brain, which the skill reads only for a statusline request on Claude Code.

## Reasons
- setup-brain already works this way. It reads `MIGRATION.md` only for a migration and `ROOT-CLEANUP.md` only for a cleanup request.
- setup-brain already has a branch for one host and one machine: the Codex adapter with global scope writes to `~/.codex`. So a branch for Claude Code that writes to the font folder, the terminal config and the user settings is not new in kind.
- The plugin gets no new skill. The skill list, and the text that each session loads for it, stay as they are.
- A person has one setup entry for all of Brain, and the repo setup can offer the statusline in its final report with no pointer between two skills.

## Considered Options
- A skill of its own. This was the agent's first choice. Rejected: one more skill for a flow that a person runs one time for a machine, a second name to know, and a pointer between two skills. Its reason "each write of setup-brain is inside the repo" was wrong.
- A command of the Brain CLI alone. Rejected: the flow asks the person before each write outside the repo, and a question to the person belongs to a skill. The skill starts shipped Bun scripts for the steps that need no judgment.
- Docs only. Rejected by DEC-128: a skill tells the agent how to check for a `statusLine` command and how to ask.

## Consequences
- setup-brain gets one new reference file; the working name is `STATUSLINE.md`. The skill reads it in full only for a statusline request, and only on Claude Code. The repo steps of setup-brain do not run for that request.
- The description of setup-brain must also name the statusline, so that a request such as "set up the statusline" or "turn my old statusline on again" reaches the skill. The spec sets the words.
- The steps with a fixed result are Bun scripts that the skill starts: find the Nerd Font, build the statusline font, compute the terminal config lines, and read the `statusLine` entry (RES-274). The skill asks through ask-user-question before each write outside the repo.
- On Claude Code, the final report of the repo setup names the statusline setup when the statusline is not set up. The spec sets the condition.
- This is a change to a skill, so `docs/maintainers/changes.md` applies: the comparison of the old and the new skill bundle is in the plan.
