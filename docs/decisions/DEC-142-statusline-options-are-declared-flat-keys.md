---
id: DEC-142
status: accepted # proposed | accepted | superseded by DEC-NNN
kind: architecture # architecture exactly when all three adr-test answers are true
adr-test:
  hard-to-reverse: true
  surprising: true
  real-trade-off: true
from: IDEA-022#35 # a row (IDEA-NNN#NN, SPEC-NNN#NN), an idea or spec (IDEA-NNN, SPEC-NNN), or user
evidence: [RES-280, RES-267, RES-278] # the RES files this decision rests on
decided: 2026-12-01 by Peter
---
# DEC-142: Each statusline option is one declared flat key

## Context
The statusline has about 79 options (DEC-135, DEC-136, DEC-137, DEC-139). Claude Code permits only flat values for a plugin, under `pluginConfigs["brain@acmelabs"].options` in `settings.json`, and the plugin declares its options in `userConfig` of its manifest (RES-267). Each declared option is a row in `/config` and a field in the options dialog, which opens by itself when a person installs or enables the plugin (RES-280). Open was the form of the options.

## Decision
Peter decided on 2026-12-01: each option is one flat key, and the manifest declares each one. In `settings.json` a user writes one line for each option, for example `"statuslineContextBar": "off"`. The key names are for IDEA-022#10.

## Reasons
- Claude Code shows each option in `/config`, with its title, its description and, for a pick, its list of values. A user finds an option there by a search (RES-280).
- Claude Code checks each value. A wrong pick gets its default (RES-278).
- The behavior is documented. The form with keys that the manifest does not declare rests on behavior that the docs of Anthropic do not promise (RES-267).

## Alternatives
- Three declared main switches, and each detail option as a flat key that the manifest does not declare. This was the agent's recommendation: the dialog stays small for each Brain user, and no wrong value can stop the mod. Not chosen by Peter.
- One free text for each pill, which the mod reads itself (8 keys). Not chosen: long texts that are hard to edit, no list of values in `/config`, and a dialog with 8 empty inputs that shows no default (RES-280).

## Consequences
- The options dialog lists each of the about 79 fields for each person who installs or enables Brain, also for a person with no statusline. It is taller than a terminal, and in fullscreen rendering its view does not follow the cursor; PageDown and the mouse wheel move it (RES-280).
- The dialog opens again at each enable while a number or a free text has no stored value. An empty text never counts as stored. `Save` with no change stores the default of each pick, and a stored value wins over a later default of the plugin (RES-280). IDEA-022#53 decides what the setup stores.
- `/config` gets about 79 rows after the rows of Claude Code. A mod can hide rows there with `config.describe`, but not in the dialog (RES-280). IDEA-022#54 decides if the mod hides rows.
- A value that is not a number in a number option stops the full Brain mod at the next session start (DEC-134).
- The spec needs a repo test for the manifest: each default has the type of its field, and each pick default is in its list. `claude plugin validate` does not check the first point (RES-278).
- A new option of a later release shows no dialog and has its default (RES-280).
