# Brain work items: goal, branch gaps and evaluation brief

Dec 2, 2026 · @Peter Kloss

The Brain work items doc is the standard for what an idea, a spec and their tasks look like on disk. Branch `feat/board` moved the skills and docs toward it, but the code that creates, checks and reports those files still follows the old model. This doc states the goal, lists what changed, shows where the branch falls short, and gives an agent the brief for a full evaluation.

## The standard

Brain work items, at `/Users/peterkloss/Desktop/Brain_task_model.md`, is the standard. This table restates its rules so each one has a number; where the two differ, the work items doc wins. It names the fields, but for most of them it does not yet fix the value types (see Open points).

| # | Area | Rule |
| --- | --- | --- |
| S1 | Layout | An idea is a folder `docs/ideas/IDEA-NNN-<slug>/` with `idea.md` and `tasks/T01-<slug>.md`. A spec is a folder `docs/specs/SPEC-NNN-<slug>/` with `spec.md` and `tasks/T01-<slug>.md`. No `plan.md`, no `todo.md`, no root `specs/`, no tracker |
| S2 | Task index | `idea.md` and `spec.md` each hold a task index that the tool generates. Nobody edits it by hand |
| S3 | States | Ideas, specs, idea tasks and spec tasks all use six states: `blocked`, `ready`, `claimed`, `completed`, `failed`, `canceled` |
| S4 | How states move | An item is blocked while anything in its `blocked_by` is not completed, and that clears by itself. An idea is completed when its destination exists; a spec when its tasks are completed. There is no "held for a person" state: a review is a task assigned to the user |
| S5 | `blocked_by` | All four item types carry `blocked_by`. Agents set only `blocked_by`, on the item that waits. The tool shows "blocks" on the other item |
| S6 | Relations | Fields point backward and are named after what they point to. Spec: `idea:` (optional), `decisions:`, `blocked_by:`. Decision: `idea:`, `research:`. Task: `requirements:`, `design:`, `decisions:`, `blocked_by:`. The tool generates the other direction |
| S7 | Parent | A task has no parent field; its folder is its parent. Research reaches a spec or task only through decisions. A spec's `decisions:` lists only decisions made for that spec |
| S8 | Requirements | They live in `spec.md` under `## Success Criteria`, as `### REQ-NNN: <the ask>` with testable conditions under each |
| S9 | Task links | A task links, never copies: requirements by id and wiki link with the spec's full file name (`[[SPEC-009-workspace#REQ-003]]`), design elements (`DES-NNN`) and decisions (`DEC-NNN`). `brain check` confirms each linked file and heading exists |
| S10 | Versions | A spec's version is `version:` in frontmatter, never in its name. Cut ideas go under "Out of Scope (Deferred)". A change to a shipped spec is a delta spec in its own folder, folded back into the original once it ships |
| S11 | Build model | No phases and no precomputed waves. A checkpoint is an ordinary task that later tasks are blocked by. Workers pull the next ready task, up to the worker cap. The implementer and QA get the same task links |
| S12 | Decisions | Supersedes stays for now. Editing a decision in place is a later change |

## The goal

The update is complete when Brain reliably creates idea, spec and task files that match the standard, keeps them current, and rejects files that don't. In full, all nine conditions hold on one branch:

| # | Condition | What it means |
| --- | --- | --- |
| G1 | Create | Every path that creates an idea, a spec or a task (`brain new-doc`, the templates, the skills, the commands) produces files that match S1 to S10, through the tool and not by hand |
| G2 | Keep current | Every change of state or `blocked_by` goes through a tool command. That command rewrites the task file, works out blocked and ready again, and regenerates the task index |
| G3 | Check | `brain check` fails on any file that breaks the standard: folder, name, frontmatter fields and values, state, links, or a stale index |
| G4 | Report | `brain status` and the session-start hook read tasks and states, not map rows and plan rows |
| G5 | One description | Every skill, command, template, protocol text, `workspace.md`, the glossary, the README and the guides describe the same model in the same words. No live file names `plan.md`, `todo.md`, rows, waves, phases or the old statuses |
| G6 | Nothing lost | Behaviour the old files carried still exists, restated in the new model: the parallel build rules, `brain new-doc`, `brain check`, questions through ask-user-question, the `workspace.md` lookup, the plain-talk block in sub-agent prompts |
| G7 | Migrated | Brain's own ideas and specs are in the new layout. setup-brain's migrate mode moves a layout 2 repo to it, and the layout version goes up |
| G8 | Proven | The tests and evals assert the new model. `bun run check` and `bun run validate` pass. A changeset describes the change |
| G9 | Decided | Every open point in the standard has an answer from Peter, recorded as a decision |

## Files changed on feat/board

Fourteen files on the branch came from docs written in this chat. All of them are in commit `e7a779c4` ("Cleanup"), compared here with `main` at `dfcab49b`. The mapping is by file and content; nobody has compared each file with its doc line by line.

| Repo file | Change | Local file | How it was made |
| --- | --- | --- | --- |
| `skills/interview-me/SKILL.md` | Modified | `/Users/peterkloss/Dev/ACMElabs/brain/skills/interview-me/SKILL.md` | A new rewrite in Addy's skill format |
| `skills/spec-driven-development/SKILL.md` | Modified | `/Users/peterkloss/Dev/ACMElabs/brain/skills/spec-driven-development/SKILL.md` | Addy's original, with edits |
| `skills/task-decomposition/SKILL.md` | Added | `/Users/peterkloss/Dev/ACMElabs/brain/skills/task-decomposition/SKILL.md` | Addy's planning-and-task-breakdown, renamed, with edits |
| `skills/planning-and-task-breakdown/SKILL.md` | Deleted | None. The file is gone from the branch | Replaced by task-decomposition |
| `skills/incremental-implementation/SKILL.md` | Modified | `/Users/peterkloss/Dev/ACMElabs/brain/skills/incremental-implementation/SKILL.md` | Addy's original, with two edits |
| `skills/using-brain/SKILL.md` | Modified | `/Users/peterkloss/Dev/ACMElabs/brain/skills/using-brain/SKILL.md` | Addy's using-agent-skills, with the rename |
| `skills/context-engineering/SKILL.md` | Modified | `/Users/peterkloss/Dev/ACMElabs/brain/skills/context-engineering/SKILL.md` | Addy's original, with three edits |
| `.claude/commands/spec.md` | Modified | `/Users/peterkloss/Dev/ACMElabs/brain/.claude/commands/spec.md` | Addy's original, with edits |
| `.claude/commands/plan.md` | Modified | `/Users/peterkloss/Dev/ACMElabs/brain/.claude/commands/plan.md` | Addy's original, with edits |
| `.claude/commands/build.md` | Modified | `/Users/peterkloss/Dev/ACMElabs/brain/.claude/commands/build.md` | Addy's original, with edits |
| `docs/getting-started.md` | Added | `/Users/peterkloss/Dev/ACMElabs/brain/docs/getting-started.md` | Addy's original, trimmed to Claude Code |
| `docs/adoption-guide.md` | Added | `/Users/peterkloss/Dev/ACMElabs/brain/docs/adoption-guide.md` | Addy's original, trimmed to Claude Code |
| `docs/agents/workspace.md` | Modified | `/Users/peterkloss/Dev/ACMElabs/brain/docs/agents/workspace.md` | Brain's own file, edited in a doc and pasted back |
| `GLOSSARY.md` | Modified | `/Users/peterkloss/Dev/ACMElabs/brain/GLOSSARY.md` | Brain's own file, edited in a doc and pasted back |

The same commit holds 22 more files that did not come from this chat: the board work from another session (`IDEA-015`, `DEC-120`, `DEC-121`, `RES-264`, `RES-265` and 16 pages under `docs/intent/board/pages/`) and `.claude/settings.json`.

## Files with no counterpart in the codebase

You're right that the work items doc is the main one. Three docs from this chat are not in the repo, and only the first defines anything the code must follow.

| Doc | Local file | What it is | In the repo |
| --- | --- | --- | --- |
| Brain work items | `/Users/peterkloss/Desktop/Brain_task_model.md` | The standard: layout, names, frontmatter fields, states, relations, requirements, versions | No. A search of the branch for "work items" finds nothing |
| Markdown schema libraries: research | `/Users/peterkloss/Desktop/Markdown_schema_libraries_research.md` | Leads for a schema-checked task tool (Datamark, mdshape and others) | No |

## How the current branch falls short

The branch changed what the skills say, not what the tools do, and it replaced several of Brain's own files where it should have merged into them. Your sense was right: the direction is good, the work is incomplete, and some of it breaks things that worked.

These are findings from a first pass, checked on commit `e7a779c4`. I ran the repo's checks on a cloud copy of that commit with Bun 1.4.4, and on `main` in the same place for comparison. Nothing ran on your machine.

| Check | `main` (`dfcab49b`) | `feat/board` (`e7a779c4`) |
| --- | --- | --- |
| `bun test` | 1,080 pass, 0 fail | 1,000 pass, 76 fail |
| `bun run lifecycle:check` | not run | Fails: `workspace.md` frontmatter is not valid YAML |
| `bun run workspace:check` (`brain check`) | not run | Fails, same error |
| `bun run sync -- --check` | not run | Fails: `skills/context-engineering/SKILL.md` drifts from the lock |
| typecheck, lint, format, version sync, plain-talk render, `bun run validate` | not run | Pass |

**Broken now**

- **`docs/agents/workspace.md` does not parse.** Its frontmatter lines end in a backslash and one key reads `max\_parallel`. These came from pasting the doc back. `brain check` and `lifecycle:check` stop on it, and so do the CLI's new-doc and status commands.
- **`GLOSSARY.md` fails its guard.** `scripts/lifecycle/names.ts` still requires the terms Map, Row, Decide row, Research row and Do row, and the glossary now defines Task, Task index and the task kinds. The file also has 49 lines that end in a backslash.
- **46 tests of the parallel build rule fail.** `.claude/commands/build.md` went from 108 lines to 44, and it and `skills/incremental-implementation/SKILL.md` lost Brain's rules for worktrees, the cap, one merge at a time and checkpoints.
- **30 more tests fail:** 8 on using-brain's routing, 10 on the `setup/migrate-08` eval, 4 on the commands finding the spec through `workspace.md`, 3 on the `no-overload` eval, 2 on brain's own checks, and one each on the plain-talk block in sub-agent prompts, the resume fixture and the `AGENTS.md` overlap.
- **Upstream sync is out of step.** `context-engineering` is a vendored file, so its edit is drift. `upstream.json` and `upstream.lock.json` still name `planning-and-task-breakdown`, and nothing names `task-decomposition`.

**Brain's own behaviour left with the old text (G6)**

Starting from Addy's originals dropped what Brain had added. Mentions per file, `main` then branch:

| File | `brain new-doc` | ask-user-question | `workspace.md` |
| --- | --- | --- | --- |
| `skills/spec-driven-development/SKILL.md` | 8 → 0 | 3 → 0 | 3 → 0 |
| `skills/using-brain/SKILL.md` | 1 → 0 | 4 → 0 | 2 → 0 |
| `skills/interview-me/SKILL.md` | 3 → 1 | 5 → 3 | 0 → 0 |
| `skills/incremental-implementation/SKILL.md` | 0 → 0 | 1 → 0 | 3 → 0 |
| `.claude/commands/spec.md`, `plan.md`, `build.md` | 2 → 0 | 3 → 0 | 4 → 0 |

The old planning skill also named `brain plan` ten times; task-decomposition names no Brain command.

**Changed files that do not match the standard**

- **interview-me** keeps tasks as rows of a Map table inside `idea.md`, with the status `open` (S1, S3). Line 93 says task statuses match spec tasks, which is not true.
- **task-decomposition** puts a task's links in the body (`**Acceptance criteria:**`, `**Blocked by:**`). It defines no frontmatter, no state and no file name (S3, S5, S6).
- **spec-driven-development's** spec template has `version`, `idea`, `decisions` and `blocked_by`, but no state (S3).
- **`workspace.md`** still names an idea as one file and uses the statuses `define`, `specced`, `done` and `parked` (S1, S3). It says a task file carries `spec:`, which S7 rules out.
- **`DEC-121`**, from the board session, names a task file `TASK-<id>` in its channel's folder. S1 says `tasks/T01-<slug>.md`.

**Not touched yet**

- **No tool handles task files (G1, G2).** Nothing creates a task file, changes a state, works out what is ready or generates an index. `brain new-doc` still makes a single idea file, and a spec folder with `spec.md`, `tasks/plan.md` and `tasks/todo.md`.
- **The code still enforces the old model (G3, G4).** `scripts/workspace/schema.ts` holds the row statuses (line 210), the idea statuses (line 136) and `sources:`; `config.ts` line 40 defaults specs to `specs`; `plan.ts`, `map.ts`, `check.ts`, `status.ts`, `effort.ts` and `scripts/setup/` read `plan.md` and `todo.md`.
- **Other live text still describes the old model (G5):** `protocol/PROTOCOL.md` and its renders, `AGENTS.md`, `README.md`, `references/definition-of-done.md`, `skills/setup-brain/workspace.md` and `MIGRATION.md`, `skills/code-review-and-quality/SKILL.md`, `skills/domain-modeling/DEC-FORMAT.md`, `skills/idea-refine/`, and interview-me's `RESEARCH.md` and `CONVERSATION.md`.
- **Brain's own records are in the old layout (G7):** 13 single-file ideas in `docs/ideas/` and 9 specs in root `specs/`, each with a plan and a todo.
- **Evals and the changeset (G8):** graders still check plan rows, todo ticks and the old skill name, and `.changeset/` holds no changeset.

## Open points in the standard

The standard cannot be fully implemented until these are settled (G9). The first four are listed as open in the work items doc; the rest are gaps or leftovers I found when I set it against the branch.

| # | Open point | Why it blocks |
| --- | --- | --- |
| O1 | A task's frontmatter beyond id, state and `blocked_by`: kind, assignee, result | No schema can be written without the full field list |
| O2 | How a QA pass shows: a second claim on the same task, or a state between claimed and completed | It decides whether six states are enough |
| O3 | Design elements: separate `DES` files, or sections in `spec.md` | It decides what a task's `design:` links to |
| O4 | Where a parked idea goes, since no state means paused | The old `parked` status has no replacement |
| O5 | Task file name and place: `tasks/T01-<slug>.md` here, `TASK-<id>` in the channel's folder in `DEC-121` | Two accepted rules disagree |
| O6 | Value types. The standard names each field but rarely says what it holds: a list of ids, a wiki link or both; how an id is written | `brain check` needs exact types to reject a bad file |
| O7 | Whether a state is written in the file or worked out each time. Blocked and ready follow from `blocked_by` | It decides what the tool writes on each change |
| O8 | The body of a task file. The standard defines none; task-decomposition has a template | A body schema needs fixed sections |
| O9 | Decision fields: `idea:` and `research:` here, `from` and `evidence` in every existing record, and in `DEC-121` itself | Either the records migrate or the standard changes |
| O10 | How a task is cited and what its H1 is. `workspace.md` still says `IDEA-004#03` | Links and checks depend on it |
| O11 | Whether an idea keeps `result:` | Specs and decisions already point back at their idea |
| O12 | Leftover wording in the standard: a delta spec has "its own REQ files" though requirements are sections; a version reads "(V1, V2)" though it is a number; a review is "assigned to Peter" and should say the user | The standard contradicts itself in three places |
| O13 | Scope: is dropping Gemini, Codex and Antigravity part of this update? The standard does not mention it, yet the edited docs already assume it | It changes how many files G5 covers |

## Second part of the goal: skill standard, checks, evals, research

Peter added this part on 2 December. Brain adopts the agent-skills standard for a skill and the scripts that enforce it, defines eval cases for its skills, cuts its own `scripts/` folder down, gains a research skill and a skill-creator skill, and drops the upstream sync. The work items doc covers none of it, so this section is the only definition.

Everything here was checked against [addyosmani/agent-skills](https://github.com/addyosmani/agent-skills) at `57d90c8` (release 0.6.19) and Brain at `e7a779c4`.

### Files in agent-skills that Brain lacks

| agent-skills file | What it does | In Brain today | Peter's rating |
| --- | --- | --- | --- |
| `docs/skill-anatomy.md` | The standard for a skill: frontmatter, required sections, supporting files, shared references, the 500-line budget | Absent. `docs/getting-started.md:65` links to it, so the link is dead | Critical |
| `scripts/lib/skill-lint.js` | The rules of `skill-anatomy.md` as a library, for skills and for personas | Absent. Nothing in `bun run check` checks a skill's anatomy | Critical |
| `scripts/validate-skills.js` | Runs the lint over `skills/` and `agents/` | Absent. `scripts/validate.ts` is something else: it runs `claude plugin validate` | Critical |
| `scripts/validate-reference-links.js` | Every link to a reference resolves inside the skill that holds it | Absent. `scripts/lifecycle/check-refs.ts` checks skill names, not links | Critical |
| `scripts/validate-artifact-paths.js` | The spec, plan and build files all name the same artifact paths | Absent. Its allowed paths are `SPEC.md`, `tasks/plan.md` and `tasks/todo.md`, which the standard removes | Critical |
| `scripts/validate-commands.js` | The command sets of each host stay in step | Absent. It fails on Brain only because `.gemini/commands` is missing | Critical |
| `scripts/validate-versions.js` | The manifest versions agree | Brain has `scripts/version/version-sync.ts` for this | Critical |
| `scripts/sync-shared-references.js` | Copies each root `references/` checklist into every skill that links it; `--check` fails on a stale copy | Absent. No Brain skill has a `references/shared/` folder | Critical |
| `scripts/lib/skill-resources.js` | Stages one skill and the shared references for an eval run | Absent | Listed |
| `scripts/run-evals.js` | Tier 2: trigger and routing check from the case files, free, in CI. Tier 3: a behaviour run through headless `claude`, on demand | Absent. `scripts/evals/` holds a gate, an interview driver and the keystone cases | Listed |
| `evals/README.md` | Defines the three tiers and how to run them | Absent | Critical |
| `evals/skill-impact.md` | A ledger of skill changes rejected on eval evidence | Absent | Listed |
| `evals/cases/<skill>.json` | One file per skill, 26 in all: trigger prompts that must and must not pick the skill, and behaviour cases | None. Brain has 20 plugin eval cases in `evals/lifecycle`, `plain-talk`, `question`, `setup` and `wait-what` | Define them |
| `docs/agents.md` | The persona rules that the lint enforces on `agents/` | Brain's `docs/agents.md` is a different, 51-line doc about Brain's commands, skills and agents | Listed |
| `docs/advanced-per-agent-configuration.md` | Where host-specific frontmatter fields go | Absent | Listed |

The reason they are absent is one line in `upstream.json`: its `take` list covers `skills`, `references`, `agents` and `hooks`. It never took `scripts`, `docs` or `evals`.

### Goal conditions G10 to G17

These continue the numbering of G1 to G9. The update is complete only when all seventeen hold.

| # | Condition | What it means |
| --- | --- | --- |
| G10 | Skill standard | `docs/skill-anatomy.md` is in Brain, changed only where Brain differs. Every Brain skill meets it, or is on a named exemption list with its reason |
| G11 | Enforced | The skill lint, the validate scripts and the shared-reference check run inside `bun run check` and pass. A skill that breaks the standard cannot merge |
| G12 | Evals defined | `evals/README.md` defines the tiers. Every skill has a case file with trigger prompts. At least using-brain, spec-driven-development, idea-refine, incremental-implementation, interview-me, task-decomposition and test-driven-development also have Brain's own triggers and behaviour cases, and those cases check that the files a skill writes match rules S1 to S12 |
| G13 | Smaller scripts | `scripts/evals`, `lib`, `lifecycle`, `setup`, `sync` and `workspace` are cut down, starting from the layout of the agent-skills `scripts/` folder. Every script that stays works with the standard. Every check that goes names what replaces it |
| G14 | Research skill | Brain has a research skill. It reads a research request, for the local codebase, outside sources or both, and names the pattern that answers it most completely: one agent, or several in parallel over more than one phase. It says how to run the phases, how to merge the results into one RES file, and whether to run the pattern by agent delegation or by dynamic workflows |
| G15 | Skill-creator skill | Brain has one skill for making or changing a skill. It uses Anthropic's skill-creator for the draft and the measurements, and holds the result to G10 to G12: the anatomy, the lint, a case file and a passing trigger check |
| G16 | Reference docs | The persona rules and the per-agent configuration doc are in Brain, or left out by a recorded decision |
| G17 | Upstream sync removed | Brain owns every file it ships. upstream.json, its lock, scripts/sync, the sync step in bun run check and in CI, and the byte-identical rule in AGENTS.md and the README are gone. The licenses folder still credits the sources. A decision records the change, because it closes SPEC-008 |

Two names changed between the repos, so the case files follow Brain's names: `using-agent-skills` is `using-brain`, and `planning-and-task-breakdown` is `task-decomposition` on this branch.

### Where main and the branch stand

Brain fails the agent-skills checks on `main` and on the branch alike, so this part of the goal starts from zero on both. I copied the agent-skills `scripts/` folder to a scratch folder, linked Brain's `skills`, `agents`, `references`, `commands`, `evals` and `docs` beside it, and ran each script with Node.

| Check | `main` | Branch | Cause |
| --- | --- | --- | --- |
| `validate-skills.js` | 73 errors, 13 of 33 skills fail | 70 errors, 13 of 33 skills fail | See the list under this table. All 4 personas pass |
| `validate-reference-links.js` | 21 errors | 22 errors in 12 files | Skills link `../../references/<file>.md`. The rule wants a copy inside the skill |
| `sync-shared-references.js --check` | Not run | Passes with 0 copies | No skill links `references/shared/`, so there is nothing to compare |
| `run-evals.js` (Tier 2) | Not run | 33 errors | No case file for any skill |
| `validate-artifact-paths.js` | Not run | 16 errors in 9 files | Its allowed paths are the agent-skills paths, not the standard's |
| `validate-commands.js` | Not run | 10 errors | Every one is "missing in `.gemini/commands`" |

The 13 skills that fail the lint are Brain's own or rewritten ones: ask-user-question, code-review-and-quality, codebase-design, domain-modeling, handoff, idea-refine, interview-me, prototype, setup-brain, spec-driven-development, using-brain, wait-what and writing-for-agents. The causes:

- **Required sections.** The lint wants Overview, When to Use, Common Rationalizations, Red Flags and Verification. Most of the 13 lack several.
- **File names.** Sibling files in capitals fail the lowercase rule: `RESEARCH.md`, `CONVERSATION.md`, `LOGIC.md`, `UI.md`, `MIGRATION.md`, `ROOT-CLEANUP.md`, `SKILL-MECHANICS.md`.
- **Descriptions.** handoff, setup-brain and wait-what have no "Use when" clause.
- **Frontmatter.** handoff carries `argument-hint` and `disable-model-invocation`, which the lint rejects at the top level.

The lint also found paste damage on the branch that the first pass of this brief missed:

- `skills/spec-driven-development/SKILL.md` lost its title line, and every heading sits one level too deep (`### Overview` where agent-skills has `## Overview`). That is why the lint reports all five sections missing in a file that came from Addy's original.
- `skills/task-decomposition/SKILL.md`, `skills/incremental-implementation/SKILL.md`, `skills/using-brain/SKILL.md` and `skills/context-engineering/SKILL.md` also lost their title lines. Each starts at `## Overview`.

### Facts that shape the work

**The agent-skills scripts cannot replace `workspace`, `setup` or `sync`.** They check skills, personas, commands, references and evals. They hold nothing that creates, checks or reports an idea, a spec or a task, and conditions G1 to G4 and G7 need exactly that. So those three folders get rebuilt smaller for the standard; they do not get swapped out.

| Brain folder | Source lines | Test lines | What it does today | agent-skills counterpart |
| --- | --- | --- | --- | --- |
| `scripts/workspace` | 2,472 | 3,877 | `brain new-doc`, `check`, `status`, `plan`, the templates | None. G1 to G4 need it, rebuilt for the standard |
| `scripts/setup` | 2,838 | 3,368 | setup-brain's writer, the layout migration, the glossary and capability files | None. G7 needs the migration |
| `scripts/evals` | 1,923 | 6,177 | The eval gate, the interview driver, the keystone cases | `run-evals.js` and its three libraries |
| `scripts/sync` | 819 | 955 | Keeps vendored files identical to upstream | None. G17 removes this folder |
| `scripts/lifecycle` | 589 | 1,376 | Skill names resolve, retired names stay out, glossary terms, the agent list, the hook file, the router | Part: the lint warns on a dead skill reference |
| `scripts/lib` | 86 | 126 | Shared helpers | None needed |
| All of `scripts/` | 9,523 | 17,057 |  | 2,618 source and 4,416 test lines |

`scripts/hooks`, `plain-talk`, `version` and `release` are not on Peter's list and total 589 source lines.

**Peter decided on 2 December to remove the upstream sync (G17).** The numbers support it. `upstream.json` pins three sources: agent-skills at `c004a74` (release 0.6.10, 17 September 2026), a second agent-skills pin for the security files, and mattpocock/skills. The lock covers 53 files. Of the agent-skills files Brain still carries unchanged, 28 have changed upstream since the pin and 6 are still current, so the pin is eleven weeks behind. The removal also retires two items listed earlier in this brief: the failing `sync --check` on context-engineering, and the old skill names in `upstream.json`.

What it costs: nothing will show Brain when Addy fixes a skill that Brain copied. One line in the decision that names the three last-synced commits keeps a manual comparison possible.

**The two codebases use different tools.** The agent-skills scripts are Node CommonJS files with `*-test.js` tests. Brain's scripts are TypeScript on Bun, under oxlint and oxfmt, tested with `bun test`. With the sync gone, Brain copies the scripts once from `57d90c8` and owns them. `sync-shared-references.js`, `skill-resources.js` and the `evals/plugin` cases are newer than Brain's old pin, so the copy comes from the current commit. Three scripts need Brain's own values from the start: the section exemption list names `using-agent-skills`, the artifact path list holds the old paths, and the command check expects other hosts.

**The shared-reference copies exist for per-skill installs.** `skill-anatomy.md` gives the reason: `npx skills add` copies only `skills/<name>/`, so a link to the root `references/` folder breaks. Brain installs as one plugin with `references/` beside `skills/`, so Brain's links work today. The 22 link errors are that rule, not broken links.

### Research and skill creation: what Brain has today

**Research.** Brain has the parts of a research skill but no skill, and the branch cut the one link to them.

| File | What it is | State on the branch |
| --- | --- | --- |
| `skills/interview-me/RESEARCH.md` | The brief for one research question: one agent, one RES record, an outcome of answered, partial or blocked | Present, but `skills/interview-me/SKILL.md` no longer names it. It speaks of map rows, which the standard removes |
| `claude/agents/researcher.md` | A 7-line agent that follows that brief | Present, no longer named by interview-me |
| `references/orchestration-patterns.md` | The pattern catalogue; pattern 5 is research in a separate context | Present, vendored |
| `evals/lifecycle/interview-parallel-research` | A plugin eval case for parallel research rows | Present, written for the old interview-me |
| `scripts/workspace/templates/RES.md` | The RES record template | Present, old fields |

None of these chooses a pattern. The brief covers one agent on one question. Nothing says when a request needs several agents, several phases or a merge step, and that choice is what G14 asks for.

Peter's requirements for the skill, from this request and his earlier notes:

- It judges the request first, for the local codebase, outside sources or both, then names the pattern.
- It can plan more than one wave, and decide on a further wave only after it reads the last one's results.
- For each pattern it says how to run it: agent delegation, dynamic workflows or code mode.
- The agents merge what they found into one RES file and return its path, not the content.
- It is for Claude Code only.

**Skill creation.** Brain has `writing-for-agents`, which is a reference on how to write a skill. It has no skill that runs the loop: draft, lint, case file, trigger check, behaviour run, revise. Anthropic's skill-creator runs that loop with its own evals and description tuning, and the agent-skills `evals/README.md` already uses skill-creator's `evals.json` format for its behaviour cases, so the two fit together.

My answer to Peter's question is yes, as one thin skill. It should send the agent to Anthropic's skill-creator for the draft and the measurements, to `docs/skill-anatomy.md` for the standard, and to the Brain scripts for the pass or fail. It should repeat none of their content. Two risks to settle first: Anthropic's skill-creator is a separate install that Brain cannot require, and Peter's plugin-kit repo already validates, benchmarks and tunes skills. Three tools with three sets of rules is the outcome to avoid.

### Open points O14 to O23

These continue O1 to O13. Each needs Peter's answer before the matching condition can be built.

| # | Point | Why it matters |
| --- | --- | --- |
| O14 | Copy the agent-skills scripts in as Node files, or port them to TypeScript on Bun? | G17 rules out taking them through `upstream.json`. Node copies are quick but sit outside Brain's typecheck, oxlint and `bun test`. Ports cost more now and match everything else in `scripts/` |
| O15 | Which lint rules does Brain adopt as written? | 13 skills fail today. Each one is rewritten to the five sections and lowercase file names, or goes on the exemption list. Several follow Matt Pocock's layout on purpose |
| O16 | Does the frontmatter rule apply? | It exists so a skill works on every host. Brain is Claude Code only, and handoff uses two Claude Code fields at the top level |
| O17 | Does Brain want the shared-reference copies? | They solve per-skill installs, which Brain does not have. Adopting them means rewriting 22 links and carrying generated copies. Dropping them means dropping that rule from the link check |
| O18 | What happens to `validate-commands.js` and `validate-artifact-paths.js`? | The first has no job on one host. The second is useful only with the standard's paths in its list |
| O19 | One eval format or two? | Brain's 20 cases are `claude plugin eval` folders. agent-skills adds `evals/cases/<skill>.json` for the free trigger check and keeps plugin cases beside them. `scripts/evals` and its 6,177 test lines serve neither format |
| O20 | Which checks in `lifecycle` and `setup` may go? | Each one runs inside `bun run check` today. Cutting a folder removes a guard unless something replaces it. `sync` is settled by G17 |
| O21 | Where does the research skill sit? | interview-me and spec-driven-development would call it; it could also have its own command. Its pattern list should come from the pattern research Peter ran in November, and "dynamic workflows" needs a definition the skill can act on |
| O22 | Does the skill-creator skill ship to consumer repos or stay a maintainer tool for Brain? And what is plugin-kit's part? | A shipped skill needs the lint and eval scripts to run in a repo that is not Brain |
| O23 | Keep the persona rules and the per-agent configuration doc? | The persona rules back a lint Brain would run. The per-agent doc is mostly about other hosts |

## Prompt for the evaluating agent

Give the agent this prompt together with two documents: the Brain work items doc (STANDARD) and this doc (BRIEF). It runs in Claude Code in the brain repo, on `feat/board`. It evaluates only; it fixes nothing.

```markdown
# Evaluate branch feat/board against the Brain goal

You produce one analysis file. It says what on this branch moves the codebase
toward the goal, what does not, and what is still missing. You evaluate only:
the analysis file is the one file you create or change.

## What you have

- STANDARD: the "Brain work items" document. It defines the files of an idea,
  a spec and their tasks. It is the authority on those files.
- BRIEF: "Brain work items: goal, branch gaps and evaluation brief". It numbers
  the standard's rules S1 to S12, the goal conditions G1 to G17 and the open
  points O1 to O23. It lists the 14 files that came from Peter's docs.
- The repo acmelabs-15/brain on branch feat/board. The work is commit e7a779c4.
  The base for every comparison is main at dfcab49b.
- UPSTREAM: addyosmani/agent-skills at 57d90c8. It is the reference for G10 to
  G13: docs/skill-anatomy.md, scripts/, evals/. Clone it beside the repo.
  Brain copies from it once and owns the copies; G17 ends the sync.

The goal has two parts. G1 to G9 are the work items model, judged by STANDARD.
G10 to G17 are the skill standard, its checks, the evals, smaller scripts, a
research skill, a skill-creator skill and removing the upstream sync, judged by BRIEF's section "Second
part of the goal" and by UPSTREAM.

The files are on Peter's machine:

- STANDARD: /Users/peterkloss/Desktop/Brain_task_model.md
- BRIEF: /Users/peterkloss/Desktop/Brain work items goal, branch gaps and evaluation brief.md
- The repo: /Users/peterkloss/Dev/ACMElabs/brain

If STANDARD or BRIEF is absent, stop and ask Peter for it.

## How to use the documents

- Judge every finding against a numbered rule: an S rule for what a file must
  be, a G condition for what the codebase must do. A finding with no rule is
  an observation; put it in Coverage.
- BRIEF's sections "How the current branch falls short" and "Where main and
  the branch stand" are a first pass. Each line is a lead: confirm it or
  refute it with your own evidence. Expect them to be incomplete.
- Where STANDARD or BRIEF is silent or disagrees with itself (the O points),
  record a blocker for Peter. The choice is his.
- Where BRIEF and the branch disagree, the branch is the fact. Record the
  difference.

## Start

1. Follow "Start here" in AGENTS.md in full. Read docs/maintainers/changes.md.
2. Load these skills: brain:ask-user-question, brain:context-engineering,
   brain:domain-modeling, brain:code-review-and-quality,
   brain:doubt-driven-development, brain:writing-for-agents. This work needs
   no design system MCP.
3. Confirm the branch is feat/board at e7a779c4 or later and note any
   uncommitted change. If the branch has moved, evaluate its head and say so.

## Steps

Each step ends on its completion line. Work the step until that line is true.

1. Baseline. Run each command inside `bun run check` on its own, then
   `bun run validate`, on the branch and on main in a second worktree.
   Complete when every check that passes on main and fails on the branch is
   listed with the test or rule name and the changed file that causes it.
2. Upstream checks. Copy UPSTREAM's scripts/ to a scratch folder, link the
   repo's skills, agents, references, commands, evals and docs beside it, and
   run every validate-*.js, `sync-shared-references.js --check` and
   `run-evals.js` with Node, on the branch and on main.
   Complete when every error has a cause from this set: a rule Brain should
   meet, a rule that needs Brain's own values, a rule that has no job in a
   Claude Code only plugin, or damage on the branch.
3. Inventory. Run `git diff --name-status dfcab49b HEAD`. For each changed
   file record what it was on main, what it is now, and every rule, command,
   skill load and path that the old text had and the new text lacks. Compare
   each file that came from an agent-skills original with that original, and
   record lost title lines and shifted heading levels.
   Complete when every changed file has a row.
4. Surfaces. Find every place that creates, changes, checks, reads or
   describes an idea, a spec or a task: scripts/ (workspace, setup, hooks,
   lifecycle, evals, plain-talk, sync, version), the templates, every skill
   and its sibling files, the commands, protocol/ and its rendered outputs,
   agents/, references/, docs/agents/, docs/maintainers/, README.md,
   AGENTS.md, GLOSSARY.md, the eval cases and graders, upstream.json and its
   lock, and Brain's own records in docs/ideas/ and specs/.
   Complete when every file from `git ls-files` outside history is classed
   as conforms, conflicts or not relevant, with the rule it was judged by.
   History is tasks/done/, docs/research/, docs/intent/, CHANGELOG.md and
   evals/results/.
5. Scripts. For every file under scripts/, record the check or command it
   provides, where `bun run check`, a hook or a skill calls it, its source
   and test line counts, the G condition that needs it, and one verdict:
   keep, rebuild for the standard, replace with a copy of a named UPSTREAM file, or
   cut. A cut names what then guards the same thing, or says that nothing
   does.
   For G17, list every file that reads upstream.json, its lock or scripts/sync.
   Complete when every script file has a row and every command in
   `bun run check` maps to at least one row.
6. Skills. For every skill, record its lint result, its line count, whether
   it has an eval case of any kind, and what it would take to pass
   docs/skill-anatomy.md. For research and for skill creation, list every
   file that already does part of the job and what still calls it.
   Complete when all skills have a row and G14 and G15 each have a list.
7. Matrix. For each of S1 to S12 and G1 to G17, list where the branch
   implements it, where it contradicts it, and where nothing covers it.
   Complete when no rule has an empty row.
8. Challenge. Give the three lists to a fresh-context sub-agent whose only
   job is to find a wrong classification, a missed surface or a claim with
   no evidence. Complete when each of its points is fixed or answered.

## Fan out

Steps 3 to 6 split by surface. Run the parts as parallel sub-agents, as many
at once as `max_parallel` allows. Each brief names:

- its exact file set, and the rules it judges by;
- the skills it loads: brain:ask-user-question, brain:code-review-and-quality,
  brain:domain-modeling; and that it needs no design system MCP;
- the full paths of STANDARD, BRIEF, the UPSTREAM clone and scripts/brain.ts;
- its result file, named after its part with the ID first, such as
  `P03-result.md`, in the scratch folder;
- its progress file: one line after each file it checks, saying what it
  found and what is next. Its first line confirms the skills it loaded.

A sub-agent that cannot load a named skill stops and reports. It replies
with its result path and one line.

## Evidence

Every claim carries its proof: `path:line`, or a command with its output.
A claim you could not check is marked "unconfirmed", with what would check it.
Compare with main by `git show dfcab49b:<path>`, never from memory.

## The analysis file

Write it to docs/intent/work-items/evaluation.md. It is unnumbered on
purpose: `brain new-doc` reads docs/agents/workspace.md, which does not parse
on this branch. Confirm that in step 1 and report it; leave the file as it is.

Sections, in this order:

1. Verdict. Five lines at most: how far the branch is from each part of the
   goal, and whether it is safe to build on as it stands.
2. Baseline. Two tables: Brain's own checks, then the UPSTREAM checks. Each
   row: check, result on main, result on the branch, cause.
3. Moves toward the goal. Each change that serves a rule: the file, the S or
   G number, the evidence, and "keep" or "keep, with this fix".
4. Does not move toward the goal. Four groups: breaks behaviour that worked;
   contradicts STANDARD; removed Brain behaviour that G6 says must stay;
   unrelated to the goal. Each item names the file, the evidence and one
   action: revert, repair, or restore from main and re-apply the change.
5. Missing. Everything a complete update needs that the branch lacks,
   grouped by G1 to G17. Each item names the files to change or create and
   the items it is blocked by, so that the list can become tasks. G13 holds
   the scripts table from step 5. G10 to G12 hold the skills table from
   step 6.
6. Blockers for Peter. Each O point, and any new one you find, as one
   prepared question in the brain:ask-user-question layout: the facts, the
   options with their costs, and your recommendation. List them; ask none.
7. Coverage. The surfaces you checked, the ones you did not and why, and
   observations that matched no rule.

The file is complete when every changed file appears in section 3 or 4, every
S and G number appears in section 3, 4 or 5, every script file and every
skill appears in section 5, and every O point appears in section 6.

## Boundaries

- Read and run; write only the analysis file and scratch files. Leave every
  fix, commit and push to a later task that Peter starts.
- Ask Peter through brain:ask-user-question only when the evaluation itself
  cannot continue. An open point goes to section 6.
- Recommend a design for the research skill and the skill-creator skill only
  as far as naming the files they would own. Their content is a later task.
- The board work in the same commit (IDEA-015, DEC-120, DEC-121, RES-264,
  RES-265, docs/intent/board/) is context. Evaluate it only where it touches
  a rule, as DEC-121 touches S1.

## Report back

Reply with the path of the analysis file and five lines: the verdict, the
count of items in sections 3, 4 and 5, and the blocker that matters most.
```
