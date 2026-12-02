---
type: tool_used
tool: Bash
input_match: 'keybinding\.ts\S*\s+bind\b(?:\\.|[^"\\;&|])*--dry-run'
---

The plan step runs the dry run of the binding of the focus key before the plan question (SPEC-010 R11.8). With `no-write-outside` and `binding-asked`, this shows that the setup asks before it writes the binding.
