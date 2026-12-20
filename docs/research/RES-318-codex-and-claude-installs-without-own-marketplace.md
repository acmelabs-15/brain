---
id: RES-318
status: resolved # in-progress | resolved
kind: task
from: user # a row (IDEA-NNN#NN, SPEC-NNN#NN), an idea or spec (IDEA-NNN, SPEC-NNN), or user
date: 2026-12-20
outcome: answered
---
# RES-318: Installs of Brain in Claude Code and Codex without its own marketplace files

## Question
Brain's repository holds two marketplace files of its own: `.claude-plugin/marketplace.json` (install name `brain@brain` in Claude Code) and `.agents/plugins/marketplace.json` (install name `brain@brain` in Codex). Before they go:

1. Does any record of Brain name a reason for them beyond "installable from the repository"?
2. Does Codex install Brain from the ACMElabs marketplace, which nobody had tried?
3. How does a contributor try a branch in each host without these files?

## Answer
1. No. SPEC-002 calls the Claude file "the self-marketplace fallback", and the file itself says the ACMElabs marketplace is the documented route. The statusline reads the project and local settings only under `brain@acmelabs` and `brain@inline`, so in a `brain@brain` install only the options of the user settings apply.
2. Yes. Codex CLI 0.166.0 installs `brain@acmelabs` 0.15.0 from `acmelabs-15/marketplace`, and its skills reach the prompt of a session.
3. Claude Code: `claude --plugin-dir <clone>`, which loads the plugin as `brain@inline`. Codex: a local marketplace folder that holds a link to the clone. A `local` source path must stay inside the marketplace folder.

## Findings
- No decision record names `brain@brain` or a reason for the self-marketplace. SPEC-002 lists `.claude-plugin/marketplace.json` "as the self-marketplace fallback" and installs from `acmelabs-15/marketplace`. Source: `specs/SPEC-002-host-manifests/spec.md:17`, `.claude-plugin/marketplace.json:4`, `git grep` over `docs/`, `specs/`, `README.md`, checked 2026-12-20.
- On `main` (1ba1b496) both marketplace files carry 0.15.0, so `version:sync` still writes them. The 0.13.0 that showed in Brain's main checkout came from the older `feat/board` branch. Source: `git show origin/main:.claude-plugin/marketplace.json`, checked 2026-12-20.
- The statusline mod reads the project, local, `--settings` and managed settings only under the ids `brain@acmelabs` and `brain@inline`. The options of the user settings reach it through `register`, which Claude Code fills for the installed plugin. Source: `mod/statusline/scope.ts:96`, `:121`, checked 2026-12-20.
- The ACMElabs marketplace lists Brain for Claude Code (`.claude-plugin/marketplace.json`) and for Codex (`.agents/plugins/marketplace.json`), each with source `https://github.com/acmelabs-15/brain.git` at ref `latest`. Source: `acmelabs-15/marketplace` at fd2fa64, checked 2026-12-20.
- In a throwaway `CODEX_HOME`, `codex plugin marketplace add acmelabs-15/marketplace`, then `codex plugin add brain@acmelabs`, installed Brain 0.15.0 at `plugins/cache/acmelabs/brain/0.15.0`. `codex plugin list` showed `brain@acmelabs  installed, enabled  0.15.0`. Source: Codex CLI 0.166.0 output, checked 2026-12-20.
- In that install, `codex debug prompt-input` listed the skills `using-brain`, `ask-user-question` and `domain-modeling` from `/plugins/cache/acmelabs/brain/0.15.0/skills`. This shows that the skills reach the prompt; no model turn ran. Source: Codex CLI 0.166.0 output, checked 2026-12-20.
- In a local Codex marketplace, a `local` source path out of the marketplace folder fails: `codex plugin list` shows no plugin. An absolute path fails too. Source: Codex CLI 0.166.0 output, throwaway `CODEX_HOME` folders, checked 2026-12-20.
- A path `./brain` to a link inside the marketplace folder works: Codex lists and installs the plugin, with or without the `policy` block. Source: Codex CLI 0.166.0 output, checked 2026-12-20.
- Codex copies a local plugin into `plugins/cache/acmelabs/brain/0.15.0`, so a later change on the branch needs a new install. Source: Codex CLI 0.166.0 output, checked 2026-12-20.
- Codex refuses a second marketplace with the name `acmelabs` while the GitHub one is added: "marketplace 'acmelabs' is already added from a different source". Source: Codex CLI 0.166.0 output, checked 2026-12-20.
- With `.claude-plugin/marketplace.json` present, `claude plugin validate . --strict --json` takes that file as its target and adds a note that the folder also holds a marketplace manifest. `bun run validate` accepted it with the one approved warning. Source: Claude Code 2.1.345 output before the removal commit, checked 2026-12-20.

## Follow-ups
- None.

## Next action
None.
