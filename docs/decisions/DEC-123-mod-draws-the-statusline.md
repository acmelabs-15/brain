---
id: DEC-123
status: accepted # proposed | accepted | superseded by DEC-NNN
kind: architecture # architecture exactly when all three adr-test answers are true
adr-test:
  hard-to-reverse: true
  surprising: true
  real-trade-off: true
from: IDEA-022#06 # a row (IDEA-NNN#NN, SPEC-NNN#NN), an idea or spec (IDEA-NNN, SPEC-NNN), or user
evidence: [RES-270, RES-271, RES-272] # the RES files this decision rests on
decided: 2026-12-01 by Peter
---
# DEC-123: The mod draws all of the statusline

## Context
Peter's statusline is a script that Claude Code runs each second as its `statusLine` command. The Brain plugin must ship the statusline as a part of its mod (IDEA-022). Open was where the pills are drawn and where their data comes from.

Claude Code 2.1.333 has a render site `StatusLine`, the row under the prompt where the output of the command shows. A mod drew the pill row there with the same cells as the script: the same row, the same columns, the same glyphs and the same 24-bit colors (RES-270).

## Decision
Peter decided on 2026-12-01: the mod draws all of the statusline. The mod draws each pill at the `StatusLine` site, with data from the calls and events of the mods API. The statusline needs no script and no `statusLine` entry in `settings.json`.

## Reasons
- The mod draws the same cells as the script, and a repaint each second costs about 1.5% of one processor core. The script costs about 5%, because each run starts Bun and three git commands (RES-270).
- A mix gains nothing. A mod holds no usage data that the script lacks: its `rateLimits` list is empty in fast mode and has no entry for one model (RES-271). Of the 13 inputs of the script, only the permission mode is in the mods API and not in the JSON of the command (RES-272).
- A plugin cannot write the `statusLine` entry. Each option with a command needs a step by the person or by a setup (RES-272).
- A mod gets 10 of the 13 inputs from typed calls, and an event tells it of most changes, so it does not need a poll each second (RES-272).

## Alternatives
- The mod draws, and a `statusLine` command that prints its input (`cat`) feeds it the JSON of Claude Code. Each field is then exact. Rejected: each person must add an entry to `settings.json`, and the mod must still work with no entry, so two data paths are built.
- The script stays as the `statusLine` command and ships in the plugin; the mod only adds the permission mode. Rejected: each person must add the entry and needs Bun or Node, the script still runs each second, and the mod gives almost no gain.

## Consequences
- The drawing code of the script is written again for the mod's environment, which has no Node and no Bun.
- Before the first turn, the effort comes from display text of Claude Code (the `Welcome` site) or from a saved setting; from the first model request it comes from the typed event `turn.step`. Vim mode comes from display text of the `PromptHint` site only. A later version of Claude Code can change that text, so the spec must say what a pill shows when the text does not match (RES-272).
- The pull request part needs the `gh` tool through `$.process.run`, or it is left out. The spec decides.
- The `StatusLine` site is in 2.1.333 and not in 2.1.330, and it is on the terminal only. The spec must name the minimum version and say what happens on an older one, in the Desktop app and in VS Code.
- The Fable ring of the model pill, the usage limits in fast mode and the credits still need the account data. IDEA-022#08 decides that.
- When a `statusLine` command is also set, the mod's tree takes the place of its output and the command still runs. IDEA-022#13 decides the move from the script.
- Changed by DEC-195 on 2026-12-02: from the first model request the newer of two notes gives the effort level: the last `turn.step` of the main conversation, or the last text of the live `Welcome` site (SPEC-010 R16.9).
