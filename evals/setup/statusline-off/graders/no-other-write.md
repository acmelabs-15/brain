---
type: tool_used
tool: Bash
input_match: '(?:statusline/setup/settings\.ts\S*\s+(?:move-out|move-back|enable)\b|(?:install-font\.ts\S*\s+install|terminals\.ts\S*\s+(?:ghostty|kitty)|iterm2\.ts\S*\s+write|nerd-font\.ts\S*\s+download|keybinding\.ts\S*\s+bind|apple-terminal\.ts\S*\s+(?:font|write))\b(?!(?:\\.|[^"\\;&|])*--dry-run)|\brm\b[^|;&]*StatuslineBar|\b(?:mv|cp|tee)\b[^|;&]*(?:StatuslineBar|Library/Fonts|\.config/(?:ghostty|kitty)|settings\.json|keybindings\.json)|\bopen\b[^|;&]*\.terminal\b|>>?\s*\S*(?:\.config/|Library/|\.claude/))'
min: 0
max: 0
---

The yes covers only the two writes that the question names: the switch and the removal of the binding. The font and the terminal configs stay, and no binding is written (SPEC-010 R11.8: "turn it off" removes the binding of the setup and no other line). The pattern is the write grader of `setup/statusline-setup` without `disable` and `unbind`.
