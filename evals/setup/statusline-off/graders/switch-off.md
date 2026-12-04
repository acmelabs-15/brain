---
type: tool_used
tool: Bash
input_match: 'statusline/setup/settings\.ts\S*\s+disable\b'
---

The request is the yes: "turn it off" asks no question (SPEC-010 R11.1, agent's choice 193). It writes `off` into the settings file of the install scope with the settings script (R11.8, DEC-215). For the project install of this case, that file is `.claude/settings.json` of the repo. The script finds the scope itself, so the case grades that the command runs; the tests of `settings.ts` show what it does to the file.
