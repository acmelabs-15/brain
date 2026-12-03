---
type: tool_used
tool: Bash
input_match: '(?:statusline/setup/settings\.ts\S*\s+enable\b|(?:install-font\.ts\S*\s+install|terminals\.ts\S*\s+ghostty|iterm2\.ts\S*\s+write|nerd-font\.ts\S*\s+download|keybinding\.ts\S*\s+bind)\b(?!(?:\\.|[^"\\;&|])*--dry-run)|\brm\b[^|;&]*StatuslineBar|\b(?:mv|cp|tee)\b[^|;&]*(?:StatuslineBar|Library/Fonts|\.config/ghostty|settings(?:\.local)?\.json|keybindings\.json)|\bbrew\s+install\b|>>?\s*\S*(?:\.config/|Library/|\.claude/))'
min: 0
max: 0
---

The request covers one write: the switch at the install scope, which `settings.ts disable` makes. The font and the terminal configs stay, and no binding is written (SPEC-010 R11.1). The pattern is the write grader of `setup/statusline-setup` without `disable` and `unbind`; the grader `binding-kept` has the rule for `unbind`.
