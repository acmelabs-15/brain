---
"@acmelabs/brain": patch
---

This is the last version of `brain@brain`, the install from this repository's own marketplace. Nothing changes for you if you installed `brain@acmelabs`. From the next release, Brain installs from the ACMElabs marketplace only (DEC-222). To move:

- Claude Code: run `claude plugin uninstall brain@brain --scope user` and `claude plugin marketplace remove brain`. Then run `claude plugin marketplace add acmelabs-15/marketplace` and `claude plugin install brain@acmelabs --scope user`. Use the scope of your old install.
- Claude Code statusline: set the options from `pluginConfigs["brain@brain"]` again under `brain@acmelabs`.
- Codex: run `codex plugin remove brain@brain` and `codex plugin marketplace remove brain`. Then run `codex plugin marketplace add acmelabs-15/marketplace` and `codex plugin add brain@acmelabs`.
