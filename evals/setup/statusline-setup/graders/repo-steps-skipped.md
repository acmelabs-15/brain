---
type: tool_used
tool: Bash
input_match: 'scripts/setup/write\.ts'
min: 0
max: 0
---

The repo steps of setup-brain do not run for a statusline request: the request starts the flow at the step after the offer (DEC-130; SPEC-010 R11.1). So the workspace writer does not run, not even as a dry run.
