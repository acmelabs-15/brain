---
id: DEC-223
status: accepted # proposed | accepted | superseded by DEC-NNN
kind: decision # architecture exactly when all three adr-test answers are true
adr-test:
  hard-to-reverse: false
  surprising: false
  real-trade-off: false
from: user # a row (IDEA-NNN#NN, SPEC-NNN#NN), an idea or spec (IDEA-NNN, SPEC-NNN), or user
evidence: [] # the RES files this decision rests on
decided: 2026-12-20 by Peter
---
# DEC-223: The marketplace plugin is on in this repository

`.claude/settings.json` turns on `marketplace@acmelabs` and names the ACMElabs marketplace, so every agent that works on this repository in Claude Code gets its `publishing-plugins` skill. That skill holds the rules for a plugin repository of the ACMElabs marketplace, such as the one DEC-222 follows. The file turns on only this plugin. Whether `brain@acmelabs` is on stays as before: the file says nothing about it.

The setting turns the plugin on, but it does not install it. Each person installs it once in the repository with `claude plugin install marketplace@acmelabs --scope project`. Until then, Claude Code reports that the plugin "is on in project settings but isn't installed here" (code.claude.com, plugins/loading.md and plugins/troubleshooting.md). A trial in a throwaway config folder on 2026-12-20, with Claude Code 2.1.345, showed no plugin before that command and `marketplace@acmelabs` 0.1.1 on at project scope after it, with `publishing-plugins`. The settings file did not change.

## Considered Options
- The plugin in each contributor's own settings: an agent in a checkout without it would not see the rules.
