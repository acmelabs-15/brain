---
"@acmelabs/brain": minor
---

**Breaking:** Brain installs only from the ACMElabs marketplace, as `brain@acmelabs`, in Claude Code and in Codex. The repository no longer holds its own marketplace files, so an install as `brain@brain` gets no update after 0.15. To move in Claude Code, run `claude plugin uninstall brain@brain --scope user` and `claude plugin marketplace remove brain`, then `claude plugin marketplace add acmelabs-15/marketplace` and `claude plugin install brain@acmelabs --scope user`; use the scope of your old install. Set statusline options from `pluginConfigs["brain@brain"]` again under `brain@acmelabs`. To move in Codex, run `codex plugin remove brain@brain` and `codex plugin marketplace remove brain`, then `codex plugin marketplace add acmelabs-15/marketplace` and `codex plugin add brain@acmelabs`.
