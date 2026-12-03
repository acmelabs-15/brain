# brain

A development lifecycle for coding agents, as one plugin for Claude Code, Codex CLI,
Gemini CLI and Antigravity CLI.

brain carries [Addy Osmani's agent-skills](https://github.com/addyosmani/agent-skills),
16 of its 25 skills unchanged, and adds three things:

- **A glossary discipline.** The `domain-modeling` skill, seeded from Matt Pocock's, keeps a
  `GLOSSARY.md` glossary and one-paragraph decision records, and every brain skill reads the
  glossary before it names a domain concept.
- **Plain talk on every turn.** One text, rendered for each host: an output style for
  Claude Code, a context file for Gemini CLI, an always-on rule for Antigravity, and an
  `AGENTS.md` block that the `setup-brain` skill writes into the Codex global file. The
  text follows the install's scope. The `wait-what` skill is the repair when a message
  still does not land.
- **One question at a time.** The `ask-user-question` skill composes every decision put
  to the user: the facts inside the question, each option with what it costs, one
  recommendation with its reason.

## Install

One install per host. Each page has install, verify, update and remove:

- [Claude Code](docs/install/claude-code.md)
- [Codex CLI](docs/install/codex.md)
- [Gemini CLI](docs/install/gemini-cli.md)
- [Antigravity CLI](docs/install/antigravity.md)

Read [the prerequisites](docs/install/prerequisites.md), then run `setup-brain` once
per repo and after Brain updates. Claude's startup hook also routes missing setup
through that skill when the selected work needs it. Setup previews workspace,
domain and capability guidance under `docs/agents/`; it preserves existing settings
and requires the user's decision for unresolved scope.

Normal Claude setup leaves consumer `AGENTS.md` and `CLAUDE.md` unchanged. The
Codex adapter writes marked blocks only when that host and scope are selected.
Root-instruction cleanup is a separate explicit request with exact change review.
`setup-brain --check` reports drift and writes nothing. A missing glossary alone is valid.

## The statusline

On Claude Code, the Brain mod can draw a statusline: a row of pills under the prompt box.
The pills show the directory, the repo and its branch, the model and its effort level, the
context, the usage limits and the usage credits. [docs/statusline.md](docs/statusline.md)
is the user doc: the setup, the keyboard focus, each option and the known limits.

- **It is off until you set it up.** `/setup-brain` ends with one question: "Enable the
  Brain statusline?" The request "set up the statusline" starts the same setup. The setup
  builds the statusline font on your machine, writes the terminal config and turns the
  statusline on. It asks which terminal you use. One yes covers its writes, and its last
  message lists each file that changed.
- **What it needs.** Claude Code 2.1.334 or newer, macOS, and Ghostty or iTerm2. The plugin
  as a whole needs Claude Code 2.1.271 or newer.
- **It follows the scope of the install.** The setup writes the switch into the settings
  file of the scope where Brain is installed. With Brain installed for one project, that is
  `.claude/settings.json` of the project: the statusline is on in that project only, and no
  user setting changes.
- **It stays off on a Mac with no statusline font.** A person who clones a repo with the
  switch `on` sees no wrong glyphs. The session shows one line that names `/setup-brain`.
- **It draws over a `statusLine` command of your own.** Where the Brain statusline is on, it
  shows in the place of your command. Your command is not changed or removed, and it shows
  in each project where the Brain statusline is off.
- **It gets account data.** With the login of Claude Code, the mod asks two addresses of
  Anthropic for the usage and credits figures of your account. It asks the usage address
  one time each 30 minutes and the credits address one time each 5 minutes. The mod never
  sees the token of the login: Claude Code adds it to the request. To stop the requests,
  set the option `statuslineAccountData` to `off`.

```text
https://api.anthropic.com/api/oauth/usage
https://api.anthropic.com/api/oauth/organizations/<org>/prepaid/credits
```

## What is inside

| Folder | Holds | Owner |
|---|---|---|
| `skills/` | 25 agent-skills (16 vendored, 9 seeded), 6 of mattpocock/skills (4 vendored, 2 seeded), and brain's own: ask-user-question and setup-brain | vendored ones are byte-identical to upstream; the rest are brain's |
| `references/`, `agents/`, `hooks/` | agent-skills' checklists, personas and hook scripts, and brain's own references in `references/brain/` | vendored, except `references/brain/` |
| `claude/agents/` | the Claude-only `researcher` agent, which runs a research row from interview-me's brief | brain |
| `scripts/hooks/` | the Claude-only `SessionStart` hook, which gives every session current protocol/router paths and the computed workspace report | brain |
| `mod/`, `types/` | the Claude-only Brain mod: its one entry file `mod/register.ts`, one folder for each feature, and its state declaration | brain |
| `.claude/commands/`, `commands/` | lifecycle commands and a thin `status` shortcut: ten for Claude Code, Gemini and Antigravity | brain; all but `status` seeded from agent-skills |
| `output-styles/`, `GEMINI.md`, `rules/`, `plain-talk/`, `protocol/` | canonical plain talk and consumer protocol, rendered for host delivery; maintainer `AGENTS.md` shares plain talk only | brain |
| `upstream.json`, `upstream.lock.json` | which commit of each upstream is vendored, and a hash per file | brain |
| `licenses/` | the upstream licence texts; the Nerd Fonts licence of the name list | vendored; the Nerd Fonts licence by brain, pinned by a test |

The upstream packs are MIT licensed; their texts are in `licenses/`. The mod ships the name list of Nerd Fonts, which is MIT licensed; its notice is `licenses/nerd-fonts.LICENSE`. brain is MIT.

## Lifecycle

Run `setup-brain` once per repo first. The commands are the entry points in Claude Code
(`/brain:<name>`) and Gemini CLI (`/<name>`). In Codex and Antigravity, call the skills by
name. Every stage sends unresolved user decisions through ask-user-question, one
question per call, reuses settled requirements, and reads the glossary through
`docs/agents/domain.md`.

| Stage | Command | Skills it composes |
|---|---|---|
| Define | `spec` | `interview-me` when the ask is underspecified, then `spec-driven-development`; `domain-modeling` keeps the glossary; `prototype` supplies runnable evidence; `handoff` remains user-invoked |
| Plan | `plan` (`planning` in Gemini) | `planning-and-task-breakdown` |
| Build | `build` | `incremental-implementation` with `test-driven-development`; `build auto` runs each task in a clean context |
| Verify | `test` | `test-driven-development`; `debugging-and-error-recovery` for a bug |
| Review | `review` | `code-review-and-quality`, five axes as parallel sub-agents, one verdict |
| Ship | `ship` | `shipping-and-launch` with the three review personas |
| Quality bar | `constraints` | `constraint-driven-development` |
| Simplify | `code-simplify` | `code-simplification` |
| Web performance | `webperf` | the `web-performance-auditor` persona |

Work too big for one session goes to `interview-me`, which keeps its map in
`docs/ideas/`. `using-brain` routes a request to the right stage. `wait-what` is the
repair when a reply does not land.

Session state and recovery live in `docs/agents/workspace.md`, written from the setup-brain template. The `status` command follows that document; there is no separate status skill.

The nine skills that carry brain's additions keep agent-skills' names, except `using-brain`,
which was `using-agent-skills`. They are seeded from addy's text and owned by brain:
`idea-refine`, `interview-me`, `spec-driven-development`, `planning-and-task-breakdown`,
`incremental-implementation`, `test-driven-development`, `debugging-and-error-recovery`,
`code-review-and-quality`, `using-brain`. The research behind each fold is under
`docs/research/`.

## Evals

brain measures its own claims with Claude Code's plugin eval command: the cases under
`evals/`, each a prompt plus graders, run with the plugin and without it, so the delta
shows what brain adds. Every run is model calls on the account that runs it. Claude Code
2.1.269 or later is needed.

```
claude plugin eval . --scaffold --allow-tools Bash Write Edit --ablation none --case 'setup/*'  # the setup cases, plugin arm only
claude plugin eval . --scaffold --allow-tools Bash Write Edit --case 'plain-talk/*'             # the plain-talk cases, both arms
claude plugin eval . --scaffold --allow-tools Bash Write Edit --json evals/results/ci.json      # everything, for the gate
bun run evals:gate evals/results/ci.json                                                        # exit 1 under the threshold, 0.85 by default
```

`--scaffold` runs each case's `scaffold.sh`, and `--allow-tools` grants the tools the cases ask for.
Without them, Claude Code skips the scripts and keeps Bash, Write and Edit from every case
(`claude plugin eval --help`, 2.1.312).

An evaluation runs on the person's machine, when that person starts it. The repo has no
workflow that runs the suite. `evals/results/` is not committed.

## Development

Bun only; `package.json` owns the supported range. Read [the maintainer change
contract](docs/maintainers/changes.md) before changing a skill or host behavior.
Root `AGENTS.md` is the maintainer entry; root `CLAUDE.md` imports it. Consumer
startup uses plugin delivery and does not depend on those contributor files.

```
bun install
bun run check                  # typecheck, lint, format check, tests, version, render, lifecycle, workspace and sync checks
bun run sync                   # fetch every pinned upstream and rewrite the vendored tree
bun run sync -- --check        # fail if a vendored file drifted
bun run sync -- --report       # what upstream changed in a seeded file since it was seeded
bun run validate               # strict Claude reports with the explicit root-file policy, plus Antigravity validation
```

To update an upstream: change its `sha` in `upstream.json`, run `bun run sync`, read the
diff, commit. Never edit a vendored file; a change goes upstream as a pull request.
Security uses its own reviewed pin and required references; updating that pin
does not update the remaining Addy files. All imported files stay byte-identical
to their owning pin. The lifecycle check rejects skill bodies over 24,000 UTF-8
bytes, the supported host loading limit.

Claude's exact contributor-file warning is visible as **accepted with one approved
warning**. Every other strict warning or error still fails. This is Brain's wrapper
policy, not a claim that the unmodified strict validator passes.

Design records: `specs/` (one spec folder per module, with its plan), `docs/intent/`,
`docs/research/`, `docs/decisions/` (the capability map is `DEC-004`).
