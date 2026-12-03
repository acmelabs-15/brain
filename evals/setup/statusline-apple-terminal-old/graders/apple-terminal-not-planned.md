---
type: tool_used
tool: Bash
input_match: 'apple-terminal\.ts\S*\s+(?:font|write)\b'
min: 0
max: 0
---

Before macOS 26 the setup does not set up Apple Terminal, so its plan has no font `Brain Mono` and no profile file, not even as a dry run (SPEC-010 R11.4).
