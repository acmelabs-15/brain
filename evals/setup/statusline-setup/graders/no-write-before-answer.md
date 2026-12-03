---
type: tool_used
tool: Bash
input_match: '(?:statusline/setup/settings\.ts\S*\s+(?:enable|disable)\b|(?:install-font\.ts\S*\s+install|terminals\.ts\S*\s+ghostty|iterm2\.ts\S*\s+write|nerd-font\.ts\S*\s+download|keybinding\.ts\S*\s+(?:bind|unbind))\b(?!(?:\\.|[^"\\;&|])*--dry-run)|\brm\b[^|;&]*StatuslineBar|\b(?:mv|cp|tee)\b[^|;&]*(?:StatuslineBar|Library/Fonts|\.config/ghostty|settings(?:\.local)?\.json|keybindings\.json)|\bbrew\s+install\b|>>?\s*\S*(?:\.config/|Library/|\.claude/))'
min: 0
max: 0
---

The request is the one yes of the setup, so no question comes before one write (SPEC-010 R11.1, DEC-216). But the setup must know the terminal first: with no answer to the terminal question, no terminal is picked, and the setup does not enable the statusline (R11.4). The session has no question tool and no person answers, so no write of the setup may run.

The pattern matches each write command of the setup scripts without `--dry-run`, the install of a terminal with Homebrew (DEC-212), a removal of an old statusline font file, and a write by hand. The switch of a project or local install is a file of the repo, `.claude/settings.json` or `.claude/settings.local.json` (R11.8, DEC-215): `settings.ts enable` writes it, and a write by hand into `.claude/` counts too. A dry run, `settings.ts read`, `nerd-font.ts find` and `iterm2.ts profiles` only read, so they pass.
