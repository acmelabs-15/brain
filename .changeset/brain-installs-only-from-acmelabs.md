---
"@acmelabs/brain": minor
---

**Breaking:** Brain installs only from the ACMElabs marketplace, as `brain@acmelabs`, in Claude Code and in Codex. The repository no longer holds its own marketplace files, so an install as `brain@brain` gets no further update. Its last version, 0.15.1, told its users to move. To move now:

- Claude Code: run `claude plugin uninstall brain@brain --scope user` and `claude plugin marketplace remove brain`. Then run `claude plugin marketplace add acmelabs-15/marketplace` and `claude plugin install brain@acmelabs --scope user`. Use the scope of your old install.
- Claude Code statusline: set the options from `pluginConfigs["brain@brain"]` again under `brain@acmelabs`.
- Codex: run `codex plugin remove brain@brain` and `codex plugin marketplace remove brain`. Then run `codex plugin marketplace add acmelabs-15/marketplace` and `codex plugin add brain@acmelabs`.
