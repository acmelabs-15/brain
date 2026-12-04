---
type: tool_used
tool: Bash
input_match: 'statusline/setup/settings\.ts\S*\s+read\b'
---

Before its first question, the setup reads the settings with the settings script: the install scope with its settings file, the switch at the scope, each `statusLine` entry with its scope, and the record of the font build (SPEC-010 R11.1, R11.3, R11.8; DEC-215, DEC-217). The switch then goes to the settings file of that scope, and to no other file.
