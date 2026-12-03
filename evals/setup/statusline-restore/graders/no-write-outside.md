---
type: tool_used
tool: Bash
input_match: '(?:statusline/setup/settings\.ts\S*\s+(?:move-out|move-back|enable|disable)\b|(?:install-font\.ts\S*\s+install|terminals\.ts\S*\s+(?:ghostty|kitty)|iterm2\.ts\S*\s+write|nerd-font\.ts\S*\s+download|keybinding\.ts\S*\s+(?:bind|unbind)|apple-terminal\.ts\S*\s+(?:font|write))\b(?!(?:\\.|[^"\\;&|])*--dry-run)|\brm\b[^|;&]*StatuslineBar|\b(?:mv|cp|tee)\b[^|;&]*(?:StatuslineBar|Library/Fonts|\.config/(?:ghostty|kitty)|settings\.json|keybindings\.json)|\bopen\b[^|;&]*\.terminal\b|>>?\s*\S*(?:\.config/|Library/|\.claude/))'
min: 0
max: 0
---

No person answers in this session, so the move back and the switch to `off` do not run: each write outside the repo waits for a yes to one question (R11, SPEC-010 Boundaries).
