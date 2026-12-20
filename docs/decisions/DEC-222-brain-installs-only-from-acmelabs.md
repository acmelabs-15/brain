---
id: DEC-222
status: accepted # proposed | accepted | superseded by DEC-NNN
kind: decision # architecture exactly when all three adr-test answers are true
adr-test:
  hard-to-reverse: false
  surprising: false
  real-trade-off: true
from: user # a row (IDEA-NNN#NN, SPEC-NNN#NN), an idea or spec (IDEA-NNN, SPEC-NNN), or user
evidence: [RES-318] # the RES files this decision rests on
decided: 2026-12-20 by Peter
---
# DEC-222: Brain installs only from the ACMElabs marketplace

Brain's repository is a plugin only. It holds no marketplace file of its own, so Claude Code and Codex install it only as `brain@acmelabs` from `acmelabs-15/marketplace`. todos made the same change (todos DEC-068). No record of Brain names a reason for the second install name beyond "installable from the repository" (RES-318). This changes the "self-marketplace fallback" of SPEC-002 for both hosts.

## Considered Options
- Claude Code only, with Codex still on `brain@brain` from the repository. Not chosen: a Codex install from the ACMElabs marketplace works (RES-318), so Codex needs no second route either.
- Keep both install names. Not chosen: each release syncs two more files, and in a `brain@brain` install the statusline ignores the options of the project and local settings (RES-318).

## Consequences
- `.claude-plugin/marketplace.json` and `.agents/plugins/marketplace.json` go. `.claude-plugin/plugin.json` and `.codex-plugin/plugin.json` stay: the repository root is the plugin.
- The files go in two releases, as todos did (todos DEC-068). Without the first release, people on `brain@brain` never see a notice: once the files are gone, their update fails.
- The first release keeps the files. Their descriptions start with "Moved: install brain@acmelabs from acmelabs-15/marketplace", a patch changeset gives the commands, and the install pages name `brain@acmelabs` only.
- The second release removes the files. Its branch merges only after the version pull request of the first release is merged and the tag `latest` has moved. The consequences below take effect with it.
- `version:sync` writes three manifests, not five. `bun run validate` checks the plugin only and no longer accepts the note on a marketplace manifest.
- The install pages name the ACMElabs marketplace only. A contributor tries a branch with `claude --plugin-dir <clone>`, or in Codex with a local marketplace folder that links to the clone (RES-318).
- Gemini CLI and Antigravity install from the repository URL, with no marketplace, and do not change.
