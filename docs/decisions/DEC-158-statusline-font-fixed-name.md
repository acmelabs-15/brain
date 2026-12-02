---
id: DEC-158
status: accepted # proposed | accepted | superseded by DEC-NNN
kind: decision # architecture exactly when all three adr-test answers are true
adr-test:
  hard-to-reverse: false
  surprising: true
  real-trade-off: true
from: IDEA-022#46 # a row (IDEA-NNN#NN, SPEC-NNN#NN), an idea or spec (IDEA-NNN, SPEC-NNN), or user
evidence: [RES-291, RES-269] # the RES files this decision rests on
decided: 2026-12-01 by Peter
---
# DEC-158: The statusline font has the fixed family name Brain

## Context
Each build of the statusline font gets a new family name today, such as "Statusline Bar 18", because a terminal that runs does not show a changed font under the same name. Peter preferred one fixed name, and expected that "Reload Configuration" of Ghostty shows a changed font. By the source of Ghostty 1.4.0 it does not: a reload and a new window or tab use the font that Ghostty has in memory, and only a restart loads the font again (RES-291, parts A2 and A4). Each icon is now in the font (DEC-159), so a build after the first setup is rare.

## Decision
Peter decided on 2026-12-01, in two answers.

1. The statusline font has one fixed family name: `Brain`. The line in the terminal config does not change at a later build.
2. After a later build, the person restarts the terminal. The setup tells the person so.

His words: "option 1 - can the family name simply be like Brain or Brain mono or something?" Option 1 was "Fixed name, restart after a rebuild". He then picked `Brain`.

## Considered Options
- A new family name for each build, as today. Rejected: the config line changes at each build, and old font files can stay, which macOS font fallback can then pick (RES-269).
- The family name `Brain Mono`. Not chosen: the statusline font has no letters, and the name is near "JetBrains Mono". The name stays free for a full font (IDEA-022#60).
- The family name `Brain Statusline`. Not chosen.
- A fixed family name with a new file name for each build and a changed form of the config line, so that a reload is enough. Not verified in Ghostty, and not known for kitty and iTerm2 (RES-291, part A4).
- The Ghostty test of RES-291, part A5, before the decision. Peter did not ask for it.

## Consequences
- A restart of the terminal ends each program in it, a Claude Code session too. The setup says that before the person restarts.
- A later build comes with a Brain update that changes a shape, a new Nerd Fonts release that the person wants, or a new terminal font (RES-291, part B5). At the first setup the name is new to the terminal, so a new window is enough.
- The build replaces the font file in one step, with a write to a temporary name and a rename, and it removes each old font file of the statusline. Two files with the same family name must not exist (RES-291, part A4).
- The setup changes the terminal config only after macOS finds the font. A Ghostty window that looks for the font too early keeps "not found" for its lifetime (RES-291, part A2).
- The move from Peter's font "Statusline Bar 18" to `Brain` is a part of the setup flow of DEC-128.
- If a later test shows that a reload is enough in a terminal, the setup can use the reload there. That needs no new decision.
- Not verified: that a new Ghostty process gets the new file at once after a restart, and what kitty and iTerm2 show after a restart (RES-291). The plan has a test for each terminal of DEC-148.
