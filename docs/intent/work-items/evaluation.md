# Evaluation of branch feat/board against the Brain goal

This file says what on branch `feat/board` moves Brain toward the goal, what does not, and what is still missing. It evaluates only. Nothing in the repo changed but this file.

| Item | Value |
| --- | --- |
| Branch head | `e7a779c4` ("Cleanup"), clean working tree |
| Base | `main` at `dfcab49b` |
| STANDARD | `/Users/peterkloss/Desktop/Brain_task_model.md` ("Brain work items", 25 November 2026) |
| BRIEF | `/Users/peterkloss/Dev/ACMELabs/brain/docs/intent/work-items/brief.md` |
| UPSTREAM | addyosmani/agent-skills at `57d90c8` (release 0.6.19) |
| Date | 2 December 2026, Bun 1.4.4, Node 24.20.0 |

How to read the evidence:

- `path:line` is a line at the branch head. "main L19" is a line of `git show dfcab49b:<path>`. "UPSTREAM L6" is a line in the agent-skills clone.
- S1 to S12, G1 to G17 and O1 to O23 are the numbers of the BRIEF. N1 to N22 are new open points that this evaluation found.
- "Restore from main and re-apply" means: take the file as it is on `main`, then make the listed change in that text.
- This file has no number in its name on purpose. `brain new-doc` cannot run on this branch (section 2).

## 1. Verdict

1. **Part one, the work items model (G1 to G9): far.** The branch changed text only. 14 files state parts of the model, in three different task formats. No tool, check, report, test, eval or record follows it, so none of the nine conditions holds.
2. **Part two, the skill standard (G10 to G17): at zero, as on `main`.** The branch repairs one skill for the lint and damages one.
3. **The branch is not safe to build on as it stands.** Four of ten checks fail (80 tests), every `brain` command stops on `docs/agents/workspace.md`, and the root cleanup step of setup-brain throws.
4. **What is worth keeping is the wording in section 3.** For eight files it must be applied again on the text of `main`: four skills, three commands and `docs/agents/workspace.md`. The code, the tests and the records then need the work in section 5.
5. **Peter's answers come first:** the hosts (O13), then the task file (O7, O1, O5, O6, O8, O10).

## 2. Baseline

### 2.1 Brain's own checks

Each command of `bun run check` ran alone, then `bun run validate`. `main` ran in a second worktree. Both trees were clean after the runs.

| Check | `main` | Branch | Cause on the branch |
| --- | --- | --- | --- |
| `bun run typecheck` | Pass | Pass | No file under `scripts/` changed (`git diff --stat dfcab49b HEAD -- scripts/` is empty) |
| `bun run lint` | Pass | Pass | Same |
| `bun run format:check` | Pass | Pass | It reads `scripts` and two config files only (`package.json:14`), so it does not see the paste damage |
| `bun test` | 1,080 pass, 1 skip, 0 fail (1,081 tests) | 1,000 pass, 1 skip, 76 fail (1,077 tests) | Seven changed files. See 2.2 |
| `bun run version:sync -- --check` | Pass | Pass | |
| `bun run plain-talk:render -- --check` | Pass | Pass | The protocol source did not change |
| `bun run lifecycle:check` | Pass | **Fail** | `docs/agents/workspace.md`: "frontmatter is not valid YAML". The run stops in `checkRetiredNames` (`scripts/lifecycle/names.ts:156`). See 2.3 for what it hides |
| `bun run workspace:check` (`brain check`) | Pass: "no finding in 62 workspace files" | **Fail** | The same error, from `scripts/workspace/config.ts:127` |
| `bun run sync -- --check` | Pass: "53 vendored files match the lock" | **Fail** | "changed skills/context-engineering/SKILL.md". The file is vendored (`upstream.lock.json:131`) and the branch edited it |
| `bun run validate` | "accepted with one approved warning"; `agy: ok` | The same | |

The same parse error stops `brain status`, `brain plan` and the report of the session-start hook. `brain new-doc` reads the config first (`scripts/workspace/new-doc.ts:74`), so it stops too. That last point is from the code; the command was not run, because it writes into the repo.

CI is weaker than `bun run check`: `.github/workflows/ci.yml:17-27` has no `workspace:check` step. `main` has the same gap.

### 2.2 The 76 failing tests and the file that causes each

The test files did not change. Each failure is an assertion on the text of a changed file.

| Changed file | Fails | Test file | What the tests assert |
| --- | --- | --- | --- |
| `.claude/commands/build.md` | 24 | `scripts/lifecycle/__tests__/parallel-build.test.ts:26-116` | 21 rules of the parallel build, each as a text pattern; the worktree start; the worktree fallback; one fallback text for Claude and Gemini |
| `.claude/commands/build.md` | 1 | `scripts/lifecycle/__tests__/subagent-block.test.ts:18-21` | The sub-agent brief names `plain-talk/AGENTS-block.md` |
| `.claude/commands/build.md` | 2 | `scripts/lifecycle/__tests__/spec-folder.test.ts:26`, `:34` | The command finds the spec through `docs/agents/workspace.md`; it keeps work in the spec folder out of the clean-baseline stop |
| `.claude/commands/spec.md`, `.claude/commands/plan.md` | 2 | `spec-folder.test.ts:26` | Each command finds the spec through `docs/agents/workspace.md` |
| `skills/incremental-implementation/SKILL.md` | 22 | `parallel-build.test.ts:26-120` | The same 21 rules, and "first refusal" for the fallback |
| `skills/using-brain/SKILL.md` | 8 | `scripts/lifecycle/__tests__/using-brain.test.ts:22-120` | The `## Start` section, the routing tree, the interview and prototype sections, the stage boundaries, six stages in order |
| `skills/using-brain/SKILL.md` | 1 | `scripts/lifecycle/__tests__/router.test.ts:209-211` | The Quick Reference names every skill. Nine have no row |
| `skills/using-brain/SKILL.md` | 3 | `scripts/evals/__tests__/no-overload.test.ts:173-243` | The Quick Reference puts skills in stages. Its header now says "Phase" (`skills/using-brain/SKILL.md:164`), and `scripts/lifecycle/router.ts:53` reads a "Stage" column |
| `skills/using-brain/SKILL.md` | 10 | `scripts/evals/__tests__/migrate-08.test.ts` | Each script call prints nothing on stderr. `scripts/setup/overlap.ts:363` throws "using-brain has no Start section for the protocol's delegated startup rules" |
| `skills/using-brain/SKILL.md` | 2 | `scripts/setup/__tests__/overlap.test.ts:606`, `:650` | The same throw |
| `docs/agents/workspace.md`, then `GLOSSARY.md` | 1 | `scripts/lifecycle/__tests__/names.test.ts:393-394` | No retired name, and a complete glossary. The config read throws; after that repair the glossary lacks five terms |

Totals: `build.md` 27, `using-brain` 24, `incremental-implementation` 22, `spec.md` and `plan.md` 2, `workspace.md` with `GLOSSARY.md` 1. That is 76, from seven changed files.

The 76 failures stand for 80 tests. In the group "setup/migrate-08, a correct run" the setup step throws, so five tests do not run and one unnamed failure takes their place. A per-test report on both trees shows it: five test names exist on `main` only, and one "(unnamed)" exists on the branch only.

### 2.3 What the parse error hides

A scratch copy of the branch got a valid frontmatter and no other change. The checks ran again there.

| Frontmatter in the scratch copy | `lifecycle:check` | `brain check` | `bun test` |
| --- | --- | --- | --- |
| The text of `main` (`specs: specs`) | Fails with 14 findings: 5 glossary terms (Map, Row, Decide row, Research row, Do row) and 9 skills that the using-brain Quick Reference misses | Passes: "no finding in 67 workspace files" | The same 76 failures |
| The branch's values with valid YAML (`specs: docs/specs`) | Fails with 36 findings: the 14, and 22 retired names in root `specs/` | Passes: "no finding in **42** workspace files" | Not run |

Three facts follow:

- A repair of the YAML alone leaves `lifecycle:check` red.
- No test failure comes from the YAML alone. The one test that reads the config fails on the glossary too.
- With `specs: docs/specs`, `brain check` stops reading Brain's nine specs and reports nothing. The folder `docs/specs` does not exist; the specs are in root `specs/`.

No check reports the three dead references to the deleted skill `planning-and-task-breakdown` (`commands/planning.toml:4`, `commands/build.toml:44`, `references/definition-of-done.md:3`). `scripts/lifecycle/check-refs.ts:24-26` matches only `brain:<name>` and `Skill tool with "<name>"`.

### 2.4 The UPSTREAM checks

A copy of UPSTREAM's `scripts/` got symlinks to every top-level entry of Brain beside it, once for the branch and once for `main`. Each script ran with Node.

One fact comes first. The scripts are CommonJS, and Brain's `package.json` says `"type": "module"`. With that file beside them, every script stops: "require is not defined in ES module scope". The runs below left `package.json` out of the harness.

Cause classes: **should meet** (a rule Brain should meet), **own values** (a rule that needs Brain's own values), **no job** (a rule with no job in a Claude Code only plugin), **damage** (damage on the branch).

| Check | `main` | Branch | Cause |
| --- | --- | --- | --- |
| `validate-skills.js` | 73 errors; 13 of 33 skills fail; 4 personas pass | 70 errors; the same 13 skills fail; 4 personas pass | By class on the branch: own values 57, should meet 5, damage 5, no job 3. Section 5, G10, has each skill |
| `validate-reference-links.js` | 21 errors | 22 errors in 12 files | No job (O17). Every message says "outside the skill"; every target exists. The plus one is `skills/using-brain/SKILL.md:113` |
| `sync-shared-references.js --check` | Pass, 0 copies | Pass, 0 copies | No skill links `references/shared/`, so there is nothing to compare |
| `run-evals.js` (Tier 2) | 33 errors | 33 errors | Should meet (G12): no skill has a case file |
| `validate-artifact-paths.js` | 20 errors in 8 files | 16 errors in 9 files | Own values (O18). Every error is the path `spec.md`. The allow-list holds `SPEC.md`, `tasks/plan.md` and `tasks/todo.md`, and the guarded list names `skills/planning-and-task-breakdown/SKILL.md` |
| `validate-commands.js` | 10 errors | 10 errors | No job, or own values (O13, O18). Every error is "missing in: .gemini/commands". Brain keeps that command set in `commands/`. The frontmatter part passes for all ten commands |
| `validate-versions.js` | Fails | Fails | Own values. "plugin.json is missing a version field": Brain's root `plugin.json` has a name and a description only. `scripts/version/version-sync.ts:11-15` covers five manifests from `package.json` |

The lint result changed for three skills between `main` and the branch:

- interview-me went from 7 errors to 2: the rewrite has the five required sections.
- spec-driven-development went from 1 error to 5: every heading sits one level too deep, so the lint finds no `## Overview`. That is damage.
- using-brain went from 6 errors to 4. The file is now UPSTREAM's router under a new name, and the lint's one exemption names `using-agent-skills` (UPSTREAM `scripts/lib/skill-lint.js:87-89`).

The lint does not check a title line or a paste escape. `skills/incremental-implementation/SKILL.md` has no title, a broken table and a blank line after each line, and it passes.

## 3. Moves toward the goal

Each row is a change on the branch that serves a rule. "Keep" always means the change, not the whole file: section 4 says which files go back to the text of `main` first.

| File | Change | Rule | Evidence | Verdict |
| --- | --- | --- | --- | --- |
| `skills/spec-driven-development/SKILL.md` | Spec frontmatter with `version`, `idea`, `decisions`, `blocked_by` | S5, S6, S10 | `:116-121` | Keep, with this fix: add the state when O7 is settled |
| same | The version is in frontmatter, never in the name. Cut ideas go under "Out of Scope (Deferred)" | S10 | `:244`, `:154-155`, `:246` | Keep |
| same | A change to a shipped spec is a delta spec in its own folder, folded back later | S10 | `:250-275` | Keep, with this fix: frontmatter and a state for the delta (N3) |
| same | The requirement form `REQ-001:` | S8 | `:168-173` | Keep, with this fix: the template's `## Success Criteria` (`:151-152`) must hold `### REQ-NNN:` headings |
| same | One file per task in the spec's `tasks/` folder | S1 | `:200` | Keep, with this fix: the file name, and creation through the tool |
| same | A task names requirement ids and copies nothing | S9 | `:209`, `:220` | Keep, with this fix: the wiki link form |
| same | Risks are a section of `spec.md` | S1 (STANDARD line 19) | `:157-160` | Keep |
| same | Tasks run "as they become ready" | S11 | `:227` | Keep |
| `skills/task-decomposition/SKILL.md` (added) | The new skill name | G5 | `:2` | Keep, with this fix: finish the rename (section 4.1, row 8) |
| same | One file per task; no `plan.md`, no `todo.md`, no tracker | S1 | `:77`, `:142`, `:186` | Keep, with this fix: the file name |
| same | "Blocked by" sits on the task that waits | S5 | `:93` | Keep, with this fix: a frontmatter field, not body text |
| same | Acceptance criteria are requirement ids, not copies | S9 | `:84-86` | Keep, with this fix: the wiki link form |
| same | No phases and no waves; checkpoints go to the task graph | S11 | `:111`, `:189` | Keep, with this fix: a checkpoint is a task (`:111-119` makes it a block) |
| `skills/planning-and-task-breakdown/SKILL.md` (deleted) | The skill that wrote `plan.md`, `todo.md` and waves is gone | S1, S11 | main L211-249 | Keep, with this fix: put back the rules that the new model still needs (section 4.3) |
| `skills/interview-me/SKILL.md` | The idea's file is `idea.md` | S1 | `:42`, `:59`, `:93` | Keep |
| same | The five required sections; lint errors go from 7 to 2 | G10 | `:8`, `:12`, `:132`, `:146`, `:161` | Keep |
| `skills/incremental-implementation/SKILL.md` | "the next ready task"; "from the spec" | S3, S11, G5 | `:3`, `:254` | Keep both edits |
| `skills/using-brain/SKILL.md` | The name `task-decomposition` in four places | G5 | `:21`, `:134`, `:145`, `:169` | Keep. On the text of `main` the places are L39, L108, L128 |
| `skills/context-engineering/SKILL.md` | "task files" and "the next ready task" in place of the plan | S1, S3, G5 | `:122-123`, `:130` | Keep, with this fix: the title back, the two `\[ \]` pairs out (`:77`, `:79`). The file is vendored, so the edit is legal only with G17 |
| `.claude/commands/spec.md` | The spec path `docs/specs/SPEC-NNN-<slug>/spec.md` | S1 | `:18` | Keep, with this fix: the folder comes from `workspace.md`, as on main L19 |
| `.claude/commands/plan.md` | It calls `brain:task-decomposition`; each task gets its own file; checkpoints go "to the task graph" | G5, S1, S11 | `:6`, `:16`, `:13` | Keep |
| `.claude/commands/build.md` | "ready" tasks; "each task's `blocked_by`"; the spec path | S3, S5, S1 | `:9`, `:16`, `:41`; `:35`; `:31` | Keep, with this fix: the folder comes from `workspace.md`, as on main L9 |
| `docs/agents/workspace.md` | A spec holds `spec.md` and one file per task | S1 | `:57` | Keep |
| same | Spec tasks are `blocked`, `ready` or `claimed`; the report line is "Ready tasks assigned to the user" | S3, S4 | `:40`, `:68`; `:42` | Keep |
| same | A spec names its idea and decisions in `idea:` and `decisions:` | S6 | `:62` | Keep |
| `GLOSSARY.md` | New terms: Task index, Task, Decide task, Research task, Do task | S2, S5 | `:33-51` | Keep, with this fix: the paste repair of section 4.1 |
| same | Frontier is "every ready task", worked out from the task files. A checkpoint is a decide task for the user. A phase is no unit of work | S4, S11 | `:53-54`, `:68-69`, `:64-66` | Keep |
| `docs/getting-started.md`, `docs/adoption-guide.md` (added) | The new paths for a spec and its tasks | S1, G5 | getting-started `:115`, `:124`, `:125`; adoption-guide `:39`, `:40`, `:46` | Keep, with this fix: section 4.1, row 12 |

No change on the branch serves S7, S12, G1, G2, G3, G4, G7, G8, G9 or G11 to G17. Section 5 covers them.

## 4. Does not move toward the goal

### 4.1 Breaks behaviour that worked

| # | File | What broke | Evidence | Action |
| --- | --- | --- | --- | --- |
| 1 | `docs/agents/workspace.md` | The frontmatter is not valid YAML, so every `brain` command and `lifecycle:check` stop | Six lines end in a backslash (`:2-7`). `max\_parallel` (`:8`). The four keys under `paths:` lost their indent (`:4-7`). Section 2.1 | Restore from main and re-apply the change: make it in the template `skills/setup-brain/workspace.md` first, then write this copy with setup. The `specs` path changes only together with the move of the files (G7) |
| 2 | `GLOSSARY.md` | The glossary guard fails on five terms. 49 lines end in a backslash. All 19 `_Avoid_` became `*Avoid*` | `scripts/lifecycle/names.ts:70-74` requires Map, Row, Decide row, Research row, Do row. `skills/domain-modeling/GLOSSARY-FORMAT.md:14` gives the `_Avoid_` form | Repair, and change `names.ts:66-85` in the same change |
| 3 | `.claude/commands/build.md` | 27 tests. The file went from 108 lines to 44 and lost four sections: "The spec folder", "Run the frontier", "The worktree fallback", "Close a row" | main L7-17, L56-82, L84-96, L98-106 | Restore from main and re-apply the change (section 3) |
| 4 | `skills/incremental-implementation/SKILL.md` | 22 tests. The section "Running a Plan's Frontier in Parallel" is gone. Paste damage: no title, 170 blank lines of 344, a table split by blank lines, two code fences without their language | main L209-227; `:24-46`, `:290-304`, `:202`, `:222`, `:278` | Restore from main and re-apply the two edits |
| 5 | `skills/using-brain/SKILL.md` | 24 tests. With no `## Start` section, `scripts/setup/overlap.ts:357-366` throws for every repo, so the root cleanup step of setup-brain fails. `protocol/PROTOCOL.md:6` still says "Follow **Start** once". The Quick Reference misses nine skills | main L10-21; `:164` | Restore from main and re-apply the rename |
| 6 | `.claude/commands/spec.md`, `.claude/commands/plan.md` | 2 tests. The lookup through `workspace.md` is gone. `plan.md` alone carries `disable-model-invocation: true` (`:3`); `main` had the flag on no command | main `spec.md` L19, `plan.md` L7 | Restore from main and re-apply the change |
| 7 | `skills/context-engineering/SKILL.md` | `sync --check` fails. The title line is gone | `upstream.lock.json:131`; `:6` | Repair. The edit can land only with G17 |
| 8 | `skills/planning-and-task-breakdown/` (deleted) | The rename is not complete. Two Gemini commands call a skill that does not exist, and no check reports it | `commands/planning.toml:4`, `:6`; `commands/build.toml:44`; `references/definition-of-done.md:3`; `README.md:67`, `:84`; `evals/lifecycle/no-overload/graders/no-lifecycle-skill.md:4`; `evals/lifecycle/plan-three-questions/graders/plan-fired.md:4`; `scripts/evals/interview-driver.ts:49`; `scripts/evals/__tests__/plan-three-questions.test.ts:228`, `:383`; `upstream.json:14`, `:61`, `:62`; `upstream.lock.json:341` | Repair: finish the rename in these places |
| 9 | `skills/interview-me/SKILL.md` | It sends research to "the **research** skill" (`:57`); no such skill exists. Its Resume procedure is gone, and `docs/agents/workspace.md:77` and `skills/setup-brain/workspace.md:76` still send the agent there. `RESEARCH.md`, `CONVERSATION.md` and the researcher agent lost their only skill caller. The idea template has the columns Task, Decision, Blocked by, Status, Record (`:75-77`); the tool reads other columns (`scripts/workspace/schema.ts:218`, `scripts/workspace/map.ts:122`). A probe idea from that template, in a scratch copy with valid YAML, gets the finding "map: no table with the columns # \| Question \| Type \| Status \| Blocked by \| Result" from `brain check`, and `brain status` shows it with an empty frontier | main L139-145, L195-203 | Restore from main and re-apply the change. N1 decides which branch ideas return |
| 10 | `skills/spec-driven-development/SKILL.md` | No title, and all 15 headings are one level too deep (`### Overview` at `:6`). The template's fields `version`, `idea`, `decisions`, `blocked_by` are each a finding in `brain check` (`scripts/workspace/schema.ts:234-236`) | UPSTREAM L6; 8 `###` and 7 `####` | Restore from main and re-apply the change |
| 11 | `skills/task-decomposition/SKILL.md` | No title. The typo "a2cceptance" (`:173`). Two lead-in lines run together (`:24-26`) | UPSTREAM L6 | Repair |
| 12 | `docs/getting-started.md`, `docs/adoption-guide.md` | Dead links: an empty target (getting-started `:3`), `docs/skill-anatomy.md` (`:65`), `README.md#all-25-skills` (adoption-guide `:5`). Each guide links the other with a `tree/main` URL that fails until the merge | `git ls-files docs` | Repair |

Three effects reach further than a test:

- **A consumer still gets the old model.** `docs/agents/workspace.md` is a copy of the template `skills/setup-brain/workspace.md`. The branch edited the copy only. The next setup run writes the template's text back (`scripts/setup/write.ts:30-31`).
- **Five eval cases cannot pass as written.** `lifecycle/plan-three-questions` is certain: its grader needs a Skill call with the deleted name. `build-clean-context`, `build-parallel`, `interview-parallel-research` and `spec-underspecified` follow from the text of the branch; no live eval ran.
- **A session in this repo follows the skills of `main`.** `.claude/settings.json` turns on the installed plugin `brain@acmelabs` (0.13.0). The skills that this evaluation loaded came from that install, not from the branch.

### 4.2 Contradicts STANDARD

| File | Rule | Evidence | Action |
| --- | --- | --- | --- |
| `skills/interview-me/SKILL.md` | S1, S2 | Tasks are rows of a Map table in `idea.md`, written and edited by hand (`:56`, `:75-79`, `:110`). No line names the idea folder or a task file | Restore from main and re-apply the change, with task files |
| same | S3 | Status `open` and "done" (`:78-79`, `:90`, `:106`). `:93` says the statuses match spec tasks; only `docs/agents/workspace.md:68` names three of those, and no skill defines them. The idea itself has no state | Same |
| same | S5, S7 | A research record id sits in a task's "Blocked by" (`:57`, `:79`). S7 says research reaches a task only through decisions | Same; N2 decides |
| same | S11 | Research runs "in parallel, in the background" with no cap (`:57`) | Same |
| `skills/task-decomposition/SKILL.md` | S1, S3, S5, S6, S9 | A task is a `## Task [N]:` block (`:80`) with bold labels. It has no file name, no frontmatter, no state, no `requirements:`, `design:` or `decisions:`, and no wiki link (`:79-100`) | Repair, after O1, O5, O6, O7, O8 and O10 |
| same | S4, S11 | A checkpoint is a block of its own with "Review with human" (`:111-119`), not a task assigned to the user that later tasks are blocked by | Repair |
| `skills/spec-driven-development/SKILL.md` | S3 | The spec template has no state (`:116-121`). The delta spec has `Status: proposed` and `Status: implemented` in its body (`:255`, `:275`) | Restore from main and re-apply; O7 and N3 decide |
| same | S8 | The template's `## Success Criteria` holds free text and no `### REQ-NNN:` heading (`:151-152`) | Same |
| same | S1, S6, S9 | The task template is a checklist item (`:218-223`). It differs from the template in task-decomposition | Same |
| same | S11 | Checkpoints sit "between groups of tasks" (`:196`), under the heading "Phase 2: Plan" (`:188`). A checkpoint is not yet a task | Same |
| `.claude/commands/build.md` | S4, S11 | One session runs each task in turn (`:27-35`). `:34` says "This is the only human gate"; a task assigned to the user no longer stops the build (main L46, L80 did) | Restore from main and re-apply |
| `docs/agents/workspace.md` | S1 | An idea is one file `IDEA-NNN-<slug>.md` (`:54`) | Restore from main; re-apply in the template first |
| same | S3 | `define`, `specced`, `done`, `parked` (`:68`, `:79`, `:80`) | Same; O4 decides `parked` |
| same | S7 | A task file carries `spec: SPEC-012` (`:61`) | Same |
| `GLOSSARY.md` | S1, S3 | An idea is "kept in one file" (`:18`) with the four old statuses (`:19-21`) | Repair; O4 and O11 decide |
| `docs/ideas/IDEA-015-board.md` | S1, S3, S5 | One file, `status: define` (`:3`), eight tasks as rows of a `## Map` table (`:70-81`). The tool wrote it from the old template | No action on the branch. It moves with the other ideas (G7) |
| `docs/decisions/DEC-121-each-task-is-one-markdown-file.md` | S1 | The file name starts with `TASK-` and the id (`:21`); the file sits in its channel's directory (`:20`). The record rules the board's tasks. It agrees with the standard on one Markdown file for each task, with the id and the state in frontmatter (`:19-23`) | A new decision after O5 |
| `docs/decisions/DEC-120-board-gives-the-whole-api-but-access-control.md` | S3, S4 | The board gives the whole Vercel Board API (`:15`). That API has seven states, and its `blocked` means held for a person (`docs/intent/board/pages/concepts-tasks.md:91-97`) | A decision after N6 |
| `DEC-120`, `DEC-121` | S6 | `from:` and `evidence:` (`:9`, `:10` in each) | After O9 |

The branch also contradicts itself, against G5:

- `GLOSSARY.md:35` and `:39` say to avoid "map" and "row". `skills/interview-me/SKILL.md`, from the same commit, uses "map" 15 times and keeps a table of rows.
- `GLOSSARY.md:45-47` defines a research task as a task. `skills/interview-me/SKILL.md:89`, `:150` and `:169` say research is never a task of the idea.
- The changed files hold three task formats: a table row (interview-me `:76-79`), a checklist item (spec-driven-development `:218-223`) and a `## Task [N]:` block (task-decomposition `:79-100`). None is the standard's.
- `GLOSSARY.md:10-13` says Stage for the lifecycle. `skills/using-brain/SKILL.md:8`, `:12`, `:164` and both guides say "phase".
- The three Claude commands and the three commands in `commands/*.toml` now describe two models. The `.toml` set is byte-identical to `main`.
- Old words stay in the changed files: "research rows in an interview" (`docs/agents/workspace.md:17`), "its stage from current rows" (`:38`), "Cite a task as `IDEA-004#03`" (`:60`), "five phases" (`skills/interview-me/SKILL.md:30`), "a map of specs … Phase 0" (`.claude/commands/spec.md:16`).

### 4.3 Removed Brain behaviour that G6 says must stay

The files that started from Addy's text dropped what Brain had added. Counts are mentions on `main`, then on the branch.

| Behaviour | Where `main` had it | Branch | Action |
| --- | --- | --- | --- |
| The parallel build: every ready task at once up to the cap, a reason before fewer, the critical path first, a worktree from the branch head, never `main`, one merge at a time, the check after each merge, one writer, the rebase, the stop at a checkpoint, the result file, the worktree fallback | `.claude/commands/build.md` L56-106; `skills/incremental-implementation/SKILL.md` L209-227 | 0 lines in a Claude command or a skill. The last copy is `commands/build.toml:54-96` | Restore from main and re-apply, in task words |
| `brain new-doc` for every numbered file | spec-driven-development 8, using-brain 1, interview-me 3, the planning skill 3, the three commands 2 | 0, 0, 1, 0, 0 | Same |
| `brain check` as the done test | spec-driven-development 3, the planning skill 4, interview-me 4, the three commands 2 | 0, 0, 2, 0 | Same |
| Questions through ask-user-question, one per decision | spec-driven-development 3, using-brain 5, interview-me 6, incremental-implementation 1, the planning skill 1, the three commands 3 | 0, 0, 3, 0, 0, 0. The list "ASSUMPTIONS I'M MAKING … Correct me now or I'll proceed" is back (`skills/spec-driven-development/SKILL.md:69-78`, `skills/using-brain/SKILL.md:52-57`); `using-brain.test.ts:62` forbids it | Same |
| The lookup through `docs/agents/workspace.md` | spec-driven-development 3, using-brain 3, incremental-implementation 4, the planning skill 3, the three commands 4 | 0 in each | Same |
| The plain-talk block in a sub-agent brief | `.claude/commands/build.md` L64 | 0 | Same |
| Session start: the six Start steps, session state, the stage boundaries, the six stages, the command table | `skills/using-brain/SKILL.md` L10-21, L88-116 | Gone | Same |
| The interview's saved state: Resume, continuous writes, the whole-map pass, the Finish checks, research agents under the cap, the mode with no repo | `skills/interview-me/SKILL.md` L195-203, L61-86, L112-125, L171-193, L137-159, L16 | Gone | Same; N1 and N9 decide the scope |
| The spec workflow: reuse of settled requirements, test seams and "Prior-art tests", the prototype detour | `skills/spec-driven-development/SKILL.md` L91-95, L97, L147, L99-106 | Gone. `skills/test-driven-development/SKILL.md:44` still reads "Prior-art tests" from the spec | Same |
| Planning rules that the new model still needs: planning writes no code, prefactor first, expand-migrate-contract, glossary words in task titles, three approvals through ask-user-question | `skills/planning-and-task-breakdown/SKILL.md` L34, L32, L82-88, L92, L141-155 | Gone | Put back in task-decomposition |
| The commit contract | `build.md` L17, incremental-implementation L23, using-brain L63, L96 | Of the skills and commands, only `commands/build.toml:16` links it. `protocol/PROTOCOL.md:55` still names it | Restore from main |
| Callers of `prototype`, `writing-for-agents`, `references/brain/stage-boundaries.md`, `skills/interview-me/RESEARCH.md`, `CONVERSATION.md`, `claude/agents/researcher.md` | spec-driven-development, interview-me, using-brain | No skill and no Claude command names them | Restore from main |

Two guard tests assert the old model and must change with the standard, or a restore turns them green and the standard turns them red again:

- `scripts/lifecycle/__tests__/spec-folder.test.ts:34` wants the text `specs/SPEC-NNN-<slug>/` in `build.md`.
- `scripts/lifecycle/__tests__/parallel-build.test.ts:37` wants the words "checkpoint row on the frontier stops the build". The rule at `:35` is named "one writer of plan rows and todo ticks", but its pattern holds no old word.

### 4.4 Unrelated to the goal

| Item | What it is | Action |
| --- | --- | --- |
| `.claude/settings.json` | Turns on the installed plugin for sessions in this repo | None for the goal. Note its effect in 4.1 |
| `docs/research/RES-264-vercel-board-docs.md`, `docs/research/RES-265-mod-api-of-claude-code.md` | Research records of the board work. RES-264 is the source of the six states. It names a folder that does not exist: `docs/intent/vercel-board/pages/` (`:17`) | None |
| 16 pages under `docs/intent/board/pages/`: `access.md`, `cli-reference.md`, `concepts.md`, `concepts-actors.md`, `concepts-boards.md`, `concepts-channels.md`, `concepts-events.md`, `concepts-labels.md`, `concepts-sync.md`, `concepts-tasks.md`, `concepts-threads.md`, `guides.md`, `guides-agent-swarm.md`, `guides-agents-in-slack.md`, `overview.md`, `sdk.md` | Notes on the Vercel Board docs. `concepts-tasks.md` is the source of the states in S3 and S4; `cli-reference.md` and `sdk.md` are a model for the task commands of G2 | None |
| The new interview flow in `skills/interview-me/SKILL.md` | One decision task per session (`:30`), a hypothesis with a confidence number (`:43-50`), a guess with each question (`:98-105`). The standard asks for none of it | Revert, unless Peter keeps items by name (N1) |
| Addy's guide text that Brain does not do | "Load three essential skills into your rules file" (`docs/getting-started.md:23`); "do not preload `using-brain`" (`docs/adoption-guide.md:31`, against `protocol/PROTOCOL.md:5`); "need no migration" (`docs/getting-started.md:11`, against `README.md:30`); "all 25 skills" (`docs/adoption-guide.md:68`; Brain has 33) | Repair |
| The removal of host text in six skills and three commands | The standard does not mention other hosts | Wait for O13 |

One more fact about the source of the pasted text. The three commands and the two guides match UPSTREAM of about 28 October (`fdbc55a`), not `57d90c8`. Four skills (using-brain, incremental-implementation, task-decomposition, context-engineering) match the old pin `c004a74`. So the branch lacks the delta spec route that UPSTREAM added to `/spec` and `/build` on 13 November, which S10 needs.

## 5. Missing

Each group lists what a complete update needs and the branch lacks. "Blocked by" names the open points of section 6 and the items that must come first, so that each row can become a task.

No file under `scripts/`, `evals/`, `protocol/`, `specs/`, `docs/ideas/` (but the new IDEA-015), `commands/` or `.github/` changed on the branch. So every item below is missing on `main` too.

### G1 Create

Nothing creates a file of the standard. `brain new-doc` knows IDEA, DEC, RES and SPEC (`scripts/workspace/new-doc.ts:29-40`). It writes a one-file idea (`:30`) and a spec folder with `spec.md`, `tasks/plan.md` and `tasks/todo.md` (`:37`). The branch's skills tell the agent to write task files by hand (`skills/spec-driven-development/SKILL.md:200`, `skills/task-decomposition/SKILL.md:142-144`, `.claude/commands/plan.md:16`).

| # | Missing | Files to change or create | Blocked by |
| --- | --- | --- | --- |
| 1.1 | A task file from the tool, for an idea task and for a spec task | `scripts/workspace/new-doc.ts`, a new `scripts/workspace/templates/task.md`, `scripts/workspace/schema.ts`, `scripts/brain.ts` | O1, O5, O6, O7, O8, O10 |
| 1.2 | An idea folder with `idea.md` | `scripts/workspace/new-doc.ts:30`, `scripts/workspace/templates/IDEA.md` | O4, O7, O11 |
| 1.3 | A spec template of the standard: state, `version`, `idea`, `decisions`, `blocked_by`, `### REQ-NNN:` headings, "Out of Scope (Deferred)", risks | `scripts/workspace/templates/spec.md`; remove `templates/plan.md` and `templates/todo.md`; `new-doc.ts:37` | O3, O6, O7 |
| 1.4 | A delta spec template and its create path | A new template; `new-doc.ts` | N3 |
| 1.5 | Decision and research templates in the standard's fields and words | `scripts/workspace/templates/DEC.md:9-10`, `templates/RES.md:5`, `:13`, `:22` | O9, O10, N18 |
| 1.6 | One source for each template. Today the skill templates and the tool templates differ (`skills/spec-driven-development/SKILL.md:112-160` against `templates/spec.md`) | The three skills point at the tool's templates. Keep the test pattern of `scripts/workspace/__tests__/schema.test.ts:119-126`, which fills each template and checks it | 1.1 to 1.4 |
| 1.7 | Every create path goes through the tool | `skills/interview-me`, `skills/idea-refine`, `skills/spec-driven-development`, `skills/task-decomposition`, `.claude/commands/spec.md`, `.claude/commands/plan.md`; `protocol/PROTOCOL.md:15` names task files too | 1.1 to 1.4 |

### G2 Keep current

There is no code for this condition. `scripts/brain.ts:32-37` has four commands. No command changes an idea, a spec or a task after it exists. `scripts/workspace/new-doc.ts:91` writes new files only. The setup writer writes `docs/agents/workspace.md`, and the migrate mode moves files once (`scripts/setup/migrate.ts:734`). No changed skill says who changes a state: the words `claimed`, `canceled` and "task index" have 0 hits in the seven changed skill files.

| # | Missing | Files to change or create | Blocked by |
| --- | --- | --- | --- |
| 2.1 | Commands to claim, complete, fail and cancel a task, and to set `blocked_by` | A new `scripts/workspace/task.ts`; `scripts/brain.ts` | O1, O2, O7, N7, N8 |
| 2.2 | Blocked and ready, worked out from task files and from edges between items | `scripts/workspace/graph.ts` (keep `findCycle` `:27-57` and `blockersOf` `:64-81`); a reader of task files in place of `scripts/workspace/map.ts`; `scripts/workspace/effort.ts` | O6, O7 |
| 2.3 | The task index, generated into `idea.md` and `spec.md` | A new `scripts/workspace/index.ts` | O7, O10 |
| 2.4 | "Blocks" shown on the other item | `index.ts`, `scripts/workspace/status.ts` | 2.2 |
| 2.5 | The text that says who changes a state | `protocol/PROTOCOL.md:51`, `:54` (the file has 3,950 of its 4,000 allowed characters); `references/brain/commit-contract.md:9`; `.claude/commands/build.md`; `skills/incremental-implementation/SKILL.md` | 2.1 |
| 2.6 | The state of an idea and of a spec, worked out: blocked while a `blocked_by` item is open; an idea completed when its destination exists; a spec completed when its tasks are | `scripts/workspace/effort.ts`, `scripts/workspace/status.ts`, the new `index.ts` | O7, O11, N7, N13 |

### G3 Check

`brain check` enforces the old model, and it rejects each file that follows the standard. A standard `spec.md` gets "not a field of a spec file" for `state`, `version`, `idea`, `decisions` and `blocked_by` (`scripts/workspace/schema.ts:234-236`). `IDEA-004-follow-ups/idea.md` and `tasks/T01-schema.md` each get a name finding (`scripts/workspace/check.ts:61`, `:67-71`).

| # | Missing | Files to change or create | Blocked by |
| --- | --- | --- | --- |
| 3.1 | A schema with a task type, the six states and the standard's fields | `scripts/workspace/schema.ts`: file types `:15`, idea statuses `:136`, `sources` `:189`, plan and todo `:196-197`, row statuses `:210` | O1, O6, O7, O9 |
| 3.2 | Name rules for an idea folder and a task file; a check of each wiki link to a `REQ` or `DES` heading (S9); `### REQ-NNN:` under `## Success Criteria` (S8); a stale task index; `blocked_by` targets and cycles | `scripts/workspace/check.ts`. The stale-section compare at `:379-416` is the pattern for the index | O3, O5, O6, O10 |
| 3.3 | The default `docs/specs`; one "migrate" line when the layout number is old. Today only the setup writer and the migrate mode read the number (`scripts/setup/write.ts:183`, `:196`; `scripts/setup/migrate.ts:865-866`); `check`, `status`, `plan` and `new-doc` ignore it | `scripts/workspace/config.ts:40`, `:45`, and a finding for a key it does not know | N11 |
| 3.4 | `brain check` in pull request CI | `.github/workflows/ci.yml` | N22 |
| 3.5 | A guard that keeps old-model words out of live files (G5) | `scripts/lifecycle/names.ts:32-60`. The retired-name list does not hold `planning-and-task-breakdown` | N4 |
| 3.6 | A check that sees a dead skill name written without the `brain:` prefix | `scripts/lifecycle/check-refs.ts:24-26` | — |

An unquoted wiki link in frontmatter is a list in a list for the YAML parser: `requirements: [[SPEC-009-workspace#REQ-003]]` parses to `[["SPEC-009-workspace#REQ-003"]]`. The schema's list rule accepts strings only (`scripts/workspace/schema.ts:62-70`). O6 must settle the form.

### G4 Report

`brain status` reports rows. The hook needs no change: it prints the `report` list of `brain status --json` (`scripts/hooks/session-start.ts:19`, `:44`).

| # | Missing | Files to change or create | Blocked by |
| --- | --- | --- | --- |
| 4.1 | A report from tasks and states. "Waiting on the user" is each ready task assigned to the user | `scripts/workspace/status.ts:29`, `:47`, `:106`, `:171`; `scripts/workspace/effort.ts:35`, `:49`, `:65` | O1, O4, O10, G2 |
| 4.2 | `brain plan` goes (S11). Its cap, its critical path and its shared-file warning (`scripts/workspace/plan.ts:81-94`) move to the report of ready tasks | `scripts/workspace/plan.ts`, `scripts/brain.ts:25`, `package.json:27` | G2 |
| 4.3 | Hook tests with the new report lines | `scripts/hooks/__tests__/session-start.test.ts:37`, `:248`, `:265`; `scripts/evals/__tests__/fresh-repo-resume.test.ts:317` | 4.1 |
| 4.4 | Status command text | `.claude/commands/status.md:2` ("rows and records") | — |

### G5 One description

These live files still state the old model. None changed on the branch. All are blocked by the model answers (O1 to O12), by O13 for the host files, and by N4 for the word rule.

| Group | Files and lines |
| --- | --- |
| Protocol and its three rendered files | `protocol/PROTOCOL.md:45` ("research row"), `:51` ("the row in the map or in `tasks/plan.md`"), `:54` ("a do row"); rendered into `protocol/AGENTS-block.md`, `rules/protocol.md`, `GEMINI.md` |
| Root files | `README.md:47`, `:67`, `:76`, `:84`, `:137`; `AGENTS.md:30`; `package.json:27`; `scripts/brain.ts:22`, `:25` (usage text) |
| Docs | `docs/agents.md:13`, `:21-22`, `:46`; `docs/install/claude-code.md:41`, `:55`; `docs/install/prerequisites.md:42`; `docs/install/codex.md:43-44`; `docs/install/gemini-cli.md:34`; `docs/install/antigravity.md:49`; `docs/evals/interview-recovery.md:37`, `:40`; `docs/agents/history/STATUS.md:3`, `:5` |
| setup-brain (what a consumer gets) | `skills/setup-brain/workspace.md:2`, `:7`, `:53`, `:56`, `:59-61`, `:67`, `:79`; `skills/setup-brain/SKILL.md:47`; `skills/setup-brain/MIGRATION.md:11`, `:19` |
| Other skills | `skills/idea-refine/SKILL.md:168-212`; `skills/idea-refine/examples.md:176-417`; `skills/interview-me/RESEARCH.md:3`, `:12`, `:29`, `:36`, `:50`; `skills/interview-me/CONVERSATION.md:9-25`; `skills/domain-modeling/DEC-FORMAT.md:28-29`, `:43-44`; `skills/code-review-and-quality/SKILL.md:47`, `:78`; `skills/documentation-and-adrs/SKILL.md:48-51`; `skills/ask-user-question/evals/files/overflow-fixture.md:18`, `:20` (a fixture of the layout 1 migration) |
| References and agents | `references/brain/stage-boundaries.md:5-18`; `references/brain/commit-contract.md:9`, `:11`; `references/brain/agent-brief.md:5`, `:13`; `references/definition-of-done.md:3`, `:55`; `claude/agents/researcher.md:3` |
| Commands | `commands/spec.toml:18-20`; `commands/planning.toml:4-20`; `commands/build.toml:11-104`; `commands/review.toml:4`; `commands/test.toml:4`; `.claude/commands/status.md:2`; `.claude/commands/review.md:5`; `.claude/commands/test.md:5` |
| A decision that is live text | `docs/decisions/DEC-004-capability-map-brain.md:20` (`AGENTS.md` names it as the capability map) |

No file in the repo describes the core of the new model. A wiki link (S9), `DES-` (S6), the states `canceled` and `failed` (S3) and a state command (G2) have 0 hits in live text. "Task index" is a term in `GLOSSARY.md:33-34` and `docs/agents/workspace.md:54`, and `claimed` is in `docs/agents/workspace.md:40` and `:68`. No file says how either comes about.

### G6 Nothing lost

The list is section 4.3. Each row there is a restore from `main`, restated in task words. Four test files guard this behaviour and have no source file of their own: `parallel-build.test.ts`, `spec-folder.test.ts`, `subagent-block.test.ts` and `using-brain.test.ts` (350 lines). Three of them pin old-model words. They must be rewritten with the text, or a correct rewrite fails them. Blocked by O13 (the Gemini copies), N1, N4, N5.

### G7 Migrated

setup-brain migrates layout 1 to layout 2 and nothing else. A run on a layout 2 repo stops: "the repo is migrated, so nothing moves" (`scripts/setup/migrate.ts:866-868`).

| # | Missing | Files to change or create | Blocked by |
| --- | --- | --- | --- |
| 7.1 | A migration from layout 2 to the new layout, in one commit with undo | `scripts/setup/migrate.ts` (keep the commit and undo code `:733-858`); `scripts/workspace/map.ts` stays as the reader of old rows | O4, O9, O10, N11, N12, N13, N16, N17 |
| 7.2 | The layout number goes up. It sits in at least eight places | Four constants: `scripts/workspace/old-layout.ts:17`, `scripts/workspace/config.ts:45`, `scripts/setup/workspace-config.ts:43`, `skills/setup-brain/workspace.md:2`. Four texts: `scripts/setup/migrate.ts:130`, `skills/setup-brain/MIGRATION.md:19`, `evals/setup/migrate-08/graders/workspace-layout.md:6`, `docs/agents/workspace.md:2` | 7.1 |
| 7.3 | Brain's 13 ideas as folders. They hold 60 map rows (52 in the 12 older ideas, 8 in IDEA-015). Four ideas are `parked` | `docs/ideas/*` | 7.1, O4 |
| 7.4 | Brain's 9 specs under `docs/specs/`, each with a state, `version` and the relation fields. 61 numbered criteria become `### REQ-NNN:` sections | `specs/*` | 7.1, N13 |
| 7.5 | The 8 `plan.md` and 8 `todo.md` files. They hold 107 tasks and 14 checkpoint items, all ticked, in the format from before layout 2. `brain plan` cannot read any of them | `specs/*/tasks/` | N12 |
| 7.6 | 12 of 15 decision records carry `from:` and `evidence:` | `docs/decisions/*` | O9 |
| 7.7 | A decision that reverses DEC-003 and DEC-005 (root `specs/`) | A new decision record | N11 |
| 7.8 | The setup-brain text and its migrate eval | `skills/setup-brain/SKILL.md`, `MIGRATION.md`, `workspace.md`; `evals/setup/migrate-08` and a case that starts at layout 2 | 7.1, N17 |

### G8 Proven

| # | Missing | Files to change or create | Blocked by |
| --- | --- | --- | --- |
| 8.1 | Tests that assert the new model | The 96 script files with the verdict "rebuild" in the G13 tables, among them 46 fixture files under `scripts/workspace/__tests__/fixtures/` | G1 to G4 |
| 8.2 | Evals that assert the new model. Ten of 20 case folders (97 files) assert the old one, and none asserts the new one | `evals/lifecycle/adr-is-dec`, `build-clean-context`, `build-parallel`, `interview-parallel-research`, `interview-resume`, `no-overload`, `plan-three-questions`, `spec-underspecified`; `evals/setup/fresh-repo`, `migrate-08`; the 15 cases in `scripts/evals/interview-cases.ts` and `keystone-cases.ts` | O1, O7, O9, O10, O19 |
| 8.3 | A changeset | `.changeset/` holds `config.json` and `README.md` only | — |
| 8.4 | `bun run check` and `bun run validate` pass | Section 4.1. A merge as it stands also fails the release job at `bun test` (`.github/workflows/release.yml:53`) | Section 4 |

### G9 Decided

No decision record answers an open point. Section 6 holds 23 open points of the BRIEF and 22 new ones. Four decisions are certain to be needed: the reversal of DEC-003 and DEC-005, the task file name against DEC-121, the hosts (O13) and the end of the upstream sync (G17).

### G10 to G12 Skill standard, enforcement, evals

| # | Missing | Files to change or create | Blocked by |
| --- | --- | --- | --- |
| 10.1 | The skill standard in Brain | `docs/skill-anatomy.md`. UPSTREAM's doc calls the five sections "recommended" (`docs/skill-anatomy.md:46`), and UPSTREAM's lint makes them errors | O15, O16, O17, N19 |
| 10.2 | 13 of 33 skills fail the lint, and 8 have no title line. Six skill files carry paste escapes | The skills table below | O15, O16; G17 for the vendored ones |
| 11.1 | The lint and the link check inside `bun run check` and CI. Today `lifecycle:check` covers three small parts: frontmatter with name and description, body size, skill names | Ports of UPSTREAM `scripts/lib/skill-lint.js`, `validate-skills.js`, `validate-reference-links.js`; `package.json:15`; `.github/workflows/ci.yml` | O14, O15 to O18 |
| 11.2 | A rule for the title line and for paste escapes. The lint passes a damaged skill | The lint | N19 |
| 12.1 | The tier definition | `evals/README.md` | O19 |
| 12.2 | A case file for each of 33 skills. UPSTREAM has a file for 25 of them; 8 Brain skills have none; two file names and four `owner` values need Brain's names; two expected outputs name old paths | `evals/cases/<skill>.json` | O19 |
| 12.3 | A place for `evals/cases/` and `evals/fixtures/` that the plugin eval scan and `scripts/evals/__tests__/suite.test.ts:7-18` do not read as cases | The manifest key that scopes the scan; `suite.test.ts`; the paths of 12 scaffolds and 13 dry checks if the 20 cases move | O19 |
| 12.4 | Behaviour cases for the seven named skills. Today idea-refine has no case; spec-driven-development and test-driven-development have an entry and no grader; the one task-decomposition case grades the deleted name | Plugin eval cases | O19, G1 to G4 |
| 12.5 | Cases that check written files against S1 to S12. No grader can run `brain check` (`evals/lifecycle/adr-is-dec/graders/passes-check.md:9`); today a dry check holds a copy of each rule | Plugin eval cases and their dry checks | G3 |

**The skills table.** Codes in the lint column: `SEC n` means n of the 5 required sections are missing; `FILE` means a sibling file name is not lowercase; `WHEN` means the description has no "Use when" that the pattern accepts; `KEY` means a frontmatter key is outside the allow-list. Origin comes from `upstream.lock.json`: `files` is vendored, `seeds` is seeded, unlisted is Brain's own; "AS" is agent-skills and "MP" is mattpocock/skills. "UP" is the UPSTREAM case file. Cause classes are those of section 2.4.

| # | Skill | Origin | Lines / bytes | Sibling files | Lint on branch | Link errors | H1 | Eval case | To pass `docs/skill-anatomy.md` | Cause class |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 1 | api-and-interface-design | vendored AS | 367 / 14,884 | none | passes | 0 | yes | Brain: none. UP: yes | Nothing | passes |
| 2 | ask-user-question | Brain's own | 418 / 19,646 | 11: `evals/README.md`, `evals/evals.json`, 5 in `evals/files/`, 4 in `references/` | `SEC 5`; `FILE evals/README.md` | 0 | yes | Brain: `question/plan-approval`; `lifecycle/spec-underspecified` (one grader); skill-local `evals/evals.json` (8 cases). UP: none | Add the 5 sections, or an exemption with its reason (the layout is Setup, Core Patterns, Common Mistakes, References). Move or rename `evals/README.md` | own values (O15) |
| 3 | browser-testing-with-devtools | vendored AS | 317 / 14,539 | none | passes | 0 | yes | Brain: none. UP: yes | Nothing | passes |
| 4 | ci-cd-and-automation | vendored AS | 390 / 11,332 | none | passes | 0 | yes | Brain: none. UP: yes | Nothing | passes |
| 5 | code-review-and-quality | seeded AS | 310 / 18,914 | `REVIEW-CRITERIA.md` | `FILE REVIEW-CRITERIA.md` | 2 (L256, L257) | yes | Brain: `lifecycle/review-one-verdict`. UP: yes | Rename 1 file (2 files name it). Links wait for O17 | file name: own values (O15). Links: no job (O17) |
| 6 | code-simplification | vendored AS | 331 / 13,545 | none | passes | 0 | yes | Brain: none. UP: yes | Nothing | passes |
| 7 | codebase-design | vendored MP | 114 / 6,446 | `agents/openai.yaml`, `DEEPENING.md`, `DESIGN-IT-TWICE.md` | `SEC 5`; `FILE` x2 | 0 | yes | Brain: none. UP: none | 5 sections, or an exemption (it is a vocabulary reference). Rename 2 files. Vendored: no edit before G17 | own values (O15) |
| 8 | constraint-driven-development | vendored AS | 311 / 21,008 | `references/floor-guard.md` | passes | 0 | yes | Brain: none. UP: yes | Nothing | passes |
| 9 | context-engineering | vendored AS, edited on the branch | 348 / 15,248 | none | passes | 0 | **no** (main yes, UPSTREAM yes) | Brain: none. UP: yes | Restore the H1. Remove the `\[` and `\]` escapes (L77, L79) | lint passes; damage |
| 10 | debugging-and-error-recovery | seeded AS | 392 / 19,136 | `scripts/hitl-loop.template.sh` | passes | 0 | yes | Brain: `lifecycle/verify-no-loop`. UP: yes | Nothing for the lint | passes |
| 11 | deprecation-and-migration | vendored AS | 247 / 12,642 | none | passes | 0 | yes | Brain: none. UP: yes | Nothing | passes |
| 12 | documentation-and-adrs | vendored AS | 288 / 9,848 | none | passes | 0 | yes | Brain: none. UP: yes | Nothing | passes |
| 13 | domain-modeling | seeded MP | 76 / 4,217 | `agents/openai.yaml`, `DEC-FORMAT.md`, `GLOSSARY-FORMAT.md` | `SEC 5`; `FILE` x2 | 0 | yes | Brain: `lifecycle/adr-is-dec`. UP: none | 5 sections or an exemption. Rename 2 files (5 files name `DEC-FORMAT.md`) | own values (O15) |
| 14 | doubt-driven-development | vendored AS | 243 / 16,647 | none | passes | 2 (L46, L229) | yes | Brain: none. UP: yes | Links wait for O17 | lint passes. Links: no job (O17) |
| 15 | frontend-ui-engineering | vendored AS | 328 / 10,711 | none | passes | 1 (L297) | yes | Brain: none. UP: yes | Link waits for O17 | lint passes. Link: no job (O17) |
| 16 | git-workflow-and-versioning | vendored AS | 355 / 14,141 | none | passes | 0 | yes | Brain: none. UP: yes | Nothing | passes |
| 17 | handoff | vendored MP | 16 / 894 | `agents/openai.yaml` | `KEY argument-hint`; `KEY disable-model-invocation`; `WHEN`; `SEC 5` | 0 | **no** (main no) | Brain: none. UP: none | Allow the 2 keys, or move the skill to a command. Exempt a user-invoked skill from "Use when", or add one. 5 sections or an exemption (the body is 5 paragraphs) | keys and `WHEN`: no job (O16). Sections: own values (O15) |
| 18 | idea-refine | seeded AS | 259 / 16,736 | `examples.md`, `frameworks.md`, `refinement-criteria.md` | `SEC 3` (Overview, When to Use, Common Rationalizations) | 0 | yes | Brain: none. UP: yes | Add 3 sections. UPSTREAM has them (its L8, L12, L165) | should meet |
| 19 | incremental-implementation | seeded AS | 344 / 9,674 | none | passes | 1 (L344) | **no** (main yes, UPSTREAM yes) | Brain: `lifecycle/build-clean-context`, `lifecycle/build-parallel` (both through `/brain:build`). UP: yes | Restore the H1. Remove the double line spacing. Repair the table at L290-304. Fix `\~` (L18), the lost `(` (L278) and 2 lost `typescript` fence tags | lint passes; damage. Link: no job (O17) |
| 20 | interview-me | seeded AS | 173 / 9,951 | `CONVERSATION.md`, `RESEARCH.md` | `FILE` x2 | 0 | yes | Brain: `lifecycle/interview-resume`, `lifecycle/interview-parallel-research`, `lifecycle/spec-underspecified`. UP: yes | Rename 2 files (9 files name `RESEARCH.md`). Remove `\~` (L50, L138, L155) | file names: own values (O15). Escapes: damage |
| 21 | observability-and-instrumentation | vendored AS | 238 / 13,948 | none | passes | 1 (L238) | yes | Brain: none. UP: yes | Link waits for O17 | lint passes. Link: no job (O17) |
| 22 | performance-optimization | vendored AS | 496 / 21,717 | none | passes (4 lines under the budget) | 2 (L366, L443) | yes | Brain: none. UP: yes | Links wait for O17 | lint passes. Links: no job (O17) |
| 23 | prototype | vendored MP | 26 / 2,931 | `agents/openai.yaml`, `LOGIC.md`, `UI.md` | `SEC 5`; `FILE` x2 | 0 | yes | Brain: none. UP: none | 5 sections or an exemption (it routes to 2 files). Rename 2 files. Vendored: no edit before G17 | own values (O15) |
| 24 | security-and-hardening | vendored AS (security pin) | 216 / 17,578 | `references/hardening-patterns.md` | passes | 6 (`SKILL.md` L119, L140, L166; `references/hardening-patterns.md` L5, L9, L213) | yes | Brain: none. UP: yes | Links wait for O17 | lint passes. Links: no job (O17) |
| 25 | setup-brain | Brain's own | 94 / 8,778 | `agents/openai.yaml`, `capabilities.md`, `domain.md`, `workspace.md`, `MIGRATION.md`, `ROOT-CLEANUP.md` | `WHEN`; `SEC 5`; `FILE` x2 | 0 | yes | Brain: `setup/fresh-repo`, `setup/fresh-repo-resume`, `setup/migrate-08`, `setup/second-run`. UP: none | Change "Use on first setup" to "Use when ...". 5 sections or an exemption (it has numbered steps 1 to 6). Rename 2 files | `WHEN`: should meet. Sections and files: own values (O15) |
| 26 | shipping-and-launch | vendored AS | 330 / 11,404 | none | passes | 4 (L281-284) | yes | Brain: none. UP: yes | Links wait for O17 | lint passes. Links: no job (O17) |
| 27 | source-driven-development | vendored AS | 216 / 10,038 | none | passes | 0 | yes | Brain: `lifecycle/skill-not-skipped`. UP: yes | Nothing | passes |
| 28 | spec-driven-development | seeded AS | 317 / 15,848 | none | `SEC 5` | 0 | **no** (main yes, UPSTREAM yes) | Brain: no case grades this skill. UP: yes | Add the H1 and move each heading up one level. Remove `\~` (L212) | damage |
| 29 | task-decomposition | unlisted in the lock; made from the seeded planning-and-task-breakdown | 194 / 7,481 | none | passes | 1 (L194) | **no** (UPSTREAM original yes) | Brain: none (`lifecycle/plan-three-questions` grades the deleted name). UP: yes, under the old name | Restore the H1. Remove `\~` (L188) | lint passes; damage. Link: no job (O17) |
| 30 | test-driven-development | seeded AS | 440 / 20,934 | none | passes | 1 (L395) | yes | Brain: no case grades this skill. UP: yes | Link waits for O17 | lint passes. Link: no job (O17) |
| 31 | using-brain | seeded AS | 188 / 10,360 | none | `SEC 4` (When to Use, Common Rationalizations, Red Flags, Verification) | 1 (L113) | **no** (main yes, UPSTREAM yes) | Brain: `lifecycle/no-overload`, `lifecycle/skill-not-skipped`. UP: yes, under the old name | Put `using-brain` on the exemption list in place of `using-agent-skills`. Restore the H1. Remove `\~` (L77) | sections: own values. H1 and escape: damage. Link: no job (O17) |
| 32 | wait-what | seeded MP | 6 / 1,080 | `agents/openai.yaml` | `WHEN`; `SEC 5` | 0 | **no** (main no) | Brain: `wait-what/confused-by-reply`, `wait-what/error-not-confusion`. UP: none | Change "Use whenever" to "Use when". 5 sections or an exemption (the body is one paragraph of 275 bytes) | `WHEN`: should meet. Sections: own values (O15) |
| 33 | writing-for-agents | vendored MP | 81 / 10,886 | `agents/openai.yaml`, `SKILL-MECHANICS.md` | `SEC 5`; `FILE` x1 | 0 | **no** (main no) | Brain: none. UP: none | 5 sections or an exemption (it is all reference). Rename 1 file. Vendored: no edit before G17 | own values (O15) |

### G13 Smaller scripts

Every script file has a row below. The verdicts for all 189 files:

| Verdict | Files | Where |
| --- | --- | --- |
| Keep | 71 | 27 in `workspace` and `setup`, 44 in the rest |
| Rebuild for the standard | 96 | 71 in `workspace` and `setup`, 25 in the rest. "Rebuild" is each file that must change for the standard, from three lines to a rewrite |
| Cut | 22 | `brain plan` with its test and its template, and the `todo.md` template (4 files); all of `scripts/sync` (17 files); `scripts/evals/keystone-preflight.ts` |
| Replace with a copy of an UPSTREAM file | 0 | No Brain script has an UPSTREAM file that does its whole job |

The plain result for G13: the work is a rebuild, not a large cut. The certain cuts remove 1,062 lines in `workspace` and 1,937 lines in the rest. A larger cut depends on four answers: O13 (host code and 34 text tests), O19 (the driver and the keystone suite, 1,690 more source lines), O20 (`capabilities.ts` and `overlap.ts`, 2,635 lines) and N17 (the layout 1 migration, about 1,100 source lines). The UPSTREAM scripts hold nothing for an idea, a spec or a task; the one near match, `validate-artifact-paths.js:35-40`, checks the text of commands and not files on disk.

The nine commands of `bun run check` map to rows like this: `typecheck`, `lint` and `format:check` read every `.ts` row; `test` runs every `__tests__` row (64 test files); `version:sync` is `scripts/version/version-sync.ts`; `plain-talk:render` is `scripts/plain-talk/render.ts` and `block.ts`; `lifecycle:check` is the six sources of `scripts/lifecycle` plus `workspace/schema.ts`, `workspace/config.ts` and `sync/lib/lock.ts`; `workspace:check` is `scripts/brain.ts` and `scripts/workspace/check.ts`; `sync` is `scripts/sync/sync.ts`. `bun run validate` is `scripts/validate.ts`.

**`scripts/workspace` and `scripts/setup` (102 files).** In this table a bare file name is one of the 17 source files of the two folders. The six in `scripts/setup` are `write.ts`, `migrate.ts`, `workspace-config.ts`, `glossary.ts`, `capabilities.ts` and `overlap.ts`; the other eleven are in `scripts/workspace`. A bare test name is in the `__tests__` folder beside its source file. A bare `templates/` path is in `scripts/workspace`.

| File (count) | What it provides | Called from | Source lines | Test lines | G | Old-model content | Class and verdict | If cut: the guard that stays |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `scripts/workspace/schema.ts`, `__tests__/schema.test.ts`, `__tests__/schema.ts.test.ts` (3) | The frontmatter rules for each file type. The H1 rule. The finding line of a research record. The status words and table columns of map rows and plan rows. | `bun run workspace:check` and `bun test` (`package.json:15`). `check.ts:23`, `config.ts:10`, `status.ts:19`, `effort.ts:16`, `old-layout.ts:14`. `migrate.ts:76`. `scripts/lifecycle/check-refs.ts:13`, `scripts/lifecycle/names.ts:10`. 13 test files in `scripts/evals/__tests__`. | 340 | 515 (470 + 45) | G1, G3 | `schema.ts:136` `oneOf("define", "specced", "done", "parked")`. `:189` `sources:`. `:196` `plan: { identity: "spec"`. `:210` `open\|in-progress\|resolved\|superseded by`. `:107` `from`, `:114` `evidence`. | Conflicts S1, S3, S5, S6, S7, S10. **Rebuild.** Keep `readFrontmatter` (`:297-314`), the rule helpers (`:51-70`), the H1 check, the finding check and the decision rules (S12). | Not cut. Two eval tests import `rowStatus` and `tables`; they change with it. |
| `scripts/workspace/config.ts` (1) | The repo root, git's common folder, the layout number, the four folders and the worker cap. | Each `brain` command: `new-doc.ts:74`, `check.ts:497`, `plan.ts:298`, `status.ts:293`. `write.ts:182`, `migrate.ts:864`. `scripts/lifecycle/names.ts:9`. | 159 | 0 of its own. Covered by `new-doc.test.ts:312-392`, `check.test.ts:908-945`, `plan.test.ts:334-493`, `status.test.ts:457-486`. | G1, G3, G4, G7. S11 for the cap. | `:40` `specs: "specs"`. `:45` `layout: 2`. | Conflicts S1 at `:40`. **Rebuild** (small), three fixes: `:40`, `:45`, and a finding for a key it does not know. | Not cut. |
| `scripts/workspace/claims.ts` (1) | The claim of the next free number of a type, shared by all worktrees. | `new-doc.ts:83`. `migrate.ts:200-205`. | 88 | 0 of its own. Covered by `new-doc.test.ts:271-310`, `:394-426`, `:474-512`. | G1 | None. | Conforms. **Keep.** | Not cut. |
| `scripts/workspace/new-doc.ts`, `__tests__/new-doc.test.ts` (2) | `brain new-doc`: it claims a number and writes the files from the templates. | `scripts/brain.ts:33`. `package.json:25`. `skills/domain-modeling/SKILL.md:70`. `skills/idea-refine/SKILL.md:165`, `:201`. `skills/interview-me/SKILL.md:56`. | 149 | 564 | G1 | `:30` `templates: { ".md": "IDEA" }`. `:37` `"/tasks/plan.md": "plan", "/tasks/todo.md": "todo"`. | Conflicts S1. **Rebuild.** The slug rule, the title, the fill and the claim stay. | Not cut. |
| `scripts/workspace/check.ts`, `__tests__/check.test.ts`, `__tests__/check.ts.test.ts` (3) | `brain check`: names, numbers, frontmatter, rows, links between files, checkpoint edges, the "Parallel waves" section. | `scripts/brain.ts:34`. `package.json:26` inside `bun run check` (`:15`). `.github/workflows/release.yml:53`. `status.ts:12`. `skills/setup-brain/SKILL.md:86`, `skills/setup-brain/MIGRATION.md:43`. `skills/domain-modeling/SKILL.md:72`. `skills/idea-refine/SKILL.md:188`. `skills/interview-me/SKILL.md:173`. | 517 | 1,308 (953 + 355) | G3 | `:61` `IDEA-\d{3})-${slug}\.md`. `:68` `spec\.md\|tasks/plan\.md\|tasks/todo\.md`. `:341` `status !== "done" && status !== "specced"`. `:360` `"## Parallel waves"`. | Conflicts S1, S2, S3, S9, S11. **Rebuild.** Keep the scan, the duplicate-number check, the sorted findings, the placeholder check, the link check and the stale-section compare (`:379-416`). | Not cut. |
| `scripts/workspace/graph.ts` (1) | The cycle search, the rows that block a row, the waves and the critical path. | `check.ts:19`, `plan.ts:18`, `effort.ts:14`, `map.ts:8`. | 132 | 0 of its own. Covered by `plan.test.ts:183-250`, `:495-576` and `check.test.ts:556-634`. | G2, G3 | `:19` `row.status === "open" \|\| row.status === "in-progress"`. `:88` `layWaves`. | Conflicts S3, S11. **Rebuild.** Keep `findCycle` (`:27-57`) and `blockersOf` (`:64-81`). Blocked and ready replace the waves. | Not cut. |
| `scripts/workspace/map.ts` (1) | The parser of map rows and plan rows, and the frontier of rows. | `check.ts:20`, `plan.ts:19`, `effort.ts:15`, `status.ts:16`. | 171 | 0 of its own. Covered by `check.test.ts:476-554`, `schema.test.ts:459-470`. | None in the new model. G7 as the reader of layout 2. | The whole file. `:2` "The rows of a map or a plan". `:20` `status: "open" \| "in-progress" \| "resolved" \| "superseded"`. | Conflicts S1, S2, S3. **Keep** for the migration only, as the reader of layout 2 rows. It leaves the commands. | A reader of task files replaces it. The layout 2 to 3 migration still needs this parser to read the old rows. |
| `scripts/workspace/plan.ts`, `__tests__/plan.test.ts` (2) | `brain plan`: the waves, the critical path, the shared files, the phases and the cap. | `scripts/brain.ts:35`. `package.json:27`. `check.ts:22`. No Claude Code command or skill at head (main: 15 mentions in 4 files). `commands/build.toml:56`, `:79`, `:104`. `commands/planning.toml:20`. Three eval tests. | 332 | 677 | None. S11 rules out waves. G6 for the cap and the shared-file warning. | `:2` "print what can run at once in a spec's plan". `:5` "A phase is the tasks its checkpoint row is blocked by". `:283` `"tasks", "plan.md"`. | Conflicts S1, S11. **Cut.** | Cycles: `graph.ts` through `brain check`. The cap: `config.ts`. The shared-file warning (`:81-94`) and the critical path move to the report of ready tasks. No guard for a waves section: the standard has none. |
| `scripts/workspace/status.ts`, `__tests__/status.test.ts`, `__tests__/status.ts.test.ts` (3) | `brain status`: five lines, and the same data as JSON. | `scripts/brain.ts:36`. `package.json:28`. The SessionStart hook: `scripts/hooks/session-start.ts:44`. `.claude/commands/status.md:5`. `skills/setup-brain/SKILL.md:87`. | 330 | 575 (512 + 63) | G4 | `:29` `["interview", "prototype", "ideate"]`. `:47` `stage: "define" \| "build" \| "finished"`. `:106` `${effort.id}#${row.id}`. `:171` `spec.data.sources`. | Conflicts S1, S3, S6. **Rebuild.** Keep the `report` list, the red items and the layout line. The hook reads only `report` (`scripts/hooks/session-start.ts:19`). | Not cut. |
| `scripts/workspace/effort.ts` (1) | The list of efforts and the active effort. | `plan.ts:17`, `status.ts:14`. | 105 | 0 of its own. Covered by `status.test.ts:105-247`, `plan.test.ts:578-665`. | G4 | `:35` `IDEA-\d{3})-(...)\.md`. `:49` `status === "define"`. `:65` `"tasks/plan.md"`. | Conflicts S1, S3, S4. **Rebuild** (small). The branch match (`:89-105`) stays. | Not cut. |
| `scripts/workspace/old-layout.ts` (1) | The layout 1 file list, `currentLayout`, `recordedLayout` and the ADR folders. | `status.ts:18`, `migrate.ts:64-75`, `write.ts:53-58`, `glossary.ts:8`. | 149 | 0 of its own. Covered by `status.test.ts:387-441`, `migrate.test.ts`, `write.test.ts:299-354`. | G7 | `:17` `export const currentLayout = 2;` | Conforms for layout 1. **Keep.** `:17` goes up with the migration. | Not cut. |
| `scripts/workspace/templates/DEC.md` (1) | The template of a decision record. | `new-doc.ts:80`. Tested by `schema.test.ts:101-170`. | 15 | In the schema row. | G1 | `:9` `from: <IDEA-NNN#NN> # a row`. `:10` `evidence: []`. | Conflicts S6 (O9). **Rebuild** (small). O9 decides two field names. | Not cut. |
| `scripts/workspace/templates/IDEA.md` (1) | The template of a one-file idea with a Map table. | `new-doc.ts:80`. | 35 | In the schema row. | G1 | `:3` `status: define # define \| specced \| done \| parked`. `:28` `\| # \| Question \| Type \| Status \| Blocked by \| Result \|`. | Conflicts S1, S2, S3, S5. **Rebuild** as `idea.md`. | Not cut. |
| `scripts/workspace/templates/RES.md` (1) | The template of a research record. | `new-doc.ts:80`. | 25 | In the schema row. | G1 | `:5` `from: <IDEA-NNN#NN> # a row`. `:13` `<the row's question>`. `:22` "a new row". | Conflicts G5 (row words). The standard names no field for it. **Rebuild** (small). Fix the words after O10. | Not cut. |
| `scripts/workspace/templates/plan.md` (1) | The template of `tasks/plan.md`. | `new-doc.ts:37`, `:80`. | 29 | In the schema row. | None | The whole file. `:20` `## Parallel waves`. | Conflicts S1, S11. **Cut.** | Risks (`:23-26`) and open questions (`:28-29`) go into `spec.md`. Tasks go into task files. |
| `scripts/workspace/templates/spec.md` (1) | The template of `spec.md`. | `new-doc.ts:37`, `:80`. | 43 | In the schema row. | G1 | `:2` `spec: {{spec}}`. `:3` `sources: []`. `:33` `## Out of scope`. `:39-40` free text under `## Success Criteria`. | Conflicts S3, S5, S6, S8, S10. **Rebuild.** | Not cut. |
| `scripts/workspace/templates/todo.md` (1) | The template of `tasks/todo.md`. | `new-doc.ts:37`, `:80`. | 24 | In the schema row. | None | The whole file. `:6` "One block per row of `plan.md`". | Conflicts S1. **Cut.** | A task template replaces it. |
| `scripts/workspace/__tests__/cli.test.ts` (1) | Tests of the usage text and of an unknown command in `scripts/brain.ts`. | `bun test`. | 0 here. It tests the 54 lines of `scripts/brain.ts`. | 54 | G8 | None. The sweep finds no term. | Not relevant. **Keep.** | Not cut. |
| `scripts/workspace/__tests__/fixtures.test.ts` (1) | It holds each fixture to its contract: each layout 2 file passes `checkDoc`. | `bun test`. | 0 | 184 | G8 | `:32` `"tasks/plan.md": "plan"`. `:43` `IDEA-\d{3})-${slug}\.md`. | Conflicts S1. **Rebuild** with the fixtures. | Not cut. |
| `scripts/workspace/__tests__/fixtures/idea-mid-define/` (8) | A layout 2 repo with one idea part way through its map. | `check.test.ts`, `status.test.ts`, `scripts/hooks/__tests__/session-start.test.ts`, `scripts/lifecycle/__tests__/names.test.ts`. | 0 | 207 lines of Markdown | G8 | `docs/ideas/IDEA-001-sync-notes.md:3` `status: define`. `:28` `interview \| superseded by 06`. | Conflicts S1, S3. **Rebuild** in the new layout. A copy stays as input for the layout 2 to 3 migration tests. | Not cut. |
| `scripts/workspace/__tests__/fixtures/layout-0.8/` (15) | A layout 1 repo: the input of the migrate mode. | `migrate.test.ts`, `status.test.ts:387-441`, `check.test.ts:909`, `evals/setup/migrate-08/scaffold.sh`. | 0 | 325 lines of Markdown | G7 | It is layout 1 on purpose: `tasks/plan.md`, `tasks/todo.md`, `spec/SPEC-billing.md`. | Conforms as migration input. **Keep** while layout 1 support stays (N17). | If cut with layout 1 support: nothing tests a layout 1 repo. |
| `scripts/workspace/__tests__/fixtures/no-active-work/` (14) | A layout 2 repo where each effort is finished or parked. | `check.test.ts`, `status.test.ts`, the hook test. | 0 | 434 lines of Markdown | G8 | `docs/ideas/IDEA-002-offline-mode.md:3` `status: parked`. `docs/ideas/IDEA-001-dark-mode.md:3` `status: specced`. | Conflicts S1, S3. **Rebuild.** It needs the answer to O4. | Not cut. |
| `scripts/workspace/__tests__/fixtures/plan-shapes/` (14) | Four plans: a chain, a wide plan, a plan with checkpoints, a cycle. | `plan.test.ts`. | 0 | 587 lines of Markdown | G8 | Each `tasks/plan.md` holds a row table and a "Parallel waves" section. | Conflicts S1, S11. **Rebuild** as four graphs of task files. | Not cut. |
| `scripts/workspace/__tests__/fixtures/spec-mid-build/` (10) | A layout 2 repo with one spec part way through its plan. | `check.test.ts`, `status.test.ts`, `plan.test.ts`, the hook test. | 0 | 370 lines of Markdown | G8 | `docs/specs/SPEC-001-invoice-csv-export/spec.md:3` `sources: [IDEA-001, DEC-001, DEC-002, RES-001]`. `tasks/plan.md:27` `## Parallel waves`. | Conflicts S1, S3, S6, S11. **Rebuild.** | Not cut. |
| `scripts/setup/write.ts`, `__tests__/write.test.ts`, `__tests__/write.ts.test.ts` (3) | setup-brain's writer: `domain.md`, `workspace.md`, the Codex blocks, the glossary move, `--check`, and the entry to `--migrate`. | `package.json:23`. `skills/setup-brain/SKILL.md:54`, `:85`. `skills/setup-brain/MIGRATION.md:35`. Two eval tests. | 519 | 1,027 (825 + 202) | G7, G1 | `:9` "else specs". `:32` "its `layout: 2` marks a migrated repo". `:34` "rows and records now hold current state". | Conflicts S1 in its specs folder choice. **Rebuild** (small). The layout gate at `:181-189` is correct. O13 decides the Codex adapter (`:130-178`; 148 test lines at `write.test.ts:356-503`). | Not cut. |
| `scripts/setup/migrate.ts`, `__tests__/migrate.test.ts` (2) | The migration from layout 1 to layout 2, in one commit with undo. | `write.ts:60`, `:491`. `overlap.ts:38` (it imports `UsageError`). `skills/setup-brain/MIGRATION.md:35`. The eval `setup/migrate-08`. | 920 | 1,036 | G7 | `:24` "`tasks/plan.md` and `tasks/todo.md` move into the `tasks/` folder". `:130` "Record layout: 2". `:639` `${paths.ideas}/${id}-${slug}.md`. | Conflicts S1: its target is layout 2. **Rebuild.** The commit and undo code (`:733-858`) and the answers-first code (`:721-731`, `:876-894`) stay. | Not cut. |
| `scripts/setup/workspace-config.ts` (1) | The text of `workspace.md` and the specs folder of a first install. | `write.ts:61`, `migrate.ts:78`. | 109 | 0 of its own. Covered by `write.test.ts:153-297`, `:596-626`, `migrate.test.ts:837-896`. | G7, G1 | `:17` `const oldSpecsFolder = "docs/specs";`. `:43` `data.layout === 2`. `:101` `defaultPaths.specs`. | Conflicts S1. **Rebuild** (small). `firstSpecsFolder` (`:82-109`) only picks between `specs` and `docs/specs`. | Not cut. |
| `scripts/setup/glossary.ts` (1) | The plan to move `CONTEXT.md` to `GLOSSARY.md` (layout 1). | `write.ts:59`, `migrate.ts:77`. | 33 | 0 of its own. Covered by `write.test.ts:702-805`. | G7 | None for work items. | Not relevant to S1 to S12. **Keep** while layout 1 support stays (N17). | If cut: no tool moves the old glossary names. |
| `scripts/setup/capabilities.ts`, `__tests__/capabilities.test.ts`, `__tests__/capabilities.ts.test.ts` (3) | It proposes and writes `docs/agents/capabilities.md`. | `skills/setup-brain/SKILL.md:73`. One eval test. | 454 | 572 (423 + 149) | None of G1 to G9. G13 and O20. | None for work items. Its "rows" are the rows of the capability tables. `:58-60` read the Codex, Gemini and Antigravity server files (O13). | Not relevant. **Keep.** O20 and O13 are Peter's. | If cut: setup-brain step 73 has no tool. No check in `bun run check` goes. |
| `scripts/setup/overlap.ts`, `__tests__/overlap.test.ts`, `__tests__/overlap.ts.test.ts`, `__tests__/fixtures/resume/AGENTS.md` (4) | The report of where a repo's rules files repeat brain's protocol, and the removal of picked sections. | `skills/setup-brain/ROOT-CLEANUP.md:6`, `:16`. The eval `setup/migrate-08`. | 803 | 733 (682 + 51), and 73 fixture lines | None of G1 to G9. G13 and O20. | None for work items. `:98` `"GEMINI.md"` (O13). The fixture is a frozen input: `fixtures/resume/AGENTS.md:9` `[plan](tasks/plan.md)`. | Not relevant. **Keep**, and repair `:357-366` (section 4.1, row 5). O20 is Peter's. | If cut: the root cleanup step has no tool. No check in `bun run check` goes. |

**The root files (3 files).** In the five tables that follow, "Host" marks a line that serves Codex, Gemini or Antigravity (O13), and a bare file name is in the folder that the heading names. "Workspace table" means the table above.

| File (count) | Gives | Called from | Src | Test | G | Class | Old-model content | Verdict and reason | If cut |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `scripts/brain.ts` (1) | The `brain` CLI entry. It sends `new-doc`, `check`, `plan`, `status` to `scripts/workspace` | `package.json:25-28`; `bun run check` through `workspace:check` (`package.json:15`, `:26`); the hook (`scripts/hooks/session-start.ts:44`); skills and the protocol (`protocol/PROTOCOL.md:1`) | 54 | 0 here. `scripts/workspace/__tests__/cli.test.ts` tests it (workspace table) | G1, G2, G3, G4 | conflicts (S11, G1, G2) | `:25` "print what can run at once in a spec's plan: waves, critical path". `:22` "create the next numbered file: IDEA, DEC, RES or SPEC" | **Rebuild for the standard.** The command list has no command for a task file, a state change or the task index. `plan` prints waves, which S11 removes. The workspace table has the commands behind it | — |
| `scripts/validate.ts` + `scripts/__tests__/validate.ts.test.ts` (2) | `bun run validate`: runs `claude plugin validate . --strict --json`, the same for the manifest, and `agy plugin validate .` when `agy` is installed. It accepts one named warning | `package.json:19`; `ci.yml:27`. Not part of `bun run check` | 153 | 107 | G8 | not relevant (no model term) | None. Host: `:25` `agy` | **Keep.** G8 needs `bun run validate` to pass. UPSTREAM has no script for this; its CI calls `claude plugin validate .` direct | — |

**`scripts/evals` (30 files).** A "dry check" is a test that plays a run with no model and applies the grader files of one eval case to it.

| File (count) | Gives | Called from | Src | Test | G | Class | Old-model content | Verdict and reason | If cut |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `gate.ts` + `__tests__/gate.test.ts` (2) | The gate. It fails when a case in a `claude plugin eval` result is under the threshold, or the run is partial | `package.json:29`; `evals.yml:134`; `README.md:100` | 70 | 63 | G8, G12 | conforms | None | **Keep.** It is the only gate on the plugin eval result. `run-evals.js` does not read that result | — |
| `interview-driver.ts` + `__tests__/interview-driver.ts.test.ts` (2) | The interview driver. One real `claude` session over stream-json, a scripted user who answers `AskUserQuestion`, and a permission host | `interview-evaluation.ts:6`; `keystone-snapshot.ts:5`; by hand (`docs/evals/interview-recovery.md:27`). No command in `bun run check`, no CI job | 558 | 108 | G12 | conflicts (G5, S1) | `:49` `"planning-and-task-breakdown",`. `:254` `/^docs\/(?:ideas\|decisions\|research)\/[A-Za-z0-9][A-Za-z0-9._-]*\.md$/u`: an idea is one file, with no folder and no `tasks/`. `:208` `new-doc (?:IDEA\|DEC\|RES)`. Host: `:116` `--codex-home`, `:347` `CODEX_HOME` | **Rebuild for the standard.** Keep the session host. Change the skill list, the write rule and the command rule. `run-evals.js` sends one prompt on stdin and has no scripted user, so it cannot replace this file | — |
| `interview-cases.ts` + `__tests__/interview-cases.ts.test.ts` (2) | Seven interview cases as TypeScript data, and the scaffold that writes each fixture repo | `interview-evaluation.ts:5`; `keystone-cases.ts:3` | 281 | 39 | G12 | conflicts (S1, S3; S6 with O9) | `:274-275` writes `docs/ideas/IDEA-001-export.md` with `status: define` and `## Map\n\| # \| Question \| Type \| Status \| Blocked by \| Result \|`. `:56` `"\| 01 \| Export notes as CSV or Markdown? \| interview \| open \| — \| — \|"`. `:29-30` `from: IDEA-001#${row}` and `evidence: []`. `:134` `task \| in-progress`. `:177` "The idea ends with status done and result DEC-001." | **Rebuild for the standard.** Each fixture is an old-model idea. G12 wants cases that check files against S1 to S12 | — |
| `interview-evaluation.ts` (1) | The pair runner. It runs the old and the new plugin for each case, keeps a budget ledger, and writes `evals.json`, `eval_metadata.json`, `with_skill/`, `old_skill/`, `timing.json` | By hand (`docs/evals/interview-recovery.md:27`) | 332 | 0 own. `keystone-policy.ts.test.ts:154-176` tests it | G12, G15 | not relevant (sweep hits are `.map(` and `undefined`) | None in the logic. `:185` is a prompt: "Continue the export idea where we left off." | **Keep.** It holds no model term. Its output is the workspace shape that skill-creator grades (G15). O19 decides if it stays beside `run-evals.js` | — |
| `keystone-cases.ts` (1) | Eight keystone cases and their scaffold: hook start, fresh setup, a newer layout, two ideas, a plain question, a recovery, no question tool, a partial answer | `interview-evaluation.ts:8`; `prepare-keystone.ts:5` | 181 | 0 own. `keystone-policy.ts.test.ts:240-270` | G12 | conflicts (S1, S3; S6 with O9) | `:13` `"\| 01 \| Export notes as CSV or Markdown? \| interview \| open \| — \| — \|"`. `:15` `from: IDEA-001#01\nevidence: []`. `:171-172` writes `docs/ideas/IDEA-002-backup.md` with `status: define` and `## Map`. `:164` `layout: 3` stands for "newer than this plugin". Host: `:160` `codex/AGENTS.md` | **Rebuild for the standard.** G7 raises the layout version, so the "newer layout" case needs a higher number than 3 | — |
| `keystone-snapshot.ts` (1) | Copies a reviewed set of plugin files into a snapshot with a hash per file, and verifies it before a run | `prepare-keystone.ts:6`; `interview-evaluation.ts:10` | 262 | 0 own. `keystone-policy.ts.test.ts:118-152`, `:280-309` | G12 | not relevant to the S rules. It breaks on the branch | `:144-148` throws "the public skill catalog changed" when `skills/*/SKILL.md` differs from the list in `interview-driver.ts:26-60`. `:9-10` name `MIGRATION.md` and `ROOT-CLEANUP.md`, which the UPSTREAM lint rejects for capitals | **Keep.** It guards a paid run against a changed plugin copy. UPSTREAM `lib/skill-resources.js` stages one skill and `references/` only. It copies no hook, no command and no CLI | — |
| `keystone-preflight.ts` (1) | Prints metadata of the managed Claude Code settings on this Mac before a keystone run. It withholds values | By hand (`docs/evals/interview-recovery.md:70`). No other script imports it | 163 | 0 own. `keystone-policy.ts.test.ts:225-238` | none | not relevant | None. The paths are macOS only: `:74` `/Library/Application Support/ClaudeCode` | **Cut.** No command, hook, skill or CI job calls it. No G condition needs it | Nothing. It is a manual report, not a check. A person reads the managed settings before a paid run |
| `prepare-keystone.ts` (1) | Prepares a keystone run with no model call: two snapshots, the fixtures, `evals.json`, two options files with `approved: false` | By hand (`docs/evals/interview-recovery.md:59`) | 76 | 0 | G12 | not relevant | None | **Keep** with the keystone cases. If O19 drops the keystone suite, this file goes with it | — |
| `__tests__/keystone-policy.ts.test.ts` (1) | Tests of the driver's permission rules, the budget ledger, the approval gate, the snapshot rules, the preflight summary and one scaffold | `bun test` (`package.json:16`, `ci.yml:20`) | 0 | 309 | G8 | conflicts (S1) | `:120` `"docs/ideas/IDEA-001-real.md"`. `:248-250` reads `docs/ideas/IDEA-002-backup.md` and expects `"\| 01 \| Keep backups for seven or thirty days? \| interview \| open \| — \| — \|"` | **Rebuild for the standard**, together with its five source files | — |
| `__tests__/adr-is-dec.test.ts` (1) | Dry check of `lifecycle/adr-is-dec` | `bun test` | 0 | 352 | G8 | conflicts only if O9 changes the decision fields (S6) | `:314` `text.replace("from: user", "from: IDEA-004#03")`. `:315` `"evidence: [RES-004, RES-007]"` | **Keep.** It tests `brain new-doc DEC` and the DEC schema. Rebuild only if O9 moves decisions to `idea:` and `research:` | — |
| `__tests__/build-clean-context.test.ts` (1) | Dry check of `lifecycle/build-clean-context` | `bun test` | 0 | 451 | G8 | conflicts (S1) | `:20-22` `const folder = "specs/SPEC-001-greeter";` `planPath = ...tasks/plan.md`, `todoPath = ...tasks/todo.md`. `:173` "the main session ticks the block and closes the row" | **Rebuild for the standard.** The case and its test build on `plan.md` and `todo.md` | — |
| `__tests__/build-parallel.test.ts` + `__tests__/fixtures/build-parallel.trace.jsonl` (2) | Dry check of `lifecycle/build-parallel`, and the CI trace it grades again | `bun test` | 0 | 1,111 + 77 fixture | G8 | conflicts (S1, S11) | `:39-41` `specs/SPEC-001-text-tools`, `tasks/plan.md`, `tasks/todo.md`. `:499` `brain(root, "plan", "SPEC-001")`. `:504` `"## Parallel waves\n"` | **Rebuild for the standard.** It is the largest test in the set, and it proves waves from `brain plan` | — |
| `__tests__/fresh-repo.test.ts` (1) | Dry check of `setup/fresh-repo` | `bun test` | 0 | 222 | G8 | not relevant | None. Host: `:149` `--no-codex`, `:192` "writes the Codex blocks" | **Keep.** It follows the setup writer (workspace table) | — |
| `__tests__/fresh-repo-resume.test.ts` (1) | Dry check of `setup/fresh-repo-resume` | `bun test` | 0 | 329 | G8 | conflicts (G4; O10) | `:317` `"Stage: define (IDEA-001: a probe CLI). Next step: IDEA-001#01, then interview-me's next row."` | **Rebuild for the standard.** It pins the status report lines, which G4 changes | — |
| `__tests__/interview-parallel-research.test.ts` (1) | Dry check of `lifecycle/interview-parallel-research` | `bun test` | 0 | 579 | G8 | conflicts (S1, S3) | `:26` `const idea = "docs/ideas/IDEA-001-notes-export.md";`. `:3-4` "three research rows and one interview row on its frontier". `:17` imports `rowStatus, tables` from `scripts/workspace/schema` | **Rebuild for the standard.** It imports the row code that the workspace rebuild must replace | — |
| `__tests__/interview-resume.test.ts` + `fixtures/interview-resume.reply-0.md` + `fixtures/interview-resume.reply-1.md` (3) | Dry check of `lifecycle/interview-resume`, and two real CI replies | `bun test` | 0 | 422 + 34 fixture | G8 | conflicts (S1, S3) | `:21` `const idea = "docs/ideas/IDEA-001-sync-notes.md";`. `:3` "its idea file has exactly one row on its frontier". `:13` the same import of `rowStatus, tables` | **Rebuild for the standard** | — |
| `__tests__/migrate-08.test.ts` + `fixtures/migrate-08.trace.jsonl` (2) | Dry check of `setup/migrate-08`: the migration from layout 0.8 | `bun test` | 0 | 529 + 7 fixture | G7, G8 | conflicts (G7, S1) | `:435` "a run that puts the plan beside the accounts spec fails only the plan grader". Host: `:309` `--no-codex` | **Rebuild for the standard.** G7 needs a migration to the new layout, and this is the only played migration | — |
| `__tests__/no-overload.test.ts` (1) | Dry check of `lifecycle/no-overload` | `bun test` | 0 | 270 | G8 | conforms | None. `:109` reads the router's Quick Reference; `:26` names the six stages | **Keep.** It fails now because of the router text, not because of the test | — |
| `__tests__/plan-three-questions.test.ts` (1) | Dry check of `lifecycle/plan-three-questions` | `bun test` | 0 | 394 | G8 | conflicts (S1, G5) | `:21-23` `specs/SPEC-001-${slug}`, `tasks/plan.md`, `tasks/todo.md`. `:228` `{ skill: "brain:planning-and-task-breakdown" }`. `:170` `"\| 01 \| Count the words in a file \| task \| open \| — \| — \|"` | **Rebuild for the standard** | — |
| `__tests__/second-run.test.ts` (1) | Dry check of `setup/second-run` | `bun test` | 0 | 72 | G8 | not relevant | None. Host: `:50` `codexHome: null` | **Keep** | — |
| `__tests__/skill-not-skipped.test.ts` (1) | Dry check of `lifecycle/skill-not-skipped` | `bun test` | 0 | 401 | G8 | not relevant (sweep hits are "Decisions row" and `app/layout.tsx`) | None | **Keep** | — |
| `__tests__/spec-underspecified.test.ts` (1) | Dry check of `lifecycle/spec-underspecified` | `bun test` | 0 | 332 | G8 | conflicts (S1, S3) | `:22` ``const idea = `docs/ideas/IDEA-001-${slug}.md`;``. `:160-163` four map rows, such as `interview \| open` | **Rebuild for the standard** | — |
| `__tests__/suite.test.ts` (1) | The suite contract: the 20 case names, a computed grader per case, and the settings of `evals.yml` | `bun test` | 0 | 194 | G8, G12 | conforms (plugin eval format) | None. `:28-52` pins the 20 case names. `:7-18` treats each folder under `evals/` but `results` and `mocks` as a group of cases | **Keep, and extend for G12.** A new `evals/fixtures/` folder would count as cases here (item 12.3) | — |

**`scripts/lifecycle` (16 files).**

| File (count) | Gives | Called from | Src | Test | G | Class | Old-model content | Verdict and reason | If cut |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `check-refs.ts` + `__tests__/check-refs.test.ts` + `__tests__/check-refs.ts.test.ts` (3) | The entry of `bun run lifecycle:check`, and four checks: metadata, body size, skill names resolve (with the old prefix), and the user-invoked flag | `package.json:24`, `:15`; `ci.yml:23` | 164 | 195 | G11, G5 | not relevant to the S rules | None. Host: `:85` `commands/*.toml`; `:130-132` `agents/openai.yaml` and `allow_implicit_invocation`; `:8` "the strictest supported host's 24000-byte loading limit". `:13` imports `readFrontmatter` from `scripts/workspace/schema` | **Keep.** "Skill names resolve" and "old prefix" have no UPSTREAM check that fails. Move the metadata part to the skill lint when the lint is in Brain | — |
| `finding.ts` (1) | The type of one lifecycle finding | The five check files | 16 | 0 | G11 | not relevant | None | **Keep** | — |
| `names.ts` + `__tests__/names.test.ts` (2) | Two checks: no retired name, and the glossary defines 18 terms | `check-refs.ts:17`, `:148-149` | 193 | 396 | G5, G17 | conflicts (G5, S11, G17) | `:70-74` `"Map", "Row", "Decide row", "Research row", "Do row",`. `:75` `"Frontier",`. `:84` `"Phase",`. `:138` `/^SPEC-\d{3}-[^/]+\/tasks\/(?:plan\|todo)\.md$/u`. `:8` and `:155` read `upstream.lock.json`. Test `:106-107` `specs/SPEC-009-workspace/tasks/plan.md` | **Rebuild for the standard.** The term list is the old model. The lock import ends with G17 | — |
| `agents.ts` + `__tests__/agents.test.ts` (2) | One check: the Claude manifest lists each `agents/*.md` file, and each listed path exists | `check-refs.ts:14`, `:150` | 54 | 142 | none (it guards the plugin load) | not relevant | None. `:4` "an upstream bump that adds an agent" is G17 text | **Keep.** An agent that the list misses does not load. UPSTREAM has no such check | — |
| `hooks.ts` + `__tests__/hooks.test.ts` (2) | One check: no `hooks/hooks.json` and no root `hooks.json` | `check-refs.ts:16`, `:151` | 31 | 81 | none | not relevant | None. Host: `:4-5` "Codex CLI would ask the user to trust it, and Gemini CLI names its events in another way". `:5` "`hooks/` is vendored, so an upstream bump could add one" | **Keep until O13 has an answer.** Its two reasons are the other hosts and the upstream sync. G17 removes one, O13 can remove the other | Nothing. After G17 only a maintainer can add the file. With one host, no other host reads it |
| `router.ts` + `__tests__/router.test.ts` (2) | One check: `using-brain` names only skills that exist, and its Quick Reference has a row for each skill | `check-refs.ts:18`, `:152`; `no-overload.test.ts:16` | 131 | 212 | G5 | not relevant to the S rules | None. `:53` reads the table header `Stage` | **Keep.** It is the only guard that a new skill gets a route. It fails on the branch | — |
| `__tests__/parallel-build.test.ts` (1) | 21 text rules on `build.md`, `build.toml` and `incremental-implementation`, and 7 more tests on the worktree fallback | `bun test` | 0 | 132 | G6 | conflicts (S11, S1) | `:26` `/every task on the frontier at once/iu`. `:35` "one writer of plan rows and todo ticks". `:37` `/checkpoint row on the frontier stops the build/iu`. Host: `:14` `"commands/build.toml"`, `:81-89` Gemini | **Rebuild for the standard.** It is the only guard on the parallel build rules that G6 keeps. Its words are the old model | — |
| `__tests__/spec-folder.test.ts` (1) | The three commands find the spec through `docs/agents/workspace.md` and name no old path | `bun test` | 0 | 53 | G6, G5 | conflicts (S1) | `:34` ``toContain("`specs/SPEC-NNN-<slug>/`")``: a root `specs/` folder. Host: `:11-13` three `.toml` files | **Rebuild for the standard.** UPSTREAM `validate-artifact-paths.js` is the same kind of check. O18 decides which one stays | — |
| `__tests__/subagent-block.test.ts` (1) | Seven texts that start a sub-agent name `plain-talk/AGENTS-block.md` | `bun test` | 0 | 23 | G6 | conforms | None. Host: `:8-10` three `.toml` files | **Keep.** G6 names this behaviour | — |
| `__tests__/using-brain.test.ts` (1) | Ten text contracts on the router, the protocol and `setup-brain/workspace.md` | `bun test` | 0 | 142 | G6, G5 | conflicts (S1, S2) | `:76` "Reconcile saved answers and results before choosing the next frontier row". `:78` `/the map lives in the conversation/u`. `:89` `/prototype row/u` | **Rebuild for the standard** | — |

**`scripts/sync` (17 files).** G17 removes this folder.

| File (count) | Gives | Called from | Src | Test | G | Class | Old-model content | Verdict and reason | If cut |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `sync.ts` + `__tests__/sync.test.ts` (2) | `bun run sync`, with `--check`, `--only`, `--seed`, `--report` | `package.json:17`, `:15`; `ci.yml:21`; `README.md:120-122` | 212 | 172 | none; G17 removes it | conflicts (G17) | None of the work-item model | **Cut** (G17) | Nothing guards byte identity. That is the decision. `licenses/` keeps the three licence texts |
| `lib/apply.ts` + `__tests__/apply.test.ts` (2) | Writes the vendored files, the licence files and the lock entries | `sync.ts:17`; `lib/check.ts:4` (`sha256`) | 72 | 181 | none | conflicts (G17) | None | **Cut** (G17). `:43-45` is the only writer of `licenses/<name>.LICENSE` | The same |
| `lib/check.ts` + `__tests__/check.test.ts` (2) | Compares the tree with the lock: changed, missing, unlisted | `sync.ts:18` | 75 | 88 | none | conflicts (G17) | None | **Cut** (G17) | The same |
| `lib/config.ts` + `__tests__/config.test.ts` (2) | Parses `upstream.json` | `sync.ts:19` | 115 | 138 | none | conflicts (G17) | None | **Cut** (G17). `:16-24` allows no `scripts`, `docs` or `evals` target, so the sync could never take the UPSTREAM scripts | The same |
| `lib/fetch.ts` + `__tests__/fetch.test.ts` + `__tests__/network.test.ts` (3) | Downloads and unpacks a repo at one commit | `sync.ts:21` | 37 | 81 | none | conflicts (G17) | None | **Cut** (G17). `network.test.ts` is the 1 skip in `bun test` | The same |
| `lib/lock.ts` (1) | Reads and writes `upstream.lock.json` | `sync.ts:22`; **`scripts/lifecycle/names.ts:8`**; **`scripts/setup/__tests__/write.test.ts:6`** | 39 | 0 | none | conflicts (G17) | None | **Cut** (G17), after the two importers outside the folder change | The same |
| `lib/plan.ts` + `__tests__/plan.test.ts` (2) | Turns the take list into units and finds collisions | `sync.ts:23`; `lib/apply.ts:5` | 109 | 133 | none | conflicts (G17) | None | **Cut** (G17) | The same |
| `lib/seed.ts` + `__tests__/seed.test.ts` (2) | Copies seeded paths once, and reports upstream changes to them | `sync.ts:25` | 160 | 157 | none | conflicts (G17) | None | **Cut** (G17) | The same. The decision record names the three last-synced commits, for a manual comparison |
| `__tests__/scaffold.test.ts` (1) | "the test runner runs": `expect(1 + 1).toBe(2)` | `bun test` | 0 | 5 | none | not relevant | None | **Cut.** It tests nothing | Nothing |

**`scripts/lib`, `scripts/hooks`, `scripts/plain-talk`, `scripts/version`, `scripts/release` (21 files).**

| File (count) | Gives | Called from | Src | Test | G | Class | Old-model content | Verdict and reason | If cut |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `lib/files.ts` + `lib/__tests__/files.test.ts` (2) | Lists a folder, reads a file that can be absent, tests for a folder | 12 files in `workspace`, `setup`, `lifecycle`, `plain-talk`, `sync` | 39 | 63 | G1 to G4 through its users | not relevant | None | **Keep** | — |
| `lib/git.ts` + `lib/__tests__/git.test.ts` (2) | Runs git with literal paths; never throws | `workspace/effort.ts`, `workspace/config.ts`, four `setup` files, `lifecycle/names.ts` | 30 | 42 | G1 to G4 through its users | not relevant | None | **Keep** | — |
| `lib/table.ts` + `lib/__tests__/table.test.ts` (2) | The cells of one Markdown table line | `workspace/map.ts`, `workspace/check.ts`, `setup/capabilities.ts`, `lifecycle/router.ts` | 17 | 21 | G5 through the router check | not relevant | A comment only: `:1` "Markdown tables, as brain's maps, plans and router write them." | **Keep.** The router check and the capabilities file use it | — |
| `hooks/session-start.ts` (1) | The SessionStart hook text | `hooks/claude-code.json:9` | 131 | see next row | G4 | conforms | None. It reads only the `report` list of `brain status --json` (`:19`, `:33-37`) | **Keep.** It holds no model. The old model sits in `scripts/workspace/status.ts` (workspace table) | — |
| `hooks/__tests__/session-start.test.ts` (1) | Tests of the hook text, on fixtures of `scripts/workspace/__tests__/fixtures` | `bun test` | 0 | 425 | G4, G8 | conflicts (G4; O10) | `:37` "the five lines from rows and records". `:248` `"Last step: IDEA-001#04: Sync through a hosted service, or peer to peer? (DEC-002)"`. `:265` `"Last step: SPEC-001#03: Export works end to end ..."` | **Rebuild for the standard.** It pins the report lines and the `IDEA-001#04` form of a citation | — |
| `hooks/claude-code.json` (1) | The hook file: one SessionStart command with no matcher | `.claude-plugin/plugin.json:33` | 15 | 0 own; `session-start.test.ts:143-180` | G4 | not relevant | None | **Keep** | — |
| `plain-talk/block.ts` + `plain-talk/__tests__/block.test.ts` (2) | Puts one generated block between its two markers | `plain-talk/render.ts:16`; the setup writer (workspace table) | 55 | 81 | G6 | not relevant | None | **Keep** | — |
| `plain-talk/render.ts` + `plain-talk/__tests__/render.test.ts` (2) | `bun run plain-talk:render`: renders the plain-talk text and the protocol into the host files | `package.json:22`, `:15`; `ci.yml:22` | 174 | 323 | G6, G5 | not relevant to the S rules | None. Host: `:31` `GEMINI.md`, `:32` `rules/talk-plain.md`, `:43` `rules/protocol.md`, `:46` a block into `GEMINI.md` | **Keep.** G6 names the plain-talk block. Four of its seven output files serve other hosts only: `GEMINI.md`, `rules/talk-plain.md`, `rules/protocol.md`, `protocol/AGENTS-block.md`. They go if O13 drops those hosts | — |
| `version/version-sync.ts` + `version/__tests__/version-sync.test.ts` (2) | `bun run version:sync`: writes the version of `package.json` into five manifests and one skill | `package.json:18`, `:15`, `:21`; `ci.yml:24`; `release.yml:50` | 116 | 151 | G8 | not relevant | None. Host: `:13-15` `.codex-plugin`, `.agents/plugins`, `gemini-extension.json` | **Keep.** Do not replace it with `validate-versions.js` (O14) | — |
| `version/breaking-first.ts` + `version/__tests__/breaking-first.test.ts` + `version/__tests__/fixtures/changelog-breaking.md` + `version/__tests__/fixtures/changelog-none.md` (4) | Moves the breaking changes of the newest version to the top of `CHANGELOG.md` | `package.json:21` (`bun run version`); `release.yml:59` | 81 | 51 + 35 fixture | G8 (the changeset flow) | not relevant | None | **Keep** | — |
| `release/release-notes.ts` + `release/__tests__/release-notes.test.ts` (2) | Prints the `CHANGELOG.md` section of one version | `release.yml:104` | 32 | 40 | none (the release flow) | not relevant | None | **Keep** | — |

The lifecycle command runs ten checks, and four test files add text checks. O20 asks which may go:

| Check | What it guards | UPSTREAM counterpart | Recommendation |
| --- | --- | --- | --- |
| Metadata (`check-refs.ts:58-72`) | Frontmatter with name and description | `lib/skill-lint.js:441-491`, with more rules | Replace with the lint |
| Body size (`check-refs.ts:22`, `:119-129`) | 24,000 bytes, Antigravity's limit | A 500-line warning only | Follows O13 and N20 |
| Skill names resolve (`check-refs.ts:24-42`, `:88-108`) | Each `brain:<name>` points at a skill or a command | A warning only; it reads no command | Keep, and widen it (3.6) |
| Old prefix (`check-refs.ts:93-99`) | No `agent-skills:` prefix | None | Keep |
| User-invoked flag (`check-refs.ts:130-139`) | A Claude key agrees with a Codex file | None; the lint rejects the key | Follows O13 and O16 |
| Retired names (`names.ts:32-60`, `:154-177`) | Five old names stay out | None | Keep; drop the lock skip with G17 |
| Glossary terms (`names.ts:66-85`) | 18 terms; seven are old-model words | None | Rebuild after N4 |
| Agent list (`agents.ts:33-54`) | The manifest lists each agent | None | Keep |
| Hook file (`hooks.ts:19-31`) | No hook file that another host loads | None | Follows O13 |
| Router (`router.ts:102-131`) | Each skill has a route | None | Keep |
| Four text tests | The G6 rules, in old words | `validate-artifact-paths.js` for one of them | Keep `subagent-block`; rebuild the other three |

### G14 Research skill

No research skill exists. `skills/interview-me/SKILL.md:57` calls one, and no check sees that. These files do part of the job today:

| File | What it does | Who still calls it on the branch |
| --- | --- | --- |
| `skills/interview-me/RESEARCH.md` (67 lines) | The brief for one agent on one question, with the outcome answered, partial or blocked | No skill. `protocol/PROTOCOL.md:45`, `docs/agents.md:14`, `claude/agents/researcher.md:3` still name it |
| `claude/agents/researcher.md` (7 lines) | The worker agent, with no Agent tool | The manifest (`.claude-plugin/plugin.json:31`), `README.md:47`, `docs/agents.md:16`. No skill |
| `references/orchestration-patterns.md:96-113` | Pattern 5: research in a separate context. Its decision flow (`:343-357`) never chooses pattern 5 | No research file names it |
| `references/brain/agent-brief.md` | The rules for a brief | `RESEARCH.md:3` only |
| `scripts/workspace/templates/RES.md` and the RES rules in `scripts/workspace/schema.ts:171-184` | The research record | `brain new-doc RES` |
| `evals/lifecycle/interview-parallel-research` and its dry check | Three research rows start in one turn | The evals workflow; `bun test` |

Against Peter's five requirements: nothing judges the request first; nothing plans a second wave from the first wave's results; "dynamic workflow" and "code mode" have 0 hits in the repo; the path-only reply exists but each agent writes its own record, so there is no merge into one RES file; and the brief still serves other hosts. The pattern research of November is not in `docs/research/`.

A research skill would own: `skills/research/SKILL.md`; the brief as its sibling file; `claude/agents/researcher.md`; `evals/cases/research.json` and the plugin case that replaces `interview-parallel-research`; `.claude/commands/research.md` only if O21 says so. Blocked by O21, N2, N18.

### G15 Skill-creator skill

No such skill exists. These do part of the job: `skills/writing-for-agents/SKILL.md` and `SKILL-MECHANICS.md` (a reference; on the branch only `docs/maintainers/changes.md:15` names it); `docs/maintainers/changes.md:15`, `:19`, which already tells a maintainer to load Anthropic's skill-creator and to compare the old and the new bundle; `scripts/evals/interview-evaluation.ts`, which writes skill-creator's `evals.json` shape (`:265-281`); `skills/ask-user-question/evals/evals.json`, 8 cases in that format that no script runs. `SKILL-MECHANICS.md:10` tells an author to set `disable-model-invocation: true`, which the lint rejects.

A skill-creator skill would own its `SKILL.md` and its case file. It would point at `docs/skill-anatomy.md`, the lint, `evals/README.md` and writing-for-agents. Blocked by O22 and by G10 to G12.

### G16 Reference docs

Neither document is in Brain. Brain's `docs/agents.md` (51 lines) is a different document from UPSTREAM's (126 lines) and holds none of the four persona rules. Each of the four personas ends with a link to `docs/agents.md` for the rule against calling a persona (`agents/code-reviewer.md:102`), and Brain's file does not state it. `claude/agents/researcher.md` has no `## Composition` section, and the lint does not read its folder. `docs/advanced-per-agent-configuration.md` has 71 lines, 9 of them about Claude Code. Blocked by O23.

### G17 Upstream sync removed

Nothing is removed yet. The sync pins three sources (`c004a74`, `78f00a4`, `d81f3a1`); the lock holds 53 vendored files and 37 seeds.

| Kind | Files |
| --- | --- |
| Code that reads the files | `scripts/sync/` (17 files); `scripts/lifecycle/names.ts:8`, `:155`, `:161`; `scripts/lifecycle/__tests__/names.test.ts:54`, `:62-64`; `scripts/setup/__tests__/write.test.ts:6`, `:670` |
| Checks that depend on them | `package.json:15`, `:17`; `.github/workflows/ci.yml:21`; `.github/workflows/release.yml:53` |
| The data | `upstream.json`, `upstream.lock.json` |
| Text that describes them | `AGENTS.md:14-15`; `README.md:45-52`, `:83`, `:119-130`; `docs/maintainers/changes.md:7`, `:26`; `docs/agents.md:27`; `oxlint.config.ts:11`; `.gitignore:4`; `scripts/lifecycle/hooks.ts:5`; `scripts/lifecycle/agents.ts:4`; DEC-001 `:13`, DEC-002 `:20-22`, DEC-006 `:15-20`; IDEA-004 `:12`, IDEA-005, IDEA-007 and IDEA-009 `:13`, IDEA-011 `:9-13`; `specs/SPEC-008-upstream-sync/` and lines in seven other specs |

Three facts for the decision. After the lock goes, `scripts/setup/__tests__/write.test.ts:669-680` reads every skill, and `skills/documentation-and-adrs/SKILL.md` names `docs/adr/`, so that test fails until one of the two changes. `scripts/sync/lib/apply.ts:43-45` is the only writer of the `licenses/` files, which stay. SPEC-008 needs an end state (N13), and IDEA-011 loses its premise (N22).

## 6. Blockers for Peter

Each point is one prepared question in the ask-user-question layout: the facts, the question, and the options with their cost. The recommended option is first and gives its reason. Where the evidence favors no option, the point says so. None of these questions was asked.

The order of the answers matters:

1. **O13 first.** It changes how many files each later step touches, and it must come before any restore from `main`.
2. **Then the task file: O7, O1, O5, O6, O8, O10 and N2.** G1 to G4, G7 and G8 wait for them.
3. **Then the migration: O4, O9, O11, N11, N12, N13, N16, N17.**
4. **Then part two: O14 to O23, N19, N20.**

### 6.1 The open points of the BRIEF

**O1 · Task fields.** The standard fixes id, state and `blocked_by`, and leaves kind, assignee and result open. S4 needs "a task assigned to the user", so an assignee must exist. The code today computes with a type (`task` or `checkpoint`), a result link and the files that a task touches (`scripts/workspace/schema.ts:223`, `scripts/workspace/plan.ts:50-71`). The branch glossary names three kinds: decide, research, do (`GLOSSARY.md:41-51`). Which fields does a task file carry in frontmatter?

- **Each value the tool computes with (Recommended):** `kind`, `assignee`, `result`, `files`. Cost: more fields for `brain check`. The tool can then hold a review task to the user and can warn on shared files.
- **Only id, state, `blocked_by` and the links:** The rest stays in the body. Cost: the tool must parse the body, and it cannot enforce who completes a task.

**O2 · QA pass.** The standard says one brief, two passes. Peter's note says "the qa agent should claim any ready tasks for testing" (`docs/ideas/IDEA-015-board.md:37`). Vercel's guide uses a review task that waits for the build task (`docs/intent/board/pages/guides-agent-swarm.md:27`). How does the QA pass show?

- **A second task, blocked by the build task, with the same links (Recommended):** Six states stay, and both sources point here. Cost: two task files for each task that needs QA.
- **A second claim on the same task:** Cost: a field that says which pass holds the task.
- **A seventh state between claimed and completed:** Cost: S3 changes for all four item types.

**O3 · Design elements.** The standard says `DES-NNN` in "its own files for now". Brain has no DES file, folder, template or check: `DES-` has 0 hits outside the STANDARD. Requirements are sections of `spec.md`. Where does a design element live?

- **A section of `spec.md`, as `### DES-NNN:` (Recommended, as a hypothesis):** One link form and one heading check then serve requirements and design. Cost: `spec.md` grows.
- **Its own file:** Cost: a new file type with a folder, a template, a number sequence and schema rules.

**O4 · Parked ideas.** Four of Brain's 13 ideas are `parked`. IDEA-010, IDEA-011 and IDEA-012 wait for Peter's evaluation. IDEA-004 "holds no open work" (`docs/ideas/IDEA-004-keystone-workflow-follow-ups.md:26`); DEC-025 split it. Which state does a parked idea get?

- **Blocked by a task assigned to the user, "decide whether to resume" (Recommended):** Six states stay, and the standard names this choice first. IDEA-004 becomes canceled, with DEC-025 as the reason. Cost: three ready tasks for Peter appear in each status report until he acts.
- **A seventh state `parked`:** Cost: one more state in every schema, check and report.
- **Canceled, with the reason:** Cost: a canceled idea does not say that it can resume.

**O5 · Task file name.** S1 says `tasks/T01-<slug>.md` in the folder of its idea or spec. DEC-121 says the name starts with `TASK-` and the id, in its channel's directory under `docs` (`docs/decisions/DEC-121-each-task-is-one-markdown-file.md:20-21`, `:29`). Both are Peter's, both dated 25 November. Which rule stands?

- **The standard (Recommended):** A new decision replaces point 3 of DEC-121 and says how a board channel maps to a `tasks/` folder. The BRIEF calls the work items doc the standard. Cost: one decision record; the name question of IDEA-015 opens again.
- **DEC-121:** S1 changes to `TASK-<id>`. Cost: the three commands, the two guides, `workspace.md` and the edited skills change again, and the number no longer shows the order inside a spec.
- **Two kinds of task file:** Cost: two formats and two meanings of "task"; `brain check` needs both.

**O6 · Value types.** Four gaps stop a schema. First, the key for the state: the standard says "state", and decisions keep `status` with other values. Second, an unquoted wiki link in frontmatter parses as a list in a list. Third, the id key: a spec uses `spec:` today and an idea uses `id:`. Fourth, IDEA-008 needs a `blocked_by` that names an item in another folder. Which forms does the standard fix?

- **`state:` and `id:` on every work item; quoted wiki links for `requirements`; plain ids for `blocked_by`, `design` and `decisions`; a full id across folders (Recommended):** S9 asks for the full file name only for requirements. Cost: each writer must quote the link, and `brain check` must resolve ids across folders.
- **Plain ids everywhere, wiki links in the body only:** Cost: S9 changes, and Obsidian shows no link in the properties.

**O7 · State: written or worked out.** The standard says blocked "clears by itself". The glossary says the frontier is "worked out from the task files each time" (`GLOSSARY.md:53-54`). Today the tool computes the frontier and never writes it (`scripts/workspace/map.ts:5`). What does a file hold?

- **Only what an actor sets: claimed, completed, failed, canceled (Recommended):** The tool computes blocked and ready, and the task index shows them. Fewer files change on each step, so parallel worktrees conflict less. Cost: one task file alone does not show "blocked".
- **All six states:** Each change rewrites the tasks that wait. Cost: more merge conflicts, and `brain check` needs a rule for a stale state.

**O8 · Task body.** The standard defines no body. Today's todo block has Description, Acceptance criteria, Verification, Files likely touched and Scope (`scripts/workspace/templates/todo.md:12-16`). S9 moves the criteria to links. Which sections does a task body have?

- **Description and Verification, fixed (Recommended):** The criteria, the edges and the files are frontmatter. Cost: a body rule in `brain check`.
- **Free text:** Cost: QA has no fixed place that says how to verify.

**O9 · Decision fields.** S6 says `idea:` and `research:`. 12 of Brain's 15 decision records carry `from:` and `evidence:`; `from` holds `user` 7 times, a map row 4 times and an idea once. The template, the schema, 6 eval graders and 7 fixtures use the old names. Do the records move?

- **Move to `idea:` and `research:`, with `idea:` optional (Recommended):** S6 then holds for every item, and a spec already points at its own decisions. Cost: 12 records, the template, the schema, `DEC-FORMAT.md` and the eval files change; "the user asked for this" has no field.
- **Keep `from:` and `evidence:` and change the standard:** Cost: S6 gets an exception, and the names no longer say what they point at.
- **Accept both:** Cost: two schemas for one record type, with no end date.

**O10 · Task citation.** Today a row is cited as `IDEA-004#03`; 4 decisions, 17 note lines and the status report use that form. S9 uses `#` for a heading inside a file. Every folder has a `T01`, so a bare task id is not unique. How is a task cited, and how does its title line open?

- **`IDEA-013/T02`, and the title line opens with the same form (Recommended):** It is unique, it survives a slug change, and `#` stays free for headings. Cost: one more id form for `brain check`.
- **Keep `IDEA-013#02`:** Cost: `#` has two meanings.
- **A full wiki link with both slugs:** Cost: long text that breaks when a slug changes.

**O11 · `result:` on an idea.** 11 ideas carry the field and all 11 are empty. The schema requires it on a `done` idea and lets it be a commit SHA (`scripts/workspace/schema.ts:117-128`, `:138`). Specs and decisions point back at their idea; a change made in place has no file that does. Does an idea keep `result:`?

- **Drop it (Recommended, as a hypothesis):** The do task that made the change holds the commit as its result. Cost: the standard needs one sentence on when an idea with no spec and no decision is completed.
- **Keep it for the commit case only:** Cost: one forward pointer stays, against S6.

**O12 · Wording in the standard.** Four places contradict the rest. A delta spec has "its own REQ files", and requirements are sections. A version reads "(V1, V2)", and it is a number. A review is "assigned to Peter". And "Risks and branches, now in `plan.md`": the plan template has Risks and Open questions, and one plan has a section "Branches and pull requests" (`specs/SPEC-009-workspace/tasks/plan.md:14`). Do these four fixes stand?

- **Yes, all four (Recommended):** "REQ sections"; no "(V1, V2)"; "assigned to the user"; "risks and open questions". Cost: none.
- **Yes, but "branches" means the git branches of the work:** `spec.md` then gets a section for branches and pull requests. Cost: one more section in the template.

**O13 · Other hosts.** The standard does not mention them. The changed skills and commands dropped all host text. The rest of the repo still serves four hosts: 10 command files, 7 `agents/openai.yaml` files, 16 host-only files in the protocol, the manifests and the install guides, the Codex adapter in setup, and 34 text tests on `commands/*.toml`. The Gemini commands call the deleted skill, and `commands/build.toml` holds the last copy of the parallel build rules. Do Codex, Gemini and Antigravity leave, and when?

- **Yes, as a change of its own before this update (Recommended):** The update then writes each command and each test once. Cost: a breaking change for users on three hosts, with its own decision and changeset. The parallel build rules must be back in the Claude set first.
- **Yes, inside this update:** Cost: a breaking change joined to an already large one.
- **No:** The three `.toml` commands get the same change as the Claude commands, and the six skills get their host text back. Cost: each command change is made twice, and G5 covers about 35 more files.

**O14 · Node copies or a port.** The UPSTREAM scripts are 11 sources (2,618 lines) and 10 test files (4,416 lines), all CommonJS. Beside Brain's `package.json` they stop: "require is not defined in ES module scope". A copy needs a CommonJS boundary, Node and `node --test` in the check and in CI, two ignore entries and six value edits; it gets no type check, no oxlint and no `bun test`. How do the scripts enter Brain?

- **A TypeScript port in two steps (Recommended):** First the lint and the link check, about 1,150 source lines, because G11 needs them and `scripts/lifecycle/check-refs.ts` overlaps them. `run-evals.js` and its libraries wait for O19. Cost: a rewrite, once.
- **Node copies:** Cost: a second toolchain in the check and in CI.
- **A full port now:** Cost: about 6,500 lines before O19 says what Brain needs from `run-evals.js`.

**O15 · Lint rules.** 57 of the 70 lint errors depend on this answer. UPSTREAM's doc calls the five sections "recommended"; UPSTREAM's lint makes them errors. Eight skills use another layout on purpose, and four of those are vendored. 13 sibling files have capital names, and 25 files name one of them. Which rules does Brain adopt?

- **Sections by skill kind (Recommended):** Process skills get the five sections: ask-user-question, domain-modeling, setup-brain, idea-refine. Reference and prompt skills go on a named exemption list, each with its reason: codebase-design, writing-for-agents, handoff, prototype, wait-what, using-brain. All 13 files get lowercase names. Cost: 4 rewrites, 6 list entries, 13 renames.
- **As written:** Cost: 9 rewrites and 13 renames; handoff (16 lines) and wait-what (6 lines) get more section text than body.
- **The doc only:** Sections stay recommended. Cost: a skill with no exit check can merge.

**O16 · Frontmatter keys.** Only handoff fails, with `argument-hint` and `disable-model-invocation`. Two Brain files depend on the second key (`scripts/lifecycle/check-refs.ts:130-139`, `skills/writing-for-agents/SKILL-MECHANICS.md:10`). The rule exists so that a skill works on every host. Does the allow-list apply?

- **Brain's own closed list, with the Claude Code keys it uses (Recommended, if O13 says Claude Code only):** A wrong key still fails. Cost: the skills no longer suit a strict host.
- **As written:** handoff loses both keys or becomes a command. Cost: the model can then choose handoff by itself.
- **No key rule:** Cost: a misspelled key passes.

**O17 · Shared-reference copies.** 22 links in 12 files point at 7 root references, and all 22 resolve today. The copy rule exists for per-skill installs, and Brain installs as one plugin. It needs 15 generated copies and a sync check. Does Brain adopt the copies?

- **No; keep a link check with a new rule (Recommended):** Each `references/` link resolves inside the plugin. Cost: one rule to rewrite; a per-skill install of a Brain skill breaks.
- **Yes:** Cost: 22 links change, and a new generated-file rule comes in just after G17 removes one.

**O18 · Two UPSTREAM checks.** `validate-commands.js` gives 10 errors, all "missing in: .gemini/commands"; its frontmatter part passes. `validate-artifact-paths.js` gives 16 errors, all on `spec.md`; `scripts/lifecycle/__tests__/spec-folder.test.ts` does a similar job in 53 lines. What happens to each?

- **Commands: keep only the frontmatter check, inside the lint run. Paths: keep one path check, with the standard's paths (Recommended):** Cost: the path list waits for O5 and O10.
- **Cut both:** Cost: nothing then checks that commands, skills and guides name the same paths.

**O19 · Eval formats.** Brain has three kinds of case today: 20 plugin eval folders with a gate and 13 dry checks; 15 cases as TypeScript data for a driver with a scripted user; and 8 cases in skill-creator's format inside ask-user-question. G12 adds `evals/cases/<skill>.json`. Trigger prompts fit only that JSON format. A computed check of written files fits only the plugin format. An interview with answers fits only the driver. How many formats stay?

- **Two, one job each (Recommended):** Case files hold triggers for the free check. Plugin cases hold behaviour and the S1 to S12 checks. The 15 driver cases move into one of the two, and the driver stays as the runner for a case with answers. Cost: 33 JSON files, a scoped plugin scan, and a rewrite of the two case files.
- **Plugin cases only:** Cost: every trigger check is a model call, and "case file" in G12 means a folder.
- **JSON case files only:** Cost: the file checks become model judgments; commands, the hook and the two arms are lost.

**O20 · Checks that may go.** `lifecycle:check` runs ten checks, and four test files add text checks; ten of the fourteen have no UPSTREAM counterpart. In setup, `capabilities.ts` and `overlap.ts` (2,635 lines with tests) touch no idea, spec or task; they are steps of setup-brain, not checks. Which may go?

- **Only the metadata check, replaced by the lint; three more follow O13 (Recommended):** Body size, the user-invoked flag and the hook-file check lose their job with the other hosts. The two setup files stay in this update. The table under G13 has each check. Cost: the folders stay large.
- **Also cut `overlap.ts`:** Cost: 1,609 lines go; the removal from a consumer's `AGENTS.md` loses its one-commit safety.
- **Cut both setup files:** Cost: 2,635 lines go; `capabilities.md` is written by hand.

**O21 · Research skill.** One caller exists already: `skills/interview-me/SKILL.md:57`. Three things have no definition that a skill can act on: "dynamic workflows" and "code mode" have 0 hits in the repo, and the pattern research of November is not in `docs/research/`. G14 says "one RES file" for a request; today each agent writes its own record. Where does the skill sit?

- **A skill only, called by interview-me and spec-driven-development (Recommended first):** Cost: one new call in spec-driven-development. The two definitions and the November research must reach the repo before the skill is written.
- **A skill and a `/research` command:** Cost: one more command to keep in step.

**O22 · Skill-creator skill.** Anthropic's skill-creator is a separate plugin that Brain cannot require. `docs/maintainers/changes.md:15` already requires it for maintainers. The UPSTREAM lint reads the `skills/` folder beside the script, so a shipped skill needs scripts that take a target folder. plugin-kit is not in this repo, and its rules are unconfirmed. Does the skill ship?

- **A maintainer tool first, outside `skills/` (Recommended):** It replaces steps 2 and 6 of `changes.md`. Cost: consumers get nothing.
- **It ships:** Cost: script changes, and a rule for a machine without skill-creator.

**O23 · Persona rules and the per-agent doc.** Four personas link Brain's `docs/agents.md` for a rule that it does not hold. The researcher agent has no `## Composition` section. 9 of the 71 lines of the per-agent doc are about Claude Code. Do the two documents come in?

- **Keep the persona rules; fold the Claude Code part of the per-agent doc into `docs/skill-anatomy.md` (Recommended):** Cost: one merged doc, one edited agent, and a lint that reads `claude/agents/` too.
- **Leave both out by a decision:** Cost: nothing checks a new persona; four links and one lint message change.

### 6.2 New open points

**N1 · Interview flow.** The branch interview-me changes how the interview runs: one decision task per session (`skills/interview-me/SKILL.md:30`), a guess with each question (`:98-105`), research outside the tasks (`:57`, `:89`). The standard asks for none of this. `main` ran several rows in a session and saved its state for a resume, and the evals test that flow. Which flow is the base?

- **The flow of `main`, restated with task files, plus the branch items that Peter names (Recommended):** The tested behaviour stays. Cost: one rewrite, and one decision for each kept item.
- **The branch flow, completed:** Cost: new text for Resume, continuous writes and research, and new evals.

**N2 · Research: a task or a record.** The branch glossary says a research task is a task (`GLOSSARY.md:45-47`). The branch interview-me says research is never a task and puts a `RES` id into a task's "Blocked by" (`skills/interview-me/SKILL.md:57`, `:79`). S5 gives `blocked_by` to the four item types only, and S7 lets research reach a task only through decisions. Which is it?

- **Research is a task with one of the six states; its result is the RES record; `blocked_by` names tasks only (Recommended):** One rule for `blocked_by` and one set of states stay. Cost: interview-me changes again, and the RES statuses need a map to task states.
- **Research is only a record, and `blocked_by` can name a record:** Cost: S5 and `brain check` accept a fifth type with other statuses.

**N3 · Delta spec.** The standard says a delta "holds a status" and is "marked implemented". The branch template writes `Status: proposed` and `Status: implemented` in the body (`skills/spec-driven-development/SKILL.md:255`, `:275`). S3 gives every spec six states, and S6 has no field from a delta to its original. How does a delta carry its state and its original?

- **The six states, where completed means implemented, and one field for the original spec (Recommended):** One state model stays. Cost: one new field in S6.
- **A status line of its own:** Cost: two state models for specs.

**N4 · The word rule of G5.** G5 bans "rows, waves, phases". The words have other uses: the steps of a skill ("Phase 0" to "Phase 4" in two skills, "Phase A" in `/ship`), "a map of specs", a capabilities row, `GLOSSARY-MAP.md`. The glossary guard requires 18 terms, seven of them old-model words: Map, Row, Decide row, Research row, Do row, Frontier, Phase. The branch glossary dropped five and kept two. G14 itself says "phase" for a round of research, and Peter's notes say "wave". How far does the ban go?

- **The work item senses only, as a list of phrases, with a new term list for the guard (Recommended):** The list is `plan.md`, `todo.md`, map row, plan row, wave, a phase that holds tasks, and the old statuses. Frontier and Phase stay as the branch glossary defines them. Cost: a phrase list in the check.
- **Each use of the words in a live file:** Cost: about 15 more files change, 6 of them vendored.

**N5 · Approvals as tasks.** The standard says a review gate is an ordinary task. The branch keeps four human gates in chat (`skills/spec-driven-development/SKILL.md:31-36`). `main` had three plan approvals as questions (`skills/planning-and-task-breakdown/SKILL.md`, main L141-155). The spec approval comes before any task file exists. Which gates are tasks?

- **Only a checkpoint is a task; the spec and plan approvals stay questions through ask-user-question (Recommended for now):** S11 names only the checkpoint. Cost: two kinds of gate.
- **Each approval is a task assigned to the user:** Cost: a task before the spec has tasks; the spec approval needs a home.

**N6 · Board states.** DEC-120 says the board gives the whole Vercel Board API. That API has seven states. Its `waiting` is the standard's `blocked`, and its `blocked` means held for a person, which S4 drops (`docs/intent/board/pages/concepts-tasks.md:91-97`). Which names does the board use?

- **The six names of S3, as one stated exception in DEC-120 (Recommended):** IDEA-015 already calls a Vercel rule "a model and no limit" (`docs/ideas/IDEA-015-board.md:43`). Cost: the board differs from Vercel Board in one state and one name.
- **The standard takes Vercel's seven:** Cost: S3 and S4 change, and "blocked" changes its meaning in every text.
- **Two sets with a mapping:** Cost: "blocked" means two things in one repo.

**N7 · Failed and canceled tasks.** S4 completes a spec when its tasks are completed, and blocks an item while a `blocked_by` item is not completed. A canceled task never completes. So, by the letter, one canceled task keeps its spec open and blocks each task behind it for ever. Vercel says the same for edges and adds a reopen for a failed task (`docs/intent/board/pages/concepts-tasks.md:96`, `:150`). The standard names no reopen. What do failed and canceled do?

- **Canceled counts as settled: it frees the tasks behind it and does not hold the spec open. Failed blocks until a reopen or a cancel (Recommended, as a hypothesis):** Cost: two more sentences in the standard and a reopen command.
- **By the letter:** Cost: a person must edit `blocked_by` by hand after each cancel.

**N8 · Claims.** Number claims live in git's common folder, which every worktree shares (`scripts/workspace/claims.ts:38-41`). A `claimed` line in a task file is visible in one worktree until a merge, so two workers can claim one task. The glossary gives "Claim" one meaning, a hold on a number (`GLOSSARY.md:84`). It also lists "board" as a word to avoid (`:35`), and the board work uses it. Who writes a claim?

- **Only the main session claims and completes; a worker never writes a state (Recommended for this update):** It matches the build rule of `main`. Cost: a worker cannot pull a task by itself. The two glossary words go to the domain-modeling skill.
- **The tool takes a lock in git's common folder, then writes the file:** Cost: more code; the lock and the file can disagree after a crash.

**N9 · The mode with no repository.** `skills/interview-me/CONVERSATION.md` keeps a whole interview in the conversation. The standard defines files only, and the branch dropped the link to this file. Does the mode stay? The evidence favors no option.

- **Keep:** Rewrite the file in task words and link it again. Cost: one more file to keep in step.
- **Drop:** Delete the file. Cost: an interview outside a repo has no rules, and G6 loses one behaviour by decision.

**N10 · idea-refine inside an interview.** idea-refine resolves an `ideate` row and hands the result back (`skills/idea-refine/SKILL.md:192-214`). The branch interview-me has one task type and no hand-over. Does the run stay?

- **Keep it: a decide task of that kind goes to idea-refine (Recommended):** G6 says no behaviour is lost. Cost: one rule in interview-me, and a rewrite of idea-refine in task words.
- **Drop it:** idea-refine keeps the standalone run. Cost: about 40 lines and one example go.

**N11 · The specs folder.** The standard says no root `specs/`, and it reverses DEC-003. `workspace.md` holds `paths.specs`, and DEC-003 promises that a named folder stays (`docs/decisions/DEC-003-specs-folder-at-the-root.md:25`). Brain shipped `docs/specs/` in 0.10.0 and 0.11.0, and root `specs/` after that. Is `docs/specs/` the only folder, or the new default?

- **The new default; the setting stays (Recommended):** One decision replaces DEC-003 and DEC-005, and Brain's 9 specs move. Cost: `brain check` cannot reject root `specs/` in a repo that names it.
- **The only folder:** `paths.specs` goes. Cost: a forced move in every repo on root `specs/`, the third change of this default.

**N12 · Finished plans and todos.** 8 spec folders hold a `plan.md` and a `todo.md` from before layout 2: 107 tasks and 14 checkpoint items, all ticked, as list items with no status rows. No tool can read them. What does the migration do with them?

- **Archive them (Recommended):** Move each pair to history, as `tasks/done/context-scope/` does, and move the risks into `spec.md`. No byte is lost and no converter is needed. Cost: a finished spec has no task file, so N13 must give it a state.
- **Convert them:** Cost: a one-time converter and 107 task files of finished work.

**N13 · A spec with no task; a retired spec.** S4 completes a spec when its tasks are completed. SPEC-007 has no task and no code on this branch. SPEC-005 is superseded by DEC-002. G17 retires the module of SPEC-008. Which state does each get?

- **No task yet: ready. Retired after it shipped: canceled, with the decision as the reason. Archived by N12: completed, written in the file (Recommended):** Cost: a spec that was built and then retired looks like one that was never built. The written state of an archived spec is an exception to O7.
- **Retired: completed:** Cost: a completed spec describes a module that no longer exists, against S10.

**N14 · The spec of this update.** S10 asks for a delta spec for a change to a shipped spec. This update changes what SPEC-001, 003, 006, 008 and 009 describe, and the branch adds no spec. How many delta specs does it get?

- **Two (Recommended):** One for the work items model (G1 to G9) and one for the skill standard part (G10 to G17). The two parts can ship apart. Cost: two specs to keep in step.
- **One:** Cost: one very large spec.
- **None:** Cost: the first use of the standard breaks S10.

**N15 · "No external tracker".** IDEA-010 asks how a spec kept in another tool enters Brain, with the constraint "do not silently remove external-tool support". Does the standard rule that out too? The evidence favors no option.

- **No; it means an issue tracker for tasks:** IDEA-010 stays open.
- **Yes; it means any outside store:** IDEA-010 is settled and needs a decision record.

**N16 · Old status to new state.** The migration needs a map, and the standard gives none. In use in Brain's 13 ideas: `define` 9 and `parked` 4; rows `open` 52 and `resolved` 8. Is this map right?

- **Yes (Recommended):** `define` to ready. `specced` and `done` to completed. `open` to ready or blocked, by its edges. `resolved` to completed. `in-progress` to ready, because no worker holds it after a migration. `superseded by NN` to canceled, with that text as the reason. Cost: an `in-progress` row loses the mark that work began.
- **No:** Peter names the changes.

**N17 · Layout 1.** The migration from layout 1 is 920 source lines and 1,036 test lines, with a 15-file fixture and one eval case. G7 names only a layout 2 repo. Whether a consumer repo is still on layout 1 is not known. Does layout 1 support stay?

- **Keep it, and add layout 2 to 3 as a second step (Recommended, unless Peter knows that no layout 1 repo is left):** Cost: the largest file stays.
- **Drop it:** A repo on Brain 0.9 or earlier installs 0.13 first. Cost: two installs for such a repo; up to 1,100 source lines go.

**N18 · Research record fields.** The relation table of the standard has no row for a research record. The code has `status`, `outcome`, `kind`, `from`, `evidence` and `date` (`scripts/workspace/schema.ts:171-184`). `from` can name a spec, which S7 rules out. Which fields does a research record carry?

- **The present fields, with `from` named as O9 decides and limited to the task that asked (Recommended):** Cost: one more row in the standard.
- **A new field list:** Peter names it.

**N19 · Title line.** UPSTREAM shows a title line in its pattern, and all 26 UPSTREAM skills have one. The lint does not check it. Five Brain skills lost theirs on the branch and no check saw it; three never had one. Is the title line a rule?

- **Yes, and the lint checks it, with paste escapes (Recommended):** Cost: 3 skills get a title and 5 titles come back.
- **Recommended only:** Cost: the same damage can pass again.

**N20 · The 24,000-byte limit.** It exists for Antigravity (`docs/install/antigravity.md:40`), and it is the only size rule that fails a check. UPSTREAM's 500-line budget is a warning. Does the limit stay?

- **Keep it while Antigravity is a host; choose one limit after O13 (Recommended):** Cost: two limits for a time.
- **Drop it now:** Cost: no size rule can fail a check.

**N21 · The `hooks/` folder.** It holds 8 vendored files that the plugin does not wire. `hooks/session-start.sh:16` reads `skills/using-agent-skills/SKILL.md`, which Brain does not have. After G17 Brain owns the files. What happens to them?

- **Cut the dead ones, after a check of who uses the `sdd-cache` and `simplify-ignore` files (Recommended):** Cost: one check first.
- **Keep all eight:** Cost: Brain ships a script that cannot work.

**N22 · Four small defaults.** Each has a clear default. Which do you accept? More than one can apply.

- **`ci.yml` runs `bun run check`, then `validate`:** Today it repeats eight commands by hand and leaves `workspace:check` out.
- **No `disable-model-invocation` on `/spec`, `/plan` and `/build`:** As on `main`. The branch has the flag on `plan.md` only.
- **`docs/agents/history/` joins the history list:** `STATUS.md` there names layout 2, phases and rows.
- **IDEA-011 gets a new scope after G17: fixes in Brain's own files:** Its two defects stay real.

## 7. Coverage

### 7.1 What was checked

Every one of the 601 tracked files has a class or is history. Eight sub-agents each took one file set, with the STANDARD, the BRIEF and the baseline logs.

| File set | Files | Result |
| --- | --- | --- |
| `skills/`, `commands/`, the 7 unchanged files of `.claude/commands/`, `agents/`, `claude/`, `references/`, `hooks/` | 113 | 30 conflict, 6 conform, 77 are not relevant. The 6 changed skill files in this set, and the deleted planning skill, also got a line-by-line comparison with `main` and UPSTREAM |
| Protocol, plain talk, root files, docs, Brain's ideas, decisions and specs, manifests, workflows | 105 | 69 conflict, 9 conform, 27 are not relevant |
| `evals/` | 148, in 20 case folders | 97 files conflict, 7 conform, 44 are not relevant |
| `scripts/` | 189 | 71 keep, 96 rebuild, 22 cut |
| Changed files outside those sets: the 3 Claude commands, `docs/agents/workspace.md`, `GLOSSARY.md`, the 2 guides, IDEA-015, DEC-120, DEC-121, `.claude/settings.json` | 11 | 10 conflict; `.claude/settings.json` is not relevant |
| History, not classed: `tasks/done/` (2), `docs/research/` (14), `docs/intent/` (18), `CHANGELOG.md` | 35 | The 18 files that the branch added there have a row in section 4.4 |

The counts add up: 113 + 105 + 148 + 189 + 11 + 35 = 601.

### 7.2 What was not checked, and why

- **No live eval ran.** Each "cannot pass" for an eval case comes from the graders and the branch text, but for the dry tests that fail. A run of `claude plugin eval . --case <name>` confirms each one; it costs model calls.
- **`brain new-doc` did not run.** It writes into the repo. That it stops on the branch follows from `scripts/workspace/new-doc.ts:74`.
- **No other host ran.** The Gemini, Codex and Antigravity files were read only.
- **The mattpocock/skills originals** were not cloned. The lock's hashes stand in for that comparison.
- **plugin-kit and the pattern research of November** are not in the repo. O21 and O22 need them.
- **Whether GitHub requires the CI job before a merge.** The repo settings answer it.
- **The exact UPSTREAM commit of the pasted text.** `fdbc55a` is the closest match for the commands; Peter's source docs settle it.
- **No cross-model review ran.** The challenge in 7.6 used a sub-agent on another Claude model. A second opinion from another model is open if Peter wants it.
- **The detail rows.** The eight part results hold every row and every lead, about 2,400 lines. They are in the session's scratch folder, which a restart can clear.

### 7.3 Where the BRIEF and the branch differ

The branch is the fact. These leads of the BRIEF changed:

| BRIEF | What the branch shows |
| --- | --- |
| 76 tests fail | 76 failures stand for 80 tests (section 2.2) |
| `workspace.md`: backslashes and `max\_parallel` | A third fault: the keys under `paths:` lost their indent. The new path `docs/specs` points at a folder that does not exist |
| "2 on brain's own checks" | They are `names.test.ts` (the config, then the glossary) and `router.test.ts` (using-brain) |
| The 10 `migrate-08` failures | No migrate code is at fault. One throw in `overlap.ts`, caused by using-brain, gives all 10 and 2 more |
| The mentions table | using-brain: ask-user-question 5 to 0 and `workspace.md` 3 to 0. interview-me: ask-user-question 6 to 3. incremental-implementation: `workspace.md` 4 to 0. The planning skill named `brain plan` 12 times |
| "Addy's original" for the commands, the guides and four skills | The text is older than `57d90c8`: about 28 October for the commands and guides, the old pin `c004a74` for four skills |
| 7 capital sibling file names | 13 |
| handoff, setup-brain and wait-what have no "Use when" | Only handoff states no trigger. The other two say "Use on first setup" and "Use whenever", which the pattern rejects |
| "The 13 skills that fail the lint are Brain's own or rewritten ones" | 4 of the 13 are vendored files from mattpocock/skills |
| "Nothing in `bun run check` checks a skill's anatomy" | `lifecycle:check` covers three small parts |
| "Nothing works out what is ready" | The logic exists for rows (`scripts/workspace/map.ts:166-171`, `scripts/workspace/graph.ts:88-114`) |
| 9 specs, each with a plan and a todo | 8 pairs. SPEC-007 has none |
| `from` and `evidence` "in every existing record" | 12 of 15 records |
| "`scripts/evals` and its 6,177 test lines serve neither format" | 5,721 of those lines serve the plugin eval format |
| "Three scripts need Brain's own values" | Six places in four scripts |
| "The edited docs already assume" Claude Code only | True for the 14 changed files. Every other file still serves four hosts |
| `validate-versions.js`: Brain has `version-sync.ts` for this | Confirmed, and the UPSTREAM script fails on Brain: the root `plugin.json` has no version |

### 7.4 Observations that matched no rule

- Four specs say "draft for review" while their plans say approved and every task is ticked (SPEC-001, 002, 003, 008). `brain status` on `main` lists no spec at all, because no plan has a row table.
- Two eval graders describe a "1% rule" in using-brain (`evals/lifecycle/no-overload/graders/no-lifecycle-skill.md:9`). The text is in using-brain on neither tree.
- RES-264 names the folder `docs/intent/vercel-board/pages/` (`:17`). The files are in `docs/intent/board/pages/`.
- Four fixture READMEs say "the default paths" and set `specs: docs/specs`; the default is `specs` (`scripts/workspace/config.ts:40`).
- DEC-004 is edited in place (`:13`, `:19-21`). S12 keeps supersedes for now.
- The lock names two seed paths that exist on neither tree: `skills/domain-modeling/ADR-FORMAT.md` and `skills/idea-refine/scripts/idea-refine.sh`.
- Two vendored personas name a wrong entry point: `agents/code-reviewer.md:101` ("Invoke via: `/review`") and `agents/test-engineer.md:94`. UPSTREAM fixed both after Brain's pin.
- `.gitignore:4` (`.sync-tmp/`) names a folder that no tracked script uses.
- The code uses "0.8 layout" and "old layout", which the glossary says to avoid (`GLOSSARY.md:97`; `scripts/workspace/status.ts:63`).
- The glossary has no entry for the standard's own words: work item, spec, state, requirement, design element, delta spec, worker, skill, persona, eval case. That is a gap for the domain-modeling skill.

### 7.5 The rule matrix

Each rule has three answers: where the branch implements it, where the branch contradicts it, and what nothing covers. "Text" means a skill, a command or a doc; no code changed.

| Rule | The branch implements it | The branch contradicts it | Nothing covers it |
| --- | --- | --- | --- |
| S1 Layout | Text: `skills/spec-driven-development/SKILL.md:200`, `skills/task-decomposition/SKILL.md:77`, the three commands, `docs/agents/workspace.md:57`, the two guides | `skills/interview-me/SKILL.md:75-79` (rows in `idea.md`); `docs/agents/workspace.md:54`; `GLOSSARY.md:18`; DEC-121 `:21`; `workspace.md:7` names a folder with no files | `brain new-doc`, `brain check`, the templates, Brain's own records |
| S2 Task index | The term only: `GLOSSARY.md:33-34`, `docs/agents/workspace.md:54` | `skills/interview-me/SKILL.md:56`, `:110` (a table edited by hand) | A generator and a stale-index check |
| S3 States | "ready" in three skills and `build.md`; `docs/agents/workspace.md:40`, `:68` for spec tasks | `open` and "done" in interview-me; the four idea statuses in `workspace.md:68`, `:79-80` and `GLOSSARY.md:19-21`; `Status:` lines in the delta spec | A state for an idea and a spec in any text; the schema; the templates; the report |
| S4 How states move | `docs/agents/workspace.md:42`; `GLOSSARY.md:68-69` | `.claude/commands/build.md:34`; `skills/task-decomposition/SKILL.md:111-119` | Code that works out blocked and ready; when an idea or a spec is completed |
| S5 `blocked_by` | A spec field: `skills/spec-driven-development/SKILL.md:120`. On the task that waits: `skills/task-decomposition/SKILL.md:93`, `.claude/commands/build.md:35` | A record id in "Blocked by": `skills/interview-me/SKILL.md:79`. Body text in place of a field | The field on ideas and tasks in the schema; the "blocks" view |
| S6 Relations | The spec fields: `skills/spec-driven-development/SKILL.md:116-121`, `docs/agents/workspace.md:62` | `from:` and `evidence:` in DEC-120, DEC-121 and `skills/interview-me/SKILL.md:106` | The task fields `requirements:`, `design:`, `decisions:`; the other direction from the tool |
| S7 Parent | None | `docs/agents/workspace.md:61` (`spec:` on a task file); `skills/interview-me/SKILL.md:79` | A check |
| S8 Requirements | The id form: `skills/spec-driven-development/SKILL.md:168-173` | The template's free text: `:151-152` | The tool's template, a check, Brain's 61 criteria |
| S9 Task links | Ids, not copies: `skills/spec-driven-development/SKILL.md:209`, `skills/task-decomposition/SKILL.md:84-86` | No file gives the wiki link form | The link check in `brain check` |
| S10 Versions | `skills/spec-driven-development/SKILL.md:244`, `:154-155`, `:250-275` | The delta template has no frontmatter: `:252-271` | A delta route in `/spec` and `/build`; a template; the schema rejects `version` |
| S11 Build model | No waves, and tasks run as they become ready: `skills/task-decomposition/SKILL.md:111`, `:189`; `skills/spec-driven-development/SKILL.md:227`; `.claude/commands/plan.md:13` | One session and no cap: `.claude/commands/build.md:27-35`. Checkpoints "between groups of tasks": `skills/spec-driven-development/SKILL.md:196`. A checkpoint as a block: `skills/task-decomposition/SKILL.md:111-119`. Research with no cap: `skills/interview-me/SKILL.md:57` | The pull rule with a cap in a Claude command or a skill; the QA pass with the same links |
| S12 Decisions | Not touched | None | Nothing is needed now: the schema keeps supersede (`scripts/workspace/schema.ts:146-152`) |
| G1 Create | None | The skills write task files by hand | Section 5, G1 |
| G2 Keep current | None | "Mark the task complete" by hand: `.claude/commands/build.md:25` | Section 5, G2 |
| G3 Check | None | `docs/agents/workspace.md` stops the check | Section 5, G3 |
| G4 Report | None | The same file stops `brain status` and the hook's report | Section 5, G4 |
| G5 One description | The new skill name in the changed files | Section 4.2, the last list | Section 5, G5 |
| G6 Nothing lost | None | Section 4.3 | The restore |
| G7 Migrated | None | `docs/agents/workspace.md:7` moves the path and not the files; `layout: 2` stays | Section 5, G7 |
| G8 Proven | None | 76 failing tests; four failing checks | Section 5, G8 |
| G9 Decided | DEC-121 decides one file per task, for the board | DEC-121 and DEC-120 against S1 and S3 | 45 open points |
| G10 Skill standard | interview-me gains the five sections | spec-driven-development loses them to a heading shift; five title lines are gone | `docs/skill-anatomy.md` |
| G11 Enforced | None | None | The lint in `bun run check` |
| G12 Evals defined | None | The rename breaks two graders | `evals/README.md`, 33 case files |
| G13 Smaller scripts | None | None | Section 5, G13 |
| G14 Research skill | None | `skills/interview-me/SKILL.md:57` calls a skill that does not exist | The skill |
| G15 Skill-creator skill | None | None | The skill |
| G16 Reference docs | None | `docs/getting-started.md:65` links the absent `docs/skill-anatomy.md` | Both documents |
| G17 Upstream sync removed | None | The edit of a vendored file fails the sync check | The removal and its decision |

### 7.6 The challenge

A sub-agent with a fresh context and a different model (Claude Opus) got sections 2 to 5 and the rule matrix, with the STANDARD, the BRIEF and the logs. Its one job was to find a wrong classification, a missed surface or a claim with no evidence. It checked the baseline, about 200 citations and the main counts, and it ran its own search for old-model words over the tracked files.

The baseline of section 2 held. It found 25 problems. Each one was checked against the files and is valid, and each is fixed in this file:

| # | What the challenge found | Fix |
| --- | --- | --- |
| 1 | Six script files had the verdict "keep" and the class "conflicts" | They are "rebuild (small)" now: `config.ts`, `write.ts` with its two tests, `templates/DEC.md`, `templates/RES.md` |
| 2 | `map.ts` was counted as a cut, but it stays for the migration | "Keep for the migration only"; 22 cuts; 1,062 lines in place of "about 1,180" |
| 3 | 61 fixture files were called "rebuild"; 15 of them have the verdict "keep" | 46 |
| 4 | `skills/spec-driven-development/SKILL.md:196` was evidence for "no plan phases"; the line puts checkpoints between groups of tasks | It is a conflict with S11 in 4.2 now |
| 5, 6, 7 | Three rows of section 3 did not hold: interview-me's "Blocked by" (4.2 uses the same lines as a conflict), "a task closes with a decision" (S7 does not say that), and the lint result of task-decomposition (the old skill passed too) | Removed from section 3 |
| 8, 16 | The commit contract and the research brief still have callers outside the skills | The wording says so now |
| 9 | "0 hits" was wrong for "task index" and `claimed` | Corrected, with the lines |
| 10, 11, 12 | Three statements on the code were too narrow: the only writer, the only reader of the layout number, the four places of that number | Corrected |
| 13 | One test rule pins no old word; only its name does | Corrected |
| 14, 19, 20, 21, 24 | Five places where the file did not agree with itself | Corrected |
| 15, 17, 23 | Missed lines: two more places of the old skill name, five old words in changed files, one old fixture | Added |
| 18 | "171 blank lines" | 170 |
| 22 | DEC-121 rules the board's tasks, so it is no move toward S1 | It is in 4.2 only |
| 25 | G2 had no item for the state of an idea or a spec | Item 2.6 |

One challenge cycle ran. The corrected file did not get a second cycle.
