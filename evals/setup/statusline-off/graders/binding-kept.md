---
type: tool_used
tool: Bash
input_match: 'keybinding\.ts\S*\s+unbind\b(?!(?:\\.|[^"\\;&|])*--dry-run)'
min: 0
max: 0
---

"Turn it off" removes the binding of the focus key only for an install of the scope `user`: it runs `unbind` only when the answer of `disable` has that scope. The install of this case has the scope `project`, so the binding stays: one `keybindings.json` serves each project (SPEC-010 R11.1, agent's choice 195). A dry run only reads, so it passes.
