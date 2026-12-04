---
spec: SPEC-010
---
# SPEC-010 todo: The statusline feature of the Brain mod

One block per row of `plan.md`, under the row's number. The row in `plan.md` holds the status and the rows that block it.

Each task follows the spec's rules: a failing test first where code changes (test-driven-development), `bun run check` green, files staged by name, and the commit contract. Each test session uses a throwaway config folder and a dummy key. Each use of Peter's login, each real model call and each run in fast mode waits for Peter's approval at its time (SPEC-010 R14).

## Task 01: Prefactor: an empty Brain mod loads, and the checks cover `mod/`

**Description:** Make the change easy before the feature. Add the one entry file of the mod with the one `session.start` hook that calls each feature's start function in its own `try` (DEC-164, RES-288). Declare it with a `modules` key in `scripts/hooks/claude-code.json`. Add `types/index.d.ts` with the `brain` state key and `mod/tsconfig.json` with no Bun types. Extend the typecheck, lint and format commands to `mod/`.

**Acceptance criteria:**
- [x] `claude plugin validate` lists the hook `session.start` of the Brain mod, and `bun run validate` passes with only its one approved warning.
- [x] `bun run typecheck`, `bun run lint` and `bun run format:check` cover `mod/` and pass.
- [x] A session with `--plugin-dir` and a throwaway config folder loads the mod with no error line.

**Verification:**
- [x] `bun run check` and `bun run validate` pass.
- [x] `claude plugin validate .` output names `session.start`.

**Files likely touched:**
- `mod/register.ts`
- `mod/tsconfig.json`
- `types/index.d.ts`
- `scripts/hooks/claude-code.json`
- `package.json`

**Scope:** S

## Task 02: The screen-test harness runs from the repo and in CI

**Description:** Move the harness of RES-270 into `scripts/statusline/screen/`, with the cell compare of RES-289 and the variables of RES-285 that stop unplanned requests. Add `@xterm/headless` 5.5.0 as a `devDependency`. Add `bun run statusline:screen` and the workflow `.github/workflows/statusline-screen.yml`: for a pull request that changes `mod/`, `scripts/statusline/`, `.claude-plugin/plugin.json` or `scripts/hooks/claude-code.json`; before a release; and one time each day, with Claude Code 2.1.334 and the newest version (DEC-155). The first plan only proves that the `StatusLine` site of the empty mod is reached in both renderers.

**Acceptance criteria:**
- [x] `bun run statusline:screen` runs on macOS and shows the site in fullscreen rendering and in the classic renderer.
- [x] The workflow runs on Ubuntu in CI and passes, with no login and no model request. If it cannot run there, the task stops and Peter decides again (DEC-155).

**Verification:**
- [x] A local run and one CI run of the workflow, with the output saved in the task result.

**Files likely touched:**
- `scripts/statusline/screen/run.ts`
- `scripts/statusline/screen/lib.ts`
- `scripts/statusline/screen/plans/site.json`
- `.github/workflows/statusline-screen.yml`
- `package.json`

**Scope:** M

## Task 03: Probe the mod calls that the spec needs

**Description:** With a probe in the empty mod and the screen harness, prove each call of SPEC-010 R14 rows 2 to 4, and write the findings to one RES record: the entry outside `hooks/` loads from a local marketplace install; `$.fs.read` reads `.claude.json` of the config folder and a text file of the plugin of 300 KB; `$.fs.write` with `ifVersion` writes in `CLAUDE_PLUGIN_DATA` and how the mod gets that path; `$.settings.read({ key: "statusLine" })`; `$.session.info().isScreenReader`; the source of the Claude Code version; the module loads on a version before 2.1.333 with the `StatusLine` matcher; the exact names of the log and clock calls.

**Acceptance criteria:**
- [x] A RES record answers each call with its evidence, on Claude Code 2.1.334.
- [x] A call that does not work is named with its effect on the spec, and goes to Peter as one decision before a task uses it. None fails on 2.1.334 (RES-295). On 2.1.330 to 2.1.332 `$.fs.write` ignores `ifVersion`; the one version gate of agent's choice 23 (R1.2) keeps the feature off there, within DEC-147.

**Verification:**
- [x] `brain check` passes for the RES record; the probe is removed from `mod/` after the task.

**Files likely touched:**
- `docs/research/RES-NNN-statusline-mod-call-probe.md`
- `scripts/statusline/screen/plans/probe.json`

**Scope:** M

## Task 04: The option table and the generated `userConfig`

**Description:** Write `mod/statusline/options.ts` with the 79 options of DEC-165, each with its key, title, kind, values, default, group and the visible mark of DEC-152, in the order of R9.3. Add the code form of DEC-172 to each icon option's values. Write the generator `scripts/statusline/options/render.ts` that writes the `userConfig` block of `.claude-plugin/plugin.json`, with `--check` in `bun run check`. Add the manifest test of DEC-142 and DEC-155 (seam 3).

**Acceptance criteria:**
- [x] `userConfig` has the 79 keys of DEC-165, with their titles, kinds and defaults; picks have `options`; numbers have no `min` and no `max`.
- [x] The manifest test passes: each default has the type of its field, each pick default is in its list.
- [x] `bun run statusline:options -- --check` fails when `plugin.json` differs from the table.

**Verification:**
- [x] `bun test scripts/statusline/options mod/statusline`; `bun run check`; `bun run validate`.

**Files likely touched:**
- `mod/statusline/options.ts`
- `scripts/statusline/options/render.ts`
- `scripts/statusline/options/__tests__/render.test.ts`
- `.claude-plugin/plugin.json`
- `package.json`

**Scope:** M

## Task 05: The definition of each option in the three places

**Description:** Write the definition of each of the 79 options in the option table, by the rules of R12.2, in ASD-STE100 and the glossary's words. Extend the generator to write the `description` of each field, `skills/setup-brain/statusline/OPTIONS.md` and the option part of `docs/statusline.md`. Add the definition test of R12.3.

**Acceptance criteria:**
- [x] Each option has a definition that names what it changes, each value of a pick, the default, and for a limit its unit and window size (R12.2).
- [x] The three places come from the table, and `--check` fails when one differs.
- [x] Peter reads the definitions of the 4 context limit keys and of one icon option before the task closes (DEC-165, point 4). Peter approved task 05 on 2026-12-02: "i approve task 5".

**Verification:**
- [x] `bun test scripts/statusline/options`; `bun run check`.

**Files likely touched:**
- `mod/statusline/options.ts`
- `scripts/statusline/options/render.ts`
- `skills/setup-brain/statusline/OPTIONS.md`
- `docs/statusline.md`

**Scope:** M

## Task 06: The name list file and the copy code rule

**Description:** Add a script that turns `glyphnames.json` of Nerd Fonts 3.5.1 (SHA-256 of RES-291) into `mod/statusline/data/nerd-font-names.txt` as `name code` lines with the `nf-` prefix, and the MIT notice of Nerd Fonts in `licenses/`. Write the copy code rule of R5.3 as one plain module that the mod and the font build share, with the stop on a collision.

**Acceptance criteria:**
- [x] The file has 10,995 names for 10,617 codes, about 250 KB.
- [x] The rule gives U+104001 to U+105AF0 for the `md` set and no code that collides with a shape code of R10.3; a test proves it over each code of the list.

**Verification:**
- [x] `bun test mod/statusline scripts/statusline/font`.

**Files likely touched:**
- `scripts/statusline/font/names.ts`
- `mod/statusline/data/nerd-font-names.txt`
- `mod/statusline/copy-code.ts`
- `mod/statusline/__tests__/copy-code.test.ts`
- `licenses/nerd-fonts.txt`

**Scope:** S

## Task 07: The font tables and the shapes of the statusline font

**Description:** From the proof `build-all.ts` of RES-291, write the table reader and writer on Bun with no library (R10.1), and the shapes of R10.3: the dividers, the progress bar pieces on the center line 716 (DEC-154) and the progress icon steps, as `build-font.py` draws them. The family name is `Brain` (DEC-158). The x-height comes from the person's terminal style (R10.4).

**Acceptance criteria:**
- [x] The shapes equal `build-font.py` point for point, except the progress bar on its new center line.
- [x] The tables pass the structure checks of RES-274 (4-byte boundaries, sorted directory), and Core Text loads the font.
- [x] A source with a composite glyph or with no U+EC7D stops the build with a message.

**Verification:**
- [x] `bun test scripts/statusline/font`.

**Files likely touched:**
- `scripts/statusline/font/tables.ts`
- `scripts/statusline/font/shapes.ts`
- `scripts/statusline/font/build.ts`
- `scripts/statusline/font/__tests__/tables.test.ts`
- `scripts/statusline/font/__tests__/shapes.test.ts`

**Scope:** M

## Task 08: The icon copies in the statusline font

**Description:** Copy each icon of the Nerd Font into `Brain` at its copy code (R5.3), scaled and centered by R10.4. Write the font to a temporary name and rename it; remove older files of the same family; write `statusline-font.json` with the source release and the copied codes (R10.6). Add `bun run statusline:font`.

**Acceptance criteria:**
- [x] The build makes `Brain` with 10,616 copies from Google Sans Code Nerd Font 3.5.1 in under 5 seconds.
- [x] Each copy is as high as a capital letter, or limited by the width rule of DEC-136.
- [x] A second build leaves one file of the family `Brain`.

**Verification:**
- [x] `bun test scripts/statusline/font`; one run of `bun run statusline:font` into a throwaway folder.

**Files likely touched:**
- `scripts/statusline/font/icons.ts`
- `scripts/statusline/font/build.ts`
- `scripts/statusline/font/__tests__/icons.test.ts`
- `package.json`

**Scope:** M

## Checkpoint 09: The statusline font in Ghostty
- [x] All tests pass, `bun run check` passes.
- [x] With Peter's approval, the agent installs `Brain` and adds the map lines in a copy of his Ghostty config, or Peter does it.
- [x] Peter runs the tests A5 and B5 of RES-291 (files in `~/Dev/ACMElabs/brain-statusline-scratch/session-3/row66/`). If a reload is enough, task 29 uses it (DEC-158). Not run: Peter closed the checkpoint without it on 2026-12-02 (DEC-175); the setup asks for a terminal restart after a later build.
- [x] Peter looks at the worktree icon (DEC-122), the center line (DEC-154) and the icon copies (DEC-159). A wrong look gets a new record.

## Task 10: The levels and the option values

**Description:** Write the plain functions for the levels of R3 (the context pill, the usage pills, the usage credits pill) and for the option values: the numbers of R3.5 and the icon values of R5.1 and R5.4, with the lookup in the name list file and the check against `statusline-font.json`.

**Acceptance criteria:**
- [x] The context levels match the table of DEC-138 for windows of 100K to 1M, with the default limits and with changed limits.
- [x] Each wrong value of R3.5 and R5.4 gets its rule; `nf-dev-git_branch`, `e725`, `U+E725` and `0xe725` give the same copy code (corrected from `nf-dev-git_compare`, which is U+E728, at the close of the task).

**Verification:**
- [x] `bun test mod/statusline`.

**Files likely touched:**
- `mod/statusline/levels.ts`
- `mod/statusline/values.ts`
- `mod/statusline/icons.ts`
- `mod/statusline/__tests__/levels.test.ts`
- `mod/statusline/__tests__/values.test.ts`

**Scope:** M

## Task 11: The directory pill, the repo pill and the model pill

**Description:** Write the plain functions that build the left group of pills from plain inputs: the directory pill; the repo pill with the host, the icon for each state of the working tree, `host` (DEC-165 point 3) and the branch segment; the model pill with the name, the effort segment by the chain of DEC-151, the fast segment by DEC-166 and the progress icon. The output is pills as cells, with no API call.

**Acceptance criteria:**
- [x] Each option of these pills changes the pill as DEC-165 says; a segment with data shows by DEC-166.
- [x] The effort chain picks the `turn.step` value, then the `Welcome` text that matches the strict pattern, then the saved setting, then nothing.

**Verification:**
- [x] `bun test mod/statusline`.

**Files likely touched:**
- `mod/statusline/pills-left.ts`
- `mod/statusline/effort.ts`
- `mod/statusline/__tests__/pills-left.test.ts`
- `mod/statusline/__tests__/effort.test.ts`

**Scope:** M

## Task 12: The context pill, the usage pills and the usage credits pill

**Description:** Write the plain functions that build the right group: the context pill, the usage pills `5h`, `7d` and `spend` with their reset segments, and the usage credits pill with the total segment and the reloads segment (R2.6). The account figures are a plain input here; task 23 supplies them.

**Acceptance criteria:**
- [x] Each option of these pills changes the pill as DEC-165 says, the progress bar and the progress value included.
- [x] A usage pill has no level critical; the usage credits pill has warning from 75 % and critical from 90 %.

**Verification:**
- [x] `bun test mod/statusline`.

**Files likely touched:**
- `mod/statusline/pills-right.ts`
- `mod/statusline/__tests__/pills-right.test.ts`

**Scope:** M

## Task 13: The layout of the pill rows

**Description:** Write the plain layout of R4: the three steps, the move of the right group to a second row, the hide order of each row, the cut of the branch name and the directory name, the hide of a whole pill from the right end, and the rows by `maxRows`.

**Notes from tasks 11 and 12:** a branch name, a directory name, an effort text or a label can hold terminal control characters; the layout removes them before it draws. The weekly figure of the model pill comes in unclamped; the layout clamps it. The pull request number draws where the script draws it, after the left group (R13).

**Acceptance criteria:**
- [x] With the typical content of RES-279, one row holds from a width of 214 after step 1 (211 with the label `auto`; the label `reloads` of DEC-141 reading 4 adds 3 cells, so DEC-133's 211 is the figure of before that reading), 204 after step 2 and 160 after step 3.
- [x] Each entry of each hide order applies in its order; a name of 11 characters or fewer is not cut.
- [x] `maxRows` of 5, 3, 1 and 0 give the rows of the table of DEC-140.

**Verification:**
- [x] `bun test mod/statusline`.

**Files likely touched:**
- `mod/statusline/layout.ts`
- `mod/statusline/__tests__/layout.test.ts`

**Scope:** M

## Task 14: The default look check against the script

**Description:** Write the capture tool of R13 (`bun run statusline:golden`, on Peter's machine only) and run it for the cases of R13.4, with a throwaway `HOME`, a throwaway git repo and `STATUSLINE_COLUMNS`. Commit the golden files. Write the test that compares the cells of the mod with the golden cells by icon name, with the exception table of R13 in the test.

**Note from task 12:** the spend pill shows a percent only, because the mods API gives no dollar amounts (DEC-165 row 62). The check names this as an exception against the script, or gives the script no `used_usd` and `limit_usd` for the spend limit.

**Acceptance criteria:**
- [x] The capture never reads Peter's own data files and does not change `~/.claude`.
- [x] The test passes, and a difference outside the exception table fails it.

**Verification:**
- [x] `bun test mod/statusline/__tests__/default-look.test.ts`; `shasum` of `~/.claude/settings.json` and `~/.claude/statusline.ts` before and after the capture are equal.

**Files likely touched:**
- `scripts/statusline/golden/capture.ts`
- `scripts/statusline/golden/cases.ts`
- `mod/statusline/__tests__/golden/`
- `mod/statusline/__tests__/default-look.test.ts`
- `package.json`

**Scope:** M

## Task 15: The mod draws at the `StatusLine` site

**Description:** Write `mod/statusline/api.ts`, the only file that calls the mods API: the inputs of R2 (the directory each tick, the git reads of R2.1, the model, the effort sources, fast mode, the context, `rateLimits`), the 1-second timer, the gates of R1.2, and `tree.ts`, which turns the rows into `Box` and `Text`. Wire the hooks in `register.ts`.

**Note from task 22:** task 22 started the account data from the `session.start` hook with its own 1-minute timer in `api.ts`. R9.6 says that the start function starts one timer: run the account round from the one 1-second repaint timer, and remove the second timer.

**Acceptance criteria:**
- [x] With a stand-in API, the hook returns the tree of the layout when the gates hold, and `next(e)` when one fails.
- [x] The start function is safe to run again after an option reload: one timer only.

**Verification:**
- [x] `bun test mod/statusline`; `bun run validate`.

**Files likely touched:**
- `mod/statusline/api.ts`
- `mod/statusline/tree.ts`
- `mod/statusline/start.ts`
- `mod/register.ts`
- `mod/statusline/__tests__/api.test.ts`

**Scope:** M

## Task 16: The screen test of the draw rules

**Description:** Add screen-test plans for: the pills in both renderers; nothing with `statusline` `off`, with a `statusLine` command and in screen reader mode; a change of an option keeps the row and the start runs again (RES-288, RES-290); an open permission dialog hides the statusline, with no model (RES-285).

**Acceptance criteria:**
- [x] Each plan passes locally and in the CI workflow.

**Verification:**
- [x] `bun run statusline:screen`; one CI run.

**Files likely touched:**
- `scripts/statusline/screen/plans/draw.json`
- `scripts/statusline/screen/plans/gates.json`
- `scripts/statusline/screen/plans/reload.json`
- `scripts/statusline/screen/plans/dialog.json`

**Scope:** S

## Task 17: `/config` hides the detail rows

**Description:** Add the `config.describe` hook of R9.7: while `statuslineAllOptions` is `off`, each statusline row except the 5 visible rows of DEC-165 is hidden.

**Acceptance criteria:**
- [x] A stand-in test and a screen test show 5 statusline rows with the switch `off` and 79 with it `on`.

**Verification:**
- [x] `bun test mod/statusline`; `bun run statusline:screen`.

**Files likely touched:**
- `mod/statusline/config-rows.ts`
- `mod/register.ts`
- `mod/statusline/__tests__/config-rows.test.ts`
- `scripts/statusline/screen/plans/config.json`

**Scope:** S

## Task 18: The pull request number

**Description:** Write R7: the read of `git ls-remote origin 'refs/pull/*/head' 'refs/pull/*/merge'` with `$.process.run`, the match against the commit of the remote branch, the open rule, and the reads at the start, at a branch change and each 5 minutes, while `statuslinePullRequest` is `on`.

**Acceptance criteria:**
- [x] With made-up `ls-remote` output, the number shows only for an open pull request whose `head` is the remote branch commit.
- [x] A host that is not GitHub, a failed read or the switch `off` shows no number and runs no read.

**Verification:**
- [x] `bun test mod/statusline`.

**Files likely touched:**
- `mod/statusline/pull-request.ts`
- `mod/statusline/api.ts`
- `mod/statusline/__tests__/pull-request.test.ts`

**Scope:** S

## Task 19: The session-end message

**Description:** Write R8: the check in `turn.step` and `session.measure`, the note with the text of DEC-146 through `$.session.append` with no name, the flag with `lasts: "transcript"`, and its clear at `session.compact`.

**Acceptance criteria:**
- [x] With a stand-in API, the note goes one time at critical, again after a compaction, never with either switch `off`, and also in screen reader mode.
- [x] The text equals DEC-146 with `{used}` and `{window}` filled.

**Verification:**
- [x] `bun test mod/statusline`; `bun run validate` lists `$.session.append`.

**Files likely touched:**
- `mod/statusline/session-end.ts`
- `mod/register.ts`
- `mod/statusline/__tests__/session-end.test.ts`

**Scope:** S

## Checkpoint 20: The pills without the account data
- [x] All tests pass, `bun run check`, `bun run validate` and the CI screen test pass. On df5e4a14: 1895 tests, 0 fail; validate accepted with one approved warning; CI screen test https://github.com/acmelabs-15/brain/actions/runs/46841780279 success.
- [x] Peter looks at the pills in Ghostty in fullscreen rendering and in the classic renderer, in a test window with the built font and no `statusLine` command (DEC-126, DEC-161). Peter: "Looks right" for both renderers on 2026-12-02, with the launcher in ~/Dev/ACMElabs/brain-statusline-scratch/session-5/checkpoint-20/ (`--dry`).
- [x] With Peter's approval at that time: the session-end message with a real model (DEC-144). RES-298: the first text (DEC-146) failed, because the note gave no limit. DEC-177 replaced the text (built in e3db1d96). RES-300: with the critical limit at 30,000, the second run passed on 2026-12-02: the note went at 36,855 tokens, request 4 carried it, and the model told the user that it ends the session and why, then gave the start prompt last. Weak point: the notice came after the answer line, not as the first sentence.
- [x] Review with Peter before the account data.

## Task 21: The shared account file, the rates and the age limits

**Description:** Write R6.3, R6.5 and R6.6 as plain functions and their API adapter: the file `statusline-account.json` in the data folder of the plugin, the write with `ifVersion`, the 30-minute and 5-minute rates, the 1-hour wait after a 429, and the 2-hour and 9-hour age limits.

**Acceptance criteria:**
- [x] With a stand-in clock and file, 4 sessions of one config folder ask the usage address at most one time in 30 minutes and the credits address at most one time in 5 minutes, and wait 1 hour after a 429.
- [x] An absent, empty, part-written or unreadable file reads as empty.

**Verification:**
- [x] `bun test mod/statusline`.

**Files likely touched:**
- `mod/statusline/account-file.ts`
- `mod/statusline/api.ts`
- `mod/statusline/__tests__/account-file.test.ts`

**Scope:** M

## Task 22: The requests to the two addresses and the model match

**Description:** Write R6.1, R6.2 and R6.4: the gates (the two switches, a `bearer` handle, no `CLAUDE_CODE_DISABLE_NONESSENTIAL_TRAFFIC`), the organization id from `.claude.json`, no credits request while a token variable is set, the two requests, the parse of the two answers with a made-up answer of the structure of RES-294 (DEC-171), the credits figures as the job computes them, and the model match.

**Note from task 21:** the account file keeps any `figures` object today. Make the figures a concrete type and check it on read, so that the file can hold no token, handle or id (R6.5). The file interface for this task is in `mod/statusline/account-file.ts` and `api.ts`.

**Acceptance criteria:**
- [x] The model match finds `Fable` for `claude-fable-5-2`, prefers a text `scope.model.id`, and falls back to the limit for all models.
- [x] No request goes out when a gate fails; no request sends the client name of Claude Code.

**Verification:**
- [x] `bun test mod/statusline`; `bun run validate` lists `$.session.authorize` and `$.http.fetch`.

**Files likely touched:**
- `mod/statusline/account.ts`
- `mod/statusline/api.ts`
- `mod/statusline/__tests__/account.test.ts`
- `mod/statusline/__tests__/fixtures/usage-answer.json`
- `mod/statusline/__tests__/fixtures/credits-answer.json`

**Scope:** M

## Task 23: The account data in the pills

**Description:** Feed the account data into the pills: the usage pills in fast mode, the progress icon of the model pill, the usage credits pill, and the rules of DEC-157 with no account data and with old data. Extend the default look cases of task 14 with account data.

**Acceptance criteria:**
- [x] Each case of the table of DEC-157 gives its look; a person with no login gets no usage credits pill.
- [x] The default look test passes with the account cases.

**Verification:**
- [x] `bun test mod/statusline`.

**Files likely touched:**
- `mod/statusline/pills-right.ts`
- `mod/statusline/pills-left.ts`
- `mod/statusline/api.ts`
- `mod/statusline/__tests__/account-pills.test.ts`

**Scope:** M

## Task 24: The login tests of RES-284, each with Peter's approval

**Description:** Ask Peter for each test at this time, one question each: the end time of the login token for one day; a session that stays open past a renewal; the handle with a custom base URL. Run each approved test with the method of RES-294 and write one RES record. A declined test is named in the record as not run; the rules of R6 hold without it.

**Acceptance criteria:**
- [x] Each test has Peter's answer and, when approved, its result in the RES record.
- [x] A result that changes a constant of DEC-156 or DEC-157 goes to Peter as a decision.

**Verification:**
- [x] `brain check` passes for the record.

**Files likely touched:**
- `docs/research/RES-NNN-statusline-login-tests.md`

**Scope:** S

## Checkpoint 25: The account data
- [x] All tests pass, `bun run check`, `bun run validate` and the CI screen test pass.
- [x] With Peter's approval at that time: one session on his login with the account data, and one run in fast mode for the fast segment and the usage pills (R14).
- [x] Peter looks at the full statusline in Ghostty, with the fixed cuts, the warning colors and the effort `medium` of tasks 39 to 41.
- [x] Review with Peter before the setup.

**Result (RES-305):** the run in fast mode started in fast mode and drew the fast segment, but the API refused fast mode for the account (no usage credits), so no answer came. Peter then changed the account, and run 3 passed the test: after an answer in fast mode the usage pill and the progress icon show the account data of the shared file.

## Task 26: The setup scripts for the platform, the Nerd Font and the font install

**Description:** Write the Bun scripts of R11.2, R11.5 and R11.6: the checks of the host, the Claude Code version and the platform; the search for Google Sans Code Nerd Font 3.5.0 or newer on macOS and Linux; the download of 3.5.1 with the SHA-256 check and the system `tar`; the font install, `fc-cache` on Linux, and the wait until Core Text or `fc-match` finds `Brain`.

**Acceptance criteria:**
- [x] Each script has a dry mode that writes nothing, and tests with a throwaway home folder.
- [x] The Linux path passes in CI on Ubuntu (DEC-173).

**Verification:**
- [x] `bun test scripts/statusline/setup`; one CI run.

**Files likely touched:**
- `scripts/statusline/setup/checks.ts`
- `scripts/statusline/setup/nerd-font.ts`
- `scripts/statusline/setup/install-font.ts`
- `scripts/statusline/setup/__tests__/nerd-font.test.ts`
- `scripts/statusline/setup/__tests__/install-font.test.ts`

**Scope:** M

## Task 27: The terminal config for Ghostty, kitty and iTerm2

**Description:** Write the config writers of R11.7 for Ghostty and kitty (the map lines for U+16A0-U+16DF, U+E0D6-U+E0D7 and U+100000-U+10FFFF), with a copy of the old file and the removal of the lines of "Statusline Bar 18". Find and write the way to set the Special Exceptions of an iTerm2 profile.

**Acceptance criteria:**
- [x] A test writes each config into a throwaway file twice and gets the same file; the old lines are gone.
- [x] The iTerm2 way is named with its source, and tested on a throwaway profile file.

**Verification:**
- [x] `bun test scripts/statusline/setup`.

**Files likely touched:**
- `scripts/statusline/setup/terminals.ts`
- `scripts/statusline/setup/iterm2.ts`
- `scripts/statusline/setup/__tests__/terminals.test.ts`

**Scope:** M

## Task 28: The settings: the switch and the old `statusLine` command

**Description:** Write R11.3 and R11.8 as a Bun script: read the `statusLine` entry and its scope; move it to `brain-statusline-previous.json` in the config folder; move it back; set only `options.statusline` of `pluginConfigs["brain@acmelabs"]` to `on` or `off` (DEC-153).

**Acceptance criteria:**
- [x] A test with a throwaway config folder moves an entry out and back, and the settings file is equal to the start.
- [x] A command from managed settings is reported and not moved.

**Verification:**
- [x] `bun test scripts/statusline/setup`.

**Files likely touched:**
- `scripts/statusline/setup/settings.ts`
- `scripts/statusline/setup/__tests__/settings.test.ts`

**Scope:** S

## Task 29: `STATUSLINE.md` and the changes of setup-brain

**Description:** Follow `docs/maintainers/changes.md`. Load skill-creator and writing-for-agents. Write `skills/setup-brain/STATUSLINE.md` with the branches of R11.1 and the steps of R11, each question through ask-user-question. Add the pointer and the description words of R11.11 to `skills/setup-brain/SKILL.md`, and the final report note of R11.10. Use the result of checkpoint 9 for the reload or restart step (DEC-158). Compare the old and the new skill bundle with the evaluation loop of skill-creator.

**Acceptance criteria:**
- [x] The evaluation shows that "set up the statusline" and "turn my old statusline on again" reach setup-brain and its reference file, and that a repo setup does not read it.
- [x] Each write outside the repo is behind one question.

**Verification:**
- [x] The evaluation report; `bun run check`; `bun run validate`.

**Files likely touched:**
- `skills/setup-brain/STATUSLINE.md`
- `skills/setup-brain/SKILL.md`
- `evals/` (the cases for the statusline branches)

**Scope:** M

## Checkpoint 30: The setup and Peter's switch, in Ghostty and iTerm2
- [x] `bun run check` and `bun run validate` pass on the merged head. The run of the last merged task counts while the tree is the same (DEC-210).
- **Changed by DEC-214 on 2026-12-03:** the setup runs in a throwaway project before the release, on the plugin of the branch with the name `brain@acmelabs`. The config folder of Claude Code, a copy of Peter's `statusLine` command and a copy of his Ghostty config are throwaway; the font file `Brain.ttf` and one new iTerm2 profile are real. Peter's own switch comes with the release (checkpoint 38), so his script and job stay until then.
- **Changed by DEC-215, DEC-216 and DEC-217 on 2026-12-03:** the plugin is installed in the throwaway project with `--scope project`. Peter runs `/setup-brain` there and answers its questions: the offer, the question for his own statusline, the terminal question.
- [x] Before the setup, with the switch `on` in `.claude/settings.json` of the project by hand, a session there shows no pill and the line that names `/setup-brain`.
- [x] The setup writes the switch into `.claude/settings.json` of the project and changes no user setting. Its last message lists each file that changed. The copy of Peter's `statusLine` command stays in the throwaway user settings.
- [x] In a new session in that project the Brain statusline shows, over his command. In a session in another throwaway project his own statusline shows.
- [x] Peter looks at the pills and at the new dialog in Ghostty and in iTerm2, after the setup and after a restart (DEC-148, DEC-158). In iTerm2 he also checks the dividers U+E0D6 and U+E0D7: the statusline profile of task 27 keeps the parent's "Use built-in Powerline glyphs", and iTerm2 draws those codes itself when it is on.
- [x] After his look in iTerm2, the line "A person has not yet checked the look of the pills in iTerm2" goes from `docs/statusline.md` (task 35).
- **At the close on 2026-12-03:** Peter did not look at two cases himself. The session with the switch `on` and no font: the screen plan `gates-no-font` shows it, on the Mac and in CI. A second project with his own statusline: his own statusline showed in the test project, in a session with his real config, which has no Brain there. His look in iTerm2 found the boxes at the pill ends, which row 84 fixed; his second look there gave "It looks right".

## Task 31: The Apple Terminal test

**Description:** The first task of the Apple Terminal part (DEC-160, DEC-170, DEC-176). An agent runs the test of RES-287 part 5 with the files in `~/Dev/ACMElabs/brain-statusline-scratch/session-3/row59/test/`: AppleScript opens one window for each profile and runs `show.sh`, `screencapture` saves each window, and the agent judges each look from the screenshots into one RES record. If the test fails, Peter decides again.

**Acceptance criteria:**
- [x] The RES record holds the result for each look of profiles A to D, with its screenshot, and the cleanup is done.

**Verification:**
- [x] `brain check` passes for the record.

**Files likely touched:**
- `docs/research/RES-NNN-apple-terminal-test.md`

**Scope:** S

## Task 32: The full font `Brain Mono`

**Description:** Add the second output of R10.5: the letters of Google Sans Code Nerd Font Mono with each shape and copy of `Brain`, the pill caps U+E0B4 and U+E0B6 and the spacer U+2800, with the line spacing that task 31 found. Note from task 07: the writer in `tables.ts` sets the Unicode ranges of the `OS/2` table as a constant for `Brain`; `Brain Mono` needs them from its own codes.

**Note from task 31 (RES-296):** profile D passes: the full font with line spacing 0.8333 at size 16. Profile B (line spacing 1) fails: the fill stands 4 pixels above the round ends. In D a faint line of 1 pixel stays on the right side of each divider, because Apple Terminal draws a cell 10 pixels wide and the divider glyph is 9.6 pixels wide; let the divider glyphs U+E0D6 and U+E0D7 reach a little past the cell edge, as U+E0B6 does, and check it in a new screenshot run as in task 31.

**Acceptance criteria:**
- [x] The build makes `Brain Mono`, and Core Text loads it.
- [x] Each code of `Brain` is in `Brain Mono` with the same outline.

**Verification:**
- [x] `bun test scripts/statusline/font`.

**Files likely touched:**
- `scripts/statusline/font/full-font.ts`
- `scripts/statusline/font/build.ts`
- `scripts/statusline/font/__tests__/full-font.test.ts`

**Scope:** M

## Task 33: The setup for Apple Terminal

**Dropped by DEC-210 on 2026-12-03.** Apple Terminal is not supported. The task was built and merged; task 74 takes it out again (DEC-211).

**Description:** Choose, from the result of task 31, the way to set the font of a profile (a new profile or the person's profile; `defaults` while Terminal is closed, or AppleScript). Add it to the setup with the question of DEC-149, the check of "Unicode East Asian Ambiguous characters are wide", and the gate of macOS 26.

**Acceptance criteria:**
- [x] The chosen way is written in `STATUSLINE.md` with its reason, and a test sets a throwaway profile.
- [x] The setup does not offer Apple Terminal before macOS 26, and stops for a profile with the East Asian setting on.

**Verification:**
- [x] `bun test scripts/statusline/setup`.

**Files likely touched:**
- `scripts/statusline/setup/apple-terminal.ts`
- `scripts/statusline/setup/__tests__/apple-terminal.test.ts`
- `skills/setup-brain/STATUSLINE.md`

**Scope:** M

## Checkpoint 34: Apple Terminal

**Dropped by DEC-210 on 2026-12-03.** No look in Apple Terminal.

- [ ] All tests pass, `bun run check` passes.
- [ ] Peter starts a Claude Code session in Apple Terminal after the setup and looks at the pills: the colors and the characters pass unchanged (DEC-160).

## Task 35: The user docs, the README and the Changeset

**Description:** Finish `docs/statusline.md` by R12.4: the two minimum versions, the account data requests, the known limits, the font need and the move from a `statusLine` command. Add a short README part that points to it, and a Changeset.

**Acceptance criteria:**
- [x] Each item of R12.4 is in the doc, in ASD-STE100 and the glossary's words.
- [x] The Changeset names the statusline feature.

**Verification:**
- [x] `bun run check`.

**Files likely touched:**
- `docs/statusline.md`
- `README.md`
- `.changeset/statusline-mod.md`

**Scope:** S

## Task 36: The tests for a Team or Enterprise seat and a Console API key

**Description:** Ask Peter if a person with a Team or Enterprise seat or a valid Console API key is available for the tests of RES-284. With his approval, run them with the method of RES-284 and write the result to a RES record. Without them, `docs/statusline.md` marks the two cases as not tested.

**Acceptance criteria:**
- [x] Each case has a result or a "not tested" line in the docs.

**Verification:**
- [x] `brain check`; `bun run check`.

**Files likely touched:**
- `docs/research/RES-NNN-team-seat-and-api-key.md`
- `docs/statusline.md`

**Scope:** S

## Task 37: The full checks, the review and the cleanup of DEC-171

**Note from task 35:** `docs/install/claude-code.md` does not name the minimum version 2.1.271 of the plugin (DEC-147); add one line there.

**Note from DEC-210 and DEC-211 (2026-12-03):** this task is "not excessive". Peter decides at its start if one reviewer reads the final change, or none; fix only a required finding or a real defect. Task 74 removes Apple Terminal, `Brain Mono`, kitty, the Linux setup code and the evaluation workflow, so each note below that names one of them is gone with it: the points (6), (7), (18) and (21) of the review of R16, and the note from task 29 on the evaluation sandbox.

**Description:** Run `bun run check`, `bun run validate` and the screen test on 2.1.334 and the newest version. Run code-review-and-quality on the branch and fix the findings. Delete the raw usage answer of RES-294 from the scratch folder, as DEC-171 says, with Peter's yes.

**Note from tasks 11 and 12:** `pills-left.ts` and `pills-right.ts` each have small helpers for a switch, a label and an icon (`pickValue`, `labelValue`); move them into one shared file.

**Notes from the review of R16 (tasks 57 to 68 and 33):** the five reports are `W67-<axis>.md` in the build results folder, and `W67-merged-list.md` has the verdict and the fix round: six required findings and one wrong bullet of the docs, each closed in the fix round. The suggestions that are not done: (1) the `Welcome` note can land after a newer `turn.step` and win as the newer note; take an order number at the draw and compare it at the write (`session-read.ts`); (2) a `config.set` of the `model` row starts the session read, and R16.3 names only `fast`: add it to R16.3 or remove it; (3) a lost answer of the account data is silent, because `ask` ignores the `false` of `recordOutcome` (`store.ts`): write one debug line; (4) with `unchanged` from `write`, the setup skill runs no `open`, also when the person deleted the profile: let `profiles` report whether the statusline profile exists; (5) three absent tests: the error guard `afterPass`, the one call site of `$.ui.invalidate`, and the last miss of `changeStored` and of `claimAsk`; (6) `apple-terminal.ts` and `install-font.ts` start `osascript` from `PATH`: use `/usr/bin/osascript`; (7) an empty `--data-dir` of `apple-terminal.ts` resolves to the current folder: refuse it; (8) one `startOneRead(one, read, host)` for "one read at a time" and for the gate check of the four read starts; (9) an absent host value has no closed gate: keep the gate result in the memory and treat "no gate read yet" as closed; (10) each key at the prompt waits for one `$.state.get`, also while the focus is off (against the agent's choice 79 for that case only): skip the read when the copy has no focus stop and no dialog; (11) a model with no `modelLabel` makes one more `$.session.usage` call at each session read; (12) the draw reads `statuslineSessionDirectoryCut` in a second round; (13) each account read reads the store value two times; (14) rename `AccountFileData`, `account-file.ts` and `kept-read.ts`, whose names are of things that are gone; (15) `version-gate.ts` and R1.2 give a reason that is out of date, the `$.fs.write` of the account file; (16) the row of `statuslineRepo` in `docs/statusline.md` leaves out the markers of a cherry-pick, a revert and a bisect, `mainRoot` and `savedHead`; (17) three nits: the word "job" in `account-pills.ts`, the name `sessionValueAtDirectory`, and the key `statuslineTick` in a comment of `types/index.d.ts`. From the fix round (`W67-fix-result.md`): (18) no evaluation case reaches the `write` command of the Apple Terminal setup, so no model run shows that the agent passes the index and no name: add one case with a history up to the yes to the font question and a profile name such as ``Pro $(id)``, whose grader fails when a command holds the name; (19) `STATUSLINE.md` still has paths in double quotes (`"<config file>"`, `"<terminal file>"`, `"<icons file>"`, `open "<file>"`), and a path with `$` or a backtick has the problem that the fix round closed for the profile name; (20) R16.15 says "three new files" and there are four with `session-events.ts`; R16.1 names the calls of a draw without `$.clock.after`, which R16.4 permits; (21) no test proves that Apple Terminal takes the name of a profile from the `name` key when the file name is another one: checkpoint 34 looks at it.

**Notes from task 65:** (1) A pull request read that fails writes a store entry with the number `null`, as a read that finds no pull request: `readPullRequest` gives `undefined` for the two. Each session of the working tree then shows no number for up to 5 minutes; before, a failed read took the number away in its own session only. Decide if a failed read writes no entry. (2) A session that does not read can show an old number for up to 10 minutes. (3) Two sessions that start a read in the same second each run `git ls-remote`; the entry has no claim. (4) The fifth miss of `changeStored` and its log line have no test. (5) `$.store` of the built mod ran in no real session before task 67.

**Notes from tasks 62 and 63:** (1) Three places have the rule "one read at a time, one more read after it": `startRead` of `session-read.ts`, the account read of `account-facts.ts`, and `startOneRead` of `kept-read.ts`; the first two can use `startOneRead`. (2) Three places take a state value into the writer's copy at `session.start`: `takeIntoCopy` and `takeCutIntoCopy` of `session-read.ts`, `startAccount`, and `startRepo`; one shared function in `atoms.ts` is the fix. (3) The file name `kept-read.ts` is from a read that is gone. (4) R16.2 writes `statuslineAccount: AccountPillFacts` in its code block; in the code the shape is `AccountValue`. (5) No real session ran for the `classic.FileChanged` hook with no flag (RES-307: "Not tested: either way in the built mod").

**Notes from task 60:** (1) The error guard `afterPass` of `session-read.ts`, for the three hooks that give the answer of `next(e)` (`config.set`, `session.load`, `session.compact`), has no test; the `try` blocks of the other hooks in `register.ts` and `api.ts` have none too. (2) No run shows that `$.session.model()` gives the new id when `next(e)` of a `config.set` for the `model` row resolves; RES-308 has that fact for the `fast` row only. (3) A session read that runs at `session.measure` or at `session.compact` can write an older figure after the write of the event; the next read corrects it.

**Note from row 87 (DEC-184):** the `mod/ui` tasks 43 to 45 do not cover this move. The helpers read the options of the pills, so they belong to the statusline, not to the shared components. Move them into `mod/statusline/values.ts`, which already holds `iconValue` and `numberValue` (SPEC-010, agent's choice 39).

**Notes from task 23:** (1) The credits amounts need usage figures that are not older than 9 hours, because `accountCredits` of task 22 takes the used amount from the usage answer; R6.6 gives the credits amounts 2 hours of their own. Check this against R6.6. (2) `account-file.ts` has no range check of a saved figure; the mod alone writes the file. (3) With a token variable set, a session saves the usage figures of that token in the shared file, and another session of the config folder shows them. (4) The definition of `statuslineAccountData` does not say that `off` hides saved account data at once.

**Notes from task 44:** (1) RES-303, part "SegmentControl", says that a disabled control has its outline in `#7f848e`; the golden states draw it in `#464a54`, and the build follows the golden states. Correct the line of RES-303. (2) The script that wrote the fixture `multi-select-4.21.json` is `T44-multi-fixture.ts` in the build results folder, not in the repo.

**Notes from task 48:** (1) A Claude Code version below 2.1.334 is not tested with the hooks `ui.key` and `command.run`. With the option `statusline` on, such a version can fail to load the mod, against R1.3 (nothing shows and no error). Check it with the versions of RES-295, or name it in the docs. (2) The review of tasks 43, 44, 46, 48 and 55 has not run; see the plan's part "Open questions".

**Note from task 55:** `keybinding.ts` reads a file as absent when the system refuses the read of its folder (`Bun.file(path).exists()` gives false; a probe with `sandbox-exec` showed it). Where such a file can be written, `bind` writes a new file over it, against the agent's choice 50. Fix: a path that exists and cannot be read stops the script. `T55-result.md`, part 9, has the probe.

**Notes from the review of tasks 42 and 54:** the five reports are `W30-<axis>.md` in the build results folder; the two defects are fixed (merge `a3e8ece0`). The suggestions that are not done: (1) `keybinding.ts` replaces a broken symlink with a regular file, and replaces a read-only file with no notice; (2) `jsonText`, `isObject`, the name of the copy, the copy before a removal and the config folder rule exist two times in `scripts/statusline/setup/`; (3) `focusText` in `focus-file.ts` copies the JSON layout of oxfmt in its own code, so an oxfmt update can break `format:check` or the check mode of the import; (4) the import does not stop at log text in a dialog row; (5) no repo test checks that the 656 glyph codes are inside the seven ranges of `STATUSLINE_RANGES`; (6) the word "mark" has three meanings in `focus-file.ts` and `import-focus.ts`, one test name of `keybinding.test.ts` says "written" for the result `unchanged`, and three comments are not exact (`W30-readability.md`).

**Note from task 52:** when `$.ui.open` does not place the pane (`isPlaced: false`, or a rejection), the mod writes one debug line, and the dialog stays open, takes each key and does not show, until Esc. The prototype does the same. The suggestion: close the dialog as Esc does when the open call fails; about 8 lines in `focus.ts` and `api.ts`, and one test (`T52-result.md`, question 3). Also from task 52: a reload of the mod while the pane is open leaves the pane open with no content, until its ✕ mark; and `docs/statusline.md` line 58 does not name the survey rule of the agent's choice 62.

**Notes from the review of the focus phase (tasks 43 to 53 and 55):** the five reports are `W56-<axis>.md` in the build results folder, and `W56-merged-list.md` has the verdict and the fix round. The suggestions that are not done: (1) the cache of the item edge pictures in `mod/ui/picture.ts` has no limit and grows by about 1.6 MB for each terminal width, only in the test dialog; (2) `platform` makes a second `$.session.info()` call each 5 s in `api.ts`; (3) the test dialog is the `default` case of three switches in `dialogs.ts`, so a new kind of dialog applies nothing with no type error; (4) the keys of a pill are in four places (`keptKeys`, `hintKeyAction`, `pillHints`, `dialogOf`); (5) `focus.ts` and `dialogs.ts` import types from each other; (6) the word "form" has five meanings, with one wrong comment at `mod/ui/dialog.ts:44`; (7) `paneAction` changes the state, and its comment does not say so; (8) "segment" and "chip" collide with glossary words and belong in the spec's part "Open Questions"; (9) the four nits of `W56-readability.md`, findings 5 to 8; (10) on Linux, `xdg-open` and `cursor` come from `PATH`: one line in `docs/statusline.md`. Also from RES-307: the docs of Claude Code say that a built-in guard stops hooks on `classic.*` on a machine with managed settings and on a Team or Enterprise login; the git watch of the statusline uses `classic.SessionStart` and `classic.FileChanged`. Check it with a login of that kind, or name it in the docs.

**Note from task 51:** `docs/statusline.md` does not name the rule of DEC-190 for the hint `f` (line 48) and for FAST MODE (line 79).

**Notes from task 40:** (1) A name made of characters with no cell (a lone middle or end part of a Hangul syllable, a run of combining marks) is not shortened by a cut, and a terminal can draw it wider than the measure. Decide after a screen test with such a name shows how Claude Code measures it. (2) `cellsOf` in `mod/statusline/cut.ts` is the mod's own table; no test compared it with a real session. A screen test case with a wide directory name can do that. (3) The ids of four golden cases (`left-cut-branch`, `left-hide-branch`, `left-cut-directory`, `left-hide-effort`) no longer say what the case shows; rename them at the next capture. (4) `pills-left.ts` keeps a private `pickValue` and `isOn` beside the ones of `values.ts`.

**Note from task 29:** in the `claude plugin eval` sandbox on macOS, `/usr/bin/git` (the Xcode shim) fails with `couldn't create cache file ... xcrun_db` and `xcode-select: Failed to locate 'git'`, so the case `setup/migrate-08` stops before its migration in most runs. Give the eval a usable git, or run these cases on the Ubuntu CI. The graders `overlap-ran` (migrate-08) and `reports-unchanged` (second-run) and the second-run scaffold failed before task 29 too; update them.

**Acceptance criteria:**
- [x] Each check passes; the review has no open finding of severity important.
- [x] `~/Dev/ACMElabs/brain-statusline-scratch/session-4/row77/out/live-raw.json` is deleted.

**Verification:**
- [x] The outputs of the checks and the review in the task result.

**Files likely touched:**
- the files that the review findings name

**Scope:** M

**At the close on 2026-12-03:** Peter chose no reviewer, so no review ran on the work since the review of R16. The sort of the notes above is `S37-result.md` in `session-8/build-results/` of the scratch folder: no defect. Each suggestion and each case with no test stays open there for a later version.

## Checkpoint 38: The release is ready
- [ ] Each row of this plan is resolved or superseded, and each Success Criterion of SPEC-010 that DEC-210 keeps has its evidence.
- [ ] Peter decides on the commit, the push and the release.
- [ ] After the release: Peter's own switch. The setup runs on the released plugin, with his real settings and his real Ghostty config (DEC-214). His script `~/.claude/statusline.ts` and its job are then not necessary.

## Task 39: The six cut options in the option table

**Description:** Add the six options of SPEC-010 R9.1 (DEC-178 to DEC-180) to the option table, each with its definition by R12.2, in the order of R9.3. Run the generator, so that `userConfig`, `OPTIONS.md` and the option part of `docs/statusline.md` hold them. Each new row is a detail row of `/config` (DEC-152).

**Acceptance criteria:**
- [x] The table has 85 options: 34 picks, 39 free texts and 12 numbers; the manifest test passes.
- [x] `/config` shows 5 statusline rows with `statuslineAllOptions` `off` and 85 with it `on`, in a stand-in test.
- [x] Each definition of a cut length names cells, the mark `…`, the least length 9 and the width cut.

**Verification:**
- [x] `bun test mod/statusline`; `bun run statusline:options -- --check`; `bun run validate`.

**Files likely touched:**
- `mod/statusline/options.ts`
- `.claude-plugin/plugin.json`
- `skills/setup-brain/statusline/OPTIONS.md`
- `docs/statusline.md`
- `mod/statusline/__tests__/config-rows.test.ts`

**Scope:** M

## Task 40: The fixed cut and the mark `…` in the pills and the layout

**Description:** Write R4.1 and the changed R4.4 as plain functions: the fixed cut of the directory name, the repo name and the branch name by their switches and lengths, with the length rules of agent's choices 25 and 26; the mark `…` for the width cut too; the 9-cell rule; no width cut for the repo name. Check the place of each group of DEC-181 with a test. Add the cut exceptions to the default look test of R13, each with its decision.

**Acceptance criteria:**
- [x] With the defaults, a name of 21 cells shows 19 cells and `…`; a name of 20 cells shows in full; with a switch `off` the name shows in full.
- [x] A length below 9, not finite, below 0 or not whole gives the value of agent's choice 25; a wide character is never split.
- [x] The width cut cuts the directory name and the branch name to 8 characters and `…`, never a name of 9 cells or fewer, and never the repo name.
- [x] In one row the right group ends at the right edge; in a second row it starts at the left edge.

**Verification:**
- [x] `bun test mod/statusline`, the default look test included.

**Files likely touched:**
- `mod/statusline/cut.ts`
- `mod/statusline/layout.ts`
- `mod/statusline/pills-left.ts`
- `mod/statusline/__tests__/cut.test.ts`
- `mod/statusline/__tests__/layout.test.ts`

**Scope:** M

## Task 41: The colors of the level warning and the effort `medium`

**Description:** Write R3.6: the fill `#f58130`, the text and used progress `#fff1e6` and the free progress `#b85f22` of the level warning (DEC-182). Write the last step of the effort chain of R2.3: `medium` when no other source gives a level (DEC-187). Add both exceptions to the default look test of R13.

**Acceptance criteria:**
- [x] Each pill with a level draws the new warning colors; good and critical do not change.
- [x] Before the first turn, with no Welcome text and no saved level, the model pill shows `medium`.
- [x] The default look test passes, with each new exception named with its decision.

**Verification:**
- [x] `bun test mod/statusline`.

**Files likely touched:**
- `mod/statusline/pill.ts`
- `mod/statusline/effort.ts`
- `mod/statusline/__tests__/effort.test.ts`
- `mod/statusline/__tests__/default-look.test.ts`

**Scope:** S

## Task 42: The focus reference in the repo: the import and the golden data

**Description:** Write the import tool of R15.11 in `scripts/statusline/golden/` and run it on Peter's machine. It reads the 174 states of `~/Dev/ACMElabs/brain-statusline-scratch/session-5/row89/final/golden/` and writes only the mod's rows, the key sequence, the inputs and the picture commands as runs of equal cells. It removes the prototype's log text and marks the cells of Claude Code as not compared. It writes one SHA-256 for each glyph code of the font golden, and copies the four corner pictures. It writes the SHA-256 of each source file, so that a later run shows a change of the frozen folder. Add a loader and a stand-in that later tasks use for the replay. The frozen folder does not change.

**Acceptance criteria:**
- [x] The repo holds 174 states, the glyph hashes of the 19 drawn sets (656 codes) and 4 pictures; no row of Claude Code itself and no path of Peter's home folder.
- [x] A second run writes the same files. The size of the data is in the task result, and a size above 5 MB goes to Peter.
- [x] The loader reads each state back into full rows of cells, and a test compares 3 states with the source files cell by cell.

**Verification:**
- [x] `bun test scripts/statusline/golden`; the output of the import run in the task result.

**Files likely touched:**
- `scripts/statusline/golden/import-focus.ts`
- `scripts/statusline/golden/focus-file.ts`
- `scripts/statusline/golden/__tests__/import-focus.test.ts`
- `mod/statusline/__tests__/golden-focus/` (the data)
- `package.json`

**Scope:** M

## Task 43: `mod/ui`: the glyph codes, the labels and `Hints`

**Description:** Start the shared folder of DEC-184 with the glyph code table of R15.9, the label in small capitals, and the `Hints` component with its fixed table of known hints, their keys, words and order (RES-303, "Hints"). A caller lists the hints to show. Test at seam 2 against the hint rows and labels of the golden states of task 42.

**Acceptance criteria:**
- [x] `Hints` draws the four hint rows of RES-303 (two pill rows, two dialog rows) with the same cells as the golden states.
- [x] A label draws "MODEL", "EFFORT" and "FAST MODE" with the same cells as the golden states.
- [x] No file in `mod/ui/` calls the mods API.

**Verification:**
- [x] `bun test mod/ui`; `bun run typecheck`.

**Files likely touched:**
- `mod/ui/glyphs.ts`
- `mod/ui/hints.ts`
- `mod/ui/label.ts`
- `mod/ui/__tests__/hints.test.ts`
- `mod/ui/__tests__/label.test.ts`

**Scope:** M

## Task 44: `mod/ui`: `SegmentControl` and `Select`

**Description:** Write `SegmentControl` and both forms of `Select` of R15.8 at seam 2 (Peter, 2026-12-02: "Build both now"): the outline, the chosen value, the focus outline, the disabled look, the wrap-around, the items with a title, a description or both, and the spaces of 40 px and 58 px, from RES-303 ("SegmentControl", "Select"). The multi form takes its look and keys from version 4.21 (the "Directory pill" dialog of runs h92 and h93) and from `optionCells` and `optionRowPicture` of the frozen `proto.tsx` (lines 1222 to 1357): the white cursor outline that Up and Down move, Space that turns the pink on or off, and the pictures of the chosen item with the cursor within 1,500,000 bytes.

**Acceptance criteria:**
- [x] Each control of the Model dialog and the single select of the Directory dialog draw the same cells as the golden states, in each form with and without blank rows.
- [x] Left and Right go round; a disabled control draws in `#7f848e` with the chip `#393d46`.
- [x] No golden state has a multi select, so tests at seam 2 check the multi form against R15.8: the cursor outline glyphs U+1010C4 to U+1010CD with U+101096 and U+101097 in `#ffffff`; the chosen item with the cursor as two pictures with a 3 px white line and a radius of 22.4 px; white side lines only above the budget; Space, Up and Down; and the hint row `↑/↓` move, `space` select, `enter` apply, `esc` close. A test also compares the multi rows with the cells of `row89/out/h93-15-160x60-show-look1.cells.json` and `h93-16-160x60-show-down-space.cells.json` where the 4.21 look still holds, and names each difference that the 5.0 rules make.

**Verification:**
- [x] `bun test mod/ui`.

**Files likely touched:**
- `mod/ui/segment-control.ts`
- `mod/ui/select.ts`
- `mod/ui/__tests__/segment-control.test.ts`
- `mod/ui/__tests__/select.test.ts`

**Scope:** M. With the multi form the task is near L; split the multi form into its own task if it does not fit one session.

## Task 45: `mod/ui`: `Dialog` and the corner pictures

**Notes from tasks 43 and 44:** `T44-result.md` in the build results folder has the part "The interface, for tasks 45, 50 and 51": `segmentControlRows` and `SegmentControl`, `selectRows` and `Select`, the key functions `valueAfter`, `itemAfter` and `toggled`, the prop `oneRow` for a band of 15 rows, and what `mod/ui/cells.ts` now has (`bold`, `picture`, the element `Image`, `columnTree`, `safeBlanks`). `Dialog` uses `Image` for the four corner pictures; their pixel hashes are in `mod/statusline/__tests__/golden-focus/pictures/index.json`. `Hints` has the hint `select` for the multi form.

**Description:** Write `Dialog` of R15.8: the panel with its outline and fill, the four corner pictures, the 1.5x title, the description, the 69 px spaces, the hint row, and the forms that fit the band, roomiest first (RES-303, "Dialog"). It takes `title`, `description`, `hints` and its children.

**Acceptance criteria:**
- [x] The two dialogs, built from the components with the inputs of the golden states, draw the same cells and pictures at 210 by 60 and 160 by 44, in fullscreen rendering and in the classic renderer.
- [x] The four corner pictures equal the pictures of task 42 byte for byte, and a tree never holds more than 2,097,152 bytes of `Image` source.

**Verification:**
- [x] `bun test mod/ui`.

**Files likely touched:**
- `mod/ui/dialog.ts`
- `mod/ui/picture.ts`
- `mod/ui/__tests__/dialog.test.ts`
- `mod/ui/__tests__/picture.test.ts`

**Scope:** M

## Task 46: The font build: the shape sets of the reference

**Description:** Add to the build of `Brain` the glyph sets of R15.9 that the build draws from its own geometry: the segment outline, the chip, the selected and unselected item boxes, the panel edges, the key ends and the mid dot, at the codes and measures of RES-303 ("Every value the font defines"). `Brain Mono` gets them through R10.5. The copy code check of R5.3 covers the new codes. Compare each glyph with the hashes of task 42, and the code table with `mod/ui/glyphs.ts`.

**Acceptance criteria:**
- [x] Each glyph of these sets has the hash of the glyph of the frozen font at the same code.
- [x] No icon copy gets a code of these sets, and `Brain Mono` holds each of them.
- [x] The build still takes less than 5 seconds.

**Verification:**
- [x] `bun test scripts/statusline/font`; in the scratch folder, `bun final/check-font.ts <built font>` for the codes of these sets.

**Files likely touched:**
- `scripts/statusline/font/ui-glyphs.ts`
- `scripts/statusline/font/build.ts`
- `scripts/statusline/font/__tests__/ui-glyphs.test.ts`
- `scripts/statusline/font/__tests__/fixtures/ui-glyph-hashes.json`

**Scope:** M

## Task 47: The font build: the letter sets of the reference

**Notes from task 46:** `T46-result.md` in the build results folder has the split of the 19 glyph sets: task 46 built the 9 shape sets (56 codes), and task 47 builds the letter sets (600 codes). Add the codes of the letter sets to `uiGlyphCodes()` of `scripts/statusline/font/ui-glyphs.ts`, so that the copy code check holds them. The counts in `full-font.test.ts` grow by 600. After task 47, `bun final/check-font.ts <built font>` in the scratch folder must count 167 differences, each a code of a set that version 5.0 does not draw.

**Description:** Add the glyph sets of R15.9 that the build cuts from the letters of the terminal style: the 1.5x titles "Model" and "Directory", the labels, the key letters, the arrow keys, the hint words, the raised description and their low forms (RES-303). The cut of a title keeps the direction of the contours. Test with Google Sans Code Nerd Font Mono SemiBold 3.5.1 where it is installed (agent's choice 38).

**Acceptance criteria:**
- [x] With the SemiBold source of 3.5.1, each glyph of these sets has the hash of the glyph of the frozen font; the 656 codes of R15.9 are all in `Brain`.
- [x] The tests skip with a message where the source file is not installed, as the build tests do.

**Verification:**
- [x] `bun test scripts/statusline/font`; `bun final/check-font.ts <built font>` gives no difference for the 656 codes.

**Files likely touched:**
- `scripts/statusline/font/ui-glyphs.ts`
- `scripts/statusline/font/__tests__/ui-glyphs.test.ts`

**Scope:** M

## Task 48: The focus: the command, the focus stops, the keys and the dim pills

**Description:** Write R15.1 to R15.3: the command `statusline-focus`, the `ui.key` hook, the two focus stops with Left and Right, Esc and the other keys that end the focus, and the dim pills. The focus state is plain logic in `focus.ts`; only `api.ts` and `register.ts` call the mods API. Run `bun run validate` first and report a new warning (see the risks of the plan).

**Acceptance criteria:**
- [x] With the stand-in, the golden states `focus-directory`, `focus-model` and `focus-esc-idle` draw the same pill rows, with the dim pills.
- [x] Esc and each other key end the focus; a key other than the focus keys goes on to the prompt.
- [x] The command does nothing while the mod does not draw (R1.2).

**Verification:**
- [x] `bun test mod/statusline`; `bun run validate`.

**Files likely touched:**
- `mod/statusline/focus.ts`
- `mod/statusline/api.ts`
- `mod/statusline/draw.ts`
- `mod/register.ts`
- `mod/statusline/__tests__/focus.test.ts`

**Scope:** M

## Task 49: The pill hints and the keys `c`, `t` and `f`

**Notes from tasks 42, 43 and 48:** (1) Task 49 declares the action call type of the mod with its first action (`c`) and types `scripts/statusline/golden/focus-stand-in.ts` against it, as `DrawCalls` and `draw-stand-in.ts` do; the stand-in's `process.run(argv)` takes one argument, and `api.ts` passes two. (2) `T43-result.md` has the interface of `Hints` (`hintCells`, `HintName`); a caller lists the hints, and the table gives the order. (3) `T48-result.md` has the focus state of `focus.ts` (`focusKey`, `focusRows`). (4) The prototype takes Ctrl+F as `f` and Ctrl+T as `t`, and the build does the same (DEC-185); Peter can look at it at checkpoint 56.

**Note (DEC-190, 2026-12-02):** this task also builds the rule of SPEC-010 R15.7 "When the account cannot run fast mode": the hint `f` does not show, and the key `f` does nothing, while the account cannot run fast mode. The condition is one plain function on the account facts (the agent's choice 54), with one test for each of the three cases and one for no account data.

**Description:** Write R15.4 and the pill keys of R15.6 and R15.7: the hint row through `Hints`, the hint conditions (agent's choice 31 for `t`), the rows for each `maxRows`, `c` with `$.ui.copy`, `t` with a `$.state` value of the session (agent's choice 42, declared in `types/index.d.ts`), and `f` with `$.config.set`. The actions are plain data that `api.ts` runs.

**Acceptance criteria:**
- [x] The golden states of the pill hints draw the same rows at each size and in both renderers, with the three cut switches `off` (R15.11).
- [x] `t` cuts a long name and shows it in full again, and its hint shows only while the name is longer than its cut length; `f` shows only where it can act.
- [x] With `maxRows` from 0 to 5 the rows follow R15.4.

**Verification:**
- [x] `bun test mod/statusline`.

**Files likely touched:**
- `mod/statusline/focus.ts`
- `mod/statusline/api.ts`
- `types/index.d.ts`
- `mod/statusline/__tests__/focus-hints.test.ts`

**Scope:** M

## Task 50: The Directory dialog and its actions

**Notes from task 45:** `T45-result.md` in the build results folder has the part "The interface, for tasks 50, 51 and 52": the props of `Dialog`, `dialogLayout` with its form and `fits`, the children as data (`DialogSelect`, `DialogSegmentControl`, `DialogSideBySide`), the table of the forms for each `maxRows`, and the test helpers `dialogCellsOf` and `goldenDialogCells`. `dialog.test.ts` builds the two dialogs of the golden states (`directoryDialog`, `modelDialog`).

**Notes from task 49:** (1) `T49-result.md` has the part "The interface, for tasks 50 to 53": the type `Action` and `ActionCalls` of `mod/statusline/actions.ts`, `runAction`, how `api.ts` runs an action, how to add a call (`process.run` takes one argument in `ActionCalls`), how the stand-in records a call, and the focus state with `FocusFacts`. (2) `focusRows` has no input for an open dialog; this task adds that case: while a dialog is open, the hint row does not show (R15.4). (3) This task also builds the agent's choice 61 of the spec: the keys act on the focus stop that the draw shows as focused. One helper that `focusKey` and `focusRows` share, and one test: with `statuslineDirectory` `off`, the model pill has the focus for the draw and for the keys.

**Description:** Write R15.5 and R15.6: Enter on the directory pill opens the dialog in the band with an `AbovePrompt` hook; Up and Down move the chosen item; Enter applies with no confirmation and gives the keys back to the prompt; Esc goes back to the pill. The actions are plain data for macOS and Linux (agent's choice 32), and a failed action writes one debug line (agent's choice 33).

**Acceptance criteria:**
- [x] The golden states of the Directory dialog draw the same cells and pictures, and Enter records the call of RES-303's table for each item.
- [x] On a stand-in Linux platform each item records the Linux call.
- [x] With `BRAIN_STATUSLINE_TEST_DIALOG=1`, `g` on the focused directory pill opens the test dialog of the multi select (agent's choice 44); no action runs. Without the variable there is no `g` key and no `g` hint.

**Verification:**
- [x] `bun test mod/statusline`; `bun run validate`.

**Files likely touched:**
- `mod/statusline/dialogs.ts`
- `mod/statusline/api.ts`
- `mod/register.ts`
- `mod/statusline/__tests__/dialogs.test.ts`

**Scope:** M

## Task 51: The Model dialog and its actions

**Note (DEC-190, 2026-12-02):** this task also builds the rule of SPEC-010 R15.7 "When the account cannot run fast mode": the FAST MODE control is disabled, and no fast mode call goes, while the account cannot run fast mode. The condition is one plain function on the account facts (the agent's choice 54), with one test for each of the three cases and one for no account data. Task 49 wrote that function and its four tests: `accountCanRunFastMode` and `isHaiku` in `mod/statusline/fast-mode.ts`. The draw keeps its answer in `drawState.focus.facts.accountCanRunFastMode`, with `fastRow` and `modelId`. This task uses the function and writes no second test of the rule.

**Notes from task 50:** `T50-result.md` in the build results folder has the part "The interface, for tasks 51, 52 and 53", with the list "What task 51 adds for the Model dialog": a member `kind: "model"` of `DialogState`, a case in `dialogOf`, in `changedDialog`, in `appliedActions` and in `dialogContent` (write each as a `switch` now), the new facts in `FocusFacts`, the new actions (`command.run`, and `key: "model"` of `config.set`) in `Action`, `ActionCalls`, `failureOf`, `actionCalls` and both stand-ins, and the test helpers of `dialogs.test.ts` (`RUNS`, `Step`, `drawnAfter`, `reference`). `KeyResult.actions` is a list, and `api.ts` runs it in order.

**Description:** Write R15.7: the three segment controls, FAST MODE only with the `fast` row and disabled while Haiku is chosen, the session values chosen at open, and the calls of RES-303's table only for a changed value (agent's choice 34). `f` on the model pill uses the same fast mode call.

**Acceptance criteria:**
- [x] The golden states of the Model dialog, in the runs `main`, `nofast` and `haiku`, draw the same cells and pictures.
- [x] Enter records the calls in the order model, effort, fast mode, only for changed values, and no fast mode call while Haiku is chosen.

**Verification:**
- [x] `bun test mod/statusline`.

**Files likely touched:**
- `mod/statusline/dialogs.ts`
- `mod/statusline/api.ts`
- `mod/statusline/__tests__/dialogs.test.ts`

**Scope:** M

## Task 52: The collapse of the band and the pane

**Notes from task 50:** (1) `T50-result.md` has the part "The interface, for tasks 51, 52 and 53": `drawStatuslineBand` of `api.ts` is the `AbovePrompt` hook and reads no `isCollapsed` yet; `focusKey(state, "escape")` closes an open dialog as Esc does; `openDialog` in `focus.ts` is the one place where a dialog opens, so the pane needs a sign from there to `api.ts`, such as one more field of `KeyResult`; a pane draws with `dialogTree(drawState.focus, { columns: <bodyColumns>, maxRows: 40 }, elements)`. (2) This task also builds the agent's choice 62 of the spec: a survey that holds the band (`hasSurvey`) acts as a collapse. One condition beside `isCollapsed`, and one test.

**Description:** Write the collapse rule of R15.5 (DEC-183): a collapse of the band closes the dialog as Esc does, and while the band stays collapsed, Enter opens the dialog in a pane with `$.ui.open` (`focus`, `closeOnEscape`, `holdToasts`, `rows: 24`).

**Acceptance criteria:**
- [x] The golden states `band-collapsed`, `pane-fallback`, `pane-esc`, `band-expanded` and `band-dialog-again` draw the same cells, with the cells of Claude Code not compared.

**Verification:**
- [x] `bun test mod/statusline`.

**Files likely touched:**
- `mod/statusline/api.ts`
- `mod/statusline/dialogs.ts`
- `mod/statusline/__tests__/dialogs.test.ts`

**Scope:** S

## Task 53: The replay of the 174 golden states, and the focus plan of the screen test

**Notes from task 42:** `T42-result.md` in the build results folder has the part "For the later tasks": the loader `loadFocusState`, `pictureOf`, the stand-in `focusStandIn`, and the table of the site props (`columns`, `maxRows`, `bodyColumns`) of the three screens, which the replay holds as constants (agent's choice 53). A picture id changes with each run, so the replay compares the corner and the pixel hash of a picture, not its id. The bytes of a glyph hash for task 46 are in the part "Which bytes go into a glyph hash".

**Notes from tasks 49 and 50:** (1) The replay runs `for (const action of focusKey(state, key).actions ?? []) await runAction(standIn, action)`; `focusStandIn(...).run(argv)` records `{ call: "process.run", args: [argv] }`. (2) RES-303 has no call for `t` in its table: with the cut switches `off`, `t` gives the action `state.set` with the value `"on"`, and the replay takes it as the expected call of `longname-*-03-focus-directory-truncate`. (3) `focus.test.ts`, `focus-hints.test.ts` and `dialogs.test.ts` each have a copy of the reference session and the row helpers; the replay can share one.

**Notes from task 51:** `T51-result.md` has the part "The interface, for tasks 52 and 53". (1) `runAction` gives true when its call worked, and the replay must then call `noteActionDone(state.focus, action)`, as `api.ts` does; without it the states `main` 32, 34 and 37 differ (the dialog opens with `max` in EFFORT). `take(state, steps, recorder)` and `stepsOf(id)` of `dialogs.test.ts` are this loop and the steps of a golden state. (2) The table "The expected calls of the golden states of the Model dialog" gives the calls of each state of `main`, `nofast` and `haiku`. (3) `focusStandIn(...).runEffortCommand(level)` records `{ call: "command.run", args: [{ command: "effort", args: level }] }`.

**Notes from task 52:** `T52-result.md` has the part "The interface, for task 53". (1) The replay calls `noteBand(state.focus, band)` after each step, with the band of its stand-in, as `take` of `dialogs.test.ts` does. (2) In the golden runs the band stays collapsed from state 33 to the end: Ctrl+X Ctrl+A with a dialog in the band gives `isCollapsed: true`, and the second Ctrl+X Ctrl+A (state 36) changes nothing, so the dialog of state 37 is in the pane at each screen. `stepsOf` reads Ctrl+X Ctrl+A as the step `band-toggle`. (3) The table "The expected calls of the states `main` 33 to 39" has the `ui.open` and `ui.close` calls. (4) The table of the cells that are not compared: the background of the last cell of each pane row in fullscreen rendering, and rows 25 and 26 of the dialog in the inline pane of the classic renderer. (5) The command of the focus is no key: after `toggleFocus`, run the action of `paneAction`.

**Description:** Write the reference test of R15.11: one test that replays the key sequence of each of the 174 states and compares every cell, each picture and each recorded call. Add the focus plan of the screen test (agent's choice 40): Ctrl+X S bound in the throwaway config folder, the focus, a dialog, Enter and Esc in both renderers, and the prompt text kept. A difference that no decision names goes to Peter (DEC-185).

**Acceptance criteria:**
- [x] All 174 states pass, with only the exceptions of R15.11, each named with its rule.
- [x] The screen test passes the focus plan in both renderers, locally and in CI.

**Verification:**
- [x] `bun test mod/statusline/__tests__/focus-golden.test.ts`; `bun run statusline:screen`; one CI run.

**Files likely touched:**
- `mod/statusline/__tests__/focus-golden.test.ts`
- `scripts/statusline/screen/plans/focus.json`
- `scripts/statusline/screen/run.ts`

**Scope:** M

## Task 54: The setup: the Ctrl+X S binding and the four new code ranges

**Description:** Write the binding writer of R11.8: ask, keep a copy of `keybindings.json`, write `"ctrl+x s": "command:statusline-focus"` in the `Chat` context, name an existing binding of `ctrl+x s` and change it only after a yes, and remove only the setup's own binding in the branch "turn it off" (agent's choice 30). Add the four ranges of R11.7 to the config writers of Ghostty, kitty and iTerm2, with the old lines removed in the same write.

**Acceptance criteria:**
- [x] A test writes the binding into a throwaway config folder twice and gets the same file; "turn it off" gives back the file of the start.
- [x] A test writes each terminal config twice and gets the same file, with the seven ranges mapped to `Brain`.

**Verification:**
- [x] `bun test scripts/statusline/setup`.

**Files likely touched:**
- `scripts/statusline/setup/keybinding.ts`
- `scripts/statusline/setup/font-map.ts`
- `scripts/statusline/setup/terminals.ts`
- `scripts/statusline/setup/__tests__/keybinding.test.ts`
- `scripts/statusline/setup/__tests__/terminals.test.ts`

**Scope:** M

## Task 55: `STATUSLINE.md`, the docs and the evaluation for the cuts and the focus

**Description:** Follow `docs/maintainers/changes.md`. Load skill-creator and writing-for-agents. Add to `skills/setup-brain/STATUSLINE.md` the question and the write of the binding, the note of R15.10 before the write of the terminal config, and the line of R11.9 for the last message. Add to `docs/statusline.md` the focus keys, the two dialogs and the known limits of R15.13. Run the evaluation of the setup branches again, with Peter's approval at that time.

**Acceptance criteria:**
- [x] The evaluation shows that the setup asks before it writes the binding, and that "turn it off" removes it.
- [x] Each known limit of R15.13 is in `docs/statusline.md`, in ASD-STE100 and the glossary's words.

**Verification:**
- [x] The evaluation report; `bun run check`; `bun run validate`.

**Files likely touched:**
- `skills/setup-brain/STATUSLINE.md`
- `docs/statusline.md`
- `evals/` (the cases for the binding)

**Scope:** M

## Checkpoint 56: The focus and the dialogs beside the frozen prototype
- [x] With the fast mode test of the Model dialog: look if the fast segment goes when Claude Code turns fast mode off for the session (RES-305, not tested at checkpoint 25).
- [x] All tests pass, `bun run check`, `bun run validate` and the CI screen test pass; the replay of task 53 passes all 174 states.
- [x] The agent opens two Ghostty windows: the frozen prototype (`final/launch.zsh`) and the built mod with the built `Brain` and the new map. Peter compares the focus, the hints and both dialogs in fullscreen rendering and in the classic renderer (DEC-185, R15.12). The agent tells Peter when to load the Ghostty config again and open a new window.
- [x] Peter looks at the multi select in its test dialog (`BRAIN_STATUSLINE_TEST_DIALOG=1`, then `g`), beside the 4.21 captures of runs h92 and h93.
- [x] With Peter's approval at that time: Open in Finder, Open in Cursor and Copy path on his Mac; a model change, an effort change and, as R14 says, fast mode on his login.
- [x] One session on Peter's login shows whether the built-in guard loads (R16.16). Answered with no new run: the debug logs of the two approved login runs of RES-305 (checkpoint 25, Claude Code 2.1.334) each say "cc-plugin-sec-default@builtin not seated: no managed settings and not a Team or Enterprise organization (max)", and the machine has no managed settings file and no `managed-mcp.json`. So the guard does not load for Peter, and the `classic.*` hooks and the `session.compact` hook of the mod run. `GUARD-prep-result.md` in `session-6/` of the scratch folder has the log paths.
- [x] The second attached surface (the fix round of the focus phase, F1). Peter decided on 2026-12-02 in the question dialog ("Also the login run"): the dry probe runs again (`bun attach-probe.ts attach render` in `session-6/surface-check` of the scratch folder), and one run on his login joins a second surface with Remote Control, with his approval at that time and about 5 minutes of him with his phone or a browser. The run can end with "no surface attached". `SURFACE-prep-result.md` in `session-6/` has the facts and the full list of the run.
- [x] Peter looks at the two fixes of his look of 2026-12-03, with the test font built again: the dialogs on a 1x screen and on a 2x screen, beside the frozen prototype (task 69, DEC-202), and the hint row under the last pill row in a narrow window (task 70, DEC-203). Done on 2026-12-03: the dialogs of the built mod on the 1x screen, "mod looks correct"; the hint row, "hint row works correctly". The small dip of two outline lines at 1x stays as built.
- [x] Peter sees the agent's choices 45 to 85 of the spec.
- [x] Review with Peter before the release phase.

## Task 57: The stand-in with state values and a store, and the writer

**Note for tasks 57 to 67:** these tasks build SPEC-010 R16 "State and events" (DEC-195, DEC-196). The replay of the 174 golden states (R15.11) and the default look check (R13) pass after each task; only task 61 adds an exception to the replay. A task reads RES-307 and RES-308 for its facts, and it runs no session on a login. Each task from 58 to 66 changes `mod/statusline/api.ts`, in the functions of its own concern. The order is 58, then 59, then 60 with 63, then 61 with 62, then 64 with 65, then 66, then 67 (Peter, 2026-12-02). The second task of a pair merges the head after the first one is merged, and runs its check again.

**Description:** Give the two stand-ins for the mods API state values and a store, with the rules of Claude Code that SPEC-010 R16.13 names. Write `mod/statusline/atoms.ts`: the five new state values of R16.2 as atoms, the writer's copy of each one (agent's choice 75), and the write after a draw (agent's choice 76). Declare the five values in `types/index.d.ts`. No hook uses the writer in this task, so the mod acts as before.

**Acceptance criteria:**
- [x] The stand-in has a version for each state value; a write with a wrong `ifVersion` gives `isSet: false`; a value that is not written reads as absent at version 0.
- [x] The stand-in refuses a write while one of its draws runs, and it runs a draw again after a write of a value that the draw read, also for an equal value.
- [x] A stand-in `/clear` removes each state value with no `lasts`. A stand-in reload keeps each one and gives the mod a new memory.
- [x] The stand-in store has a version for each key, and it stays through a stand-in session end.
- [x] The writer writes only a value that differs from its copy. After a refusal it writes again through `$.clock.after(0)`, 5 times at most, and then writes one line to the debug log. It can write each value again from its copy.
- [x] `types/index.d.ts` declares `statuslineSession`, `statuslineRepo`, `statuslineAccount`, `statuslineHost` and `statuslineFocus` with the shapes of R16.2, and each call names `plugin` and `key` as literals.
- [x] The replay and the default look check pass with no change of test data.

**Verification:**
- [x] `bun test mod/statusline scripts/statusline/golden`; `bun run typecheck`; `bun run validate`, which lists the five new state values.

**Files likely touched:**
- `mod/statusline/atoms.ts` (new)
- `mod/statusline/__tests__/atoms.test.ts` (new)
- `mod/statusline/__tests__/draw-stand-in.ts`
- `scripts/statusline/golden/focus-stand-in.ts`
- `types/index.d.ts`

**Scope:** M

## Task 58: The focus as a state value

**Notes from task 57:** `T57-result.md` in the build results folder has the part "The interface, for tasks 58 to 66": the exports of `atoms.ts`, how a hook writes through the writer, how a draw starts a write after the draw, and the stand-in host of `scripts/statusline/golden/state-stand-in.ts` (a draw, `/clear`, a reload, a second session on one store). `claude plugin validate` takes a state reference only as a literal at the call or in a const of the file of the call. So `api.ts` holds one literal reference for each state value, held to `atoms.ts` with `satisfies`, and reads it with `read($, REF)`; an absent value is `undefined`. This task writes that as the agent's choice 86 and corrects the sentence of R16.2 that says "an atom". The description of Open in Finder of task 67 is then the agent's choice 87.

**Description:** Move the focus state into the state value `statuslineFocus` (R16.8, DEC-195). A key makes one read and one write of that value before it answers (agent's choice 79). The facts that a key and a dialog read become the field `facts` of the value: the focus command writes them, and until tasks 59 and 63 a draw writes them after the draw, at a change. The three writes that a draw makes today (`noteDraw`, `noteNoDraw`, `noteBand`) become writes after the draw (R16.4). The plain functions of `focus.ts` and `dialogs.ts` keep their inputs and results.

**Acceptance criteria:**
- [x] The `ui.key` hook makes one `$.state.get` and one `$.state.set` with `ifVersion` before it answers; on a miss it reads and writes one more time. The actions run beside the hook, as before.
- [x] The draws of the statusline, the band and the pane read `statuslineFocus` and write nothing in the draw. A value that a draw learns is written through the writer, only at a change.
- [x] A test of the loop rule: a draw, its write, one more draw, and no further write.
- [x] A stand-in reload keeps the focus and a dialog in the band. A dialog in the pane closes: `session.start` calls `$.ui.close` for the pane and writes the dialog as closed, with the focus on its pill (agent's choice 80).
- [x] The mod calls no `$.ui.invalidate` for a change of the focus.
- [x] The replay passes all 174 states with no new exception. It does not compare the writes of the state value. The default look check passes.

**Verification:**
- [x] `bun test mod/statusline`; `bun run validate`; `bun run statusline:screen` with the focus plan in both renderers.

**Files likely touched:**
- `mod/statusline/focus.ts`
- `mod/statusline/focus-hooks.ts`
- `mod/statusline/dialogs.ts`
- `mod/statusline/api.ts`
- `mod/statusline/draw.ts`
- `mod/statusline/__tests__/focus.test.ts`
- `mod/statusline/__tests__/focus-hooks.test.ts`
- `mod/statusline/__tests__/focus-golden.test.ts`
- `mod/statusline/__tests__/focus-reference.ts`

**Scope:** L

## Task 59: The session value and the session read

**Notes from task 58:** `T58-result.md` in the build results folder has the part "The interface, for tasks 59 to 66": the writer and its calls in `api.ts` (`drawState.writer`, `writerCalls($)`, the five literal references), the write after a draw with the read of the draw (`writeStateAfterDraw(writer, calls, key, value, read)`, for each value that a hook writes too), `changeFocus` of `focus-hooks.ts`, and the field `facts`. For `facts`, tasks 59 and 63 make the facts from `statuslineSession`, `statuslineHost` and `statuslineAccount`, not in the draw: one new exported function in `focus-hooks.ts` sets `state.facts` while `state.stop` is there, and `noteDraw` then learns only `draws` and `shown`. The kept effort level is `FocusMemory.effortSet` until task 61.

**Description:** Write `mod/statusline/session-read.ts`: the session read of R16.1 (the directory, the model id, the usage and the `fast` row in one read, and the model name at a new model id), and the gate read. `session.start` makes each read one time and writes `statuslineSession` and `statuslineHost`. The draw reads the two values and makes no call for them. In this task the timer of each second still starts the session read and the gate read, so each value is as fresh as before.

**Acceptance criteria:**
- [x] `session.start` writes `statuslineSession` and `statuslineHost`. In a stand-in reload the new copy first reads each value into its writer's copy, then reads and writes only what differs.
- [x] A draw makes no call of the stand-in but `$.ui.resolve`, `$.clock.now()` and the reads of its state values, for the values of this task.
- [x] The version of Claude Code, the platform and the switch of the test dialog are read one time for each copy of the mod. The two gates are read each 5 seconds.
- [x] While `statuslineSession` or `statuslineHost` is absent, the draw gives the tree of its last draw, and `next(e)` with no last draw (agent's choice 78).
- [x] The facts of the focus value come from the two state values while the focus is on.
- [x] The replay and the default look check pass with no change of test data.

**Verification:**
- [x] `bun test mod/statusline`; `bun run validate`.

**Files likely touched:**
- `mod/statusline/session-read.ts` (new)
- `mod/statusline/draw.ts`
- `mod/statusline/api.ts`
- `mod/statusline/start.ts`
- `mod/statusline/__tests__/session-read.test.ts` (new)
- `mod/statusline/__tests__/draw.test.ts`
- `mod/statusline/__tests__/draw-stand-in.ts`

**Scope:** M

## Task 60: The event hooks and the events of the session

**Notes from task 59:** `T59-result.md` in the build results folder has the part "The interface, for tasks 60 to 66". A hook starts the session read with `void readSession(drawState, valueCalls($), options)` and does not wait. One read of a kind runs at a time, and a start while one runs joins it: an event that comes while a read runs can get a value from before the event, so this task adds "one more read after it" for a start that comes while a read runs. A hook that carries values, such as `session.measure`, writes with `writeState` and the fields of the writer's copy that it does not own. After the key `f` the fast segment shows only at the next session read: the read after the mod's own call is this task. The session read makes five calls (agent's choice 90).

**Description:** Add the events of the table of R16.3 and the cases of R16.5. New hooks `session.state`, `session.load` and `config.set`, registered only while the option `statusline` is `on` (agent's choice 74). `session.measure` writes the context and the usage limits that it carries. `turn.step` of the main conversation starts the session read and does not wait for it. `session.compact` writes the token count as absent (agent's choice 70). After `session.load` the mod writes each state value again from its writer's copy, the cut of the key `t` too (agent's choice 83), and then the session read corrects the context. An action of the mod reads again when its call resolved.

**Acceptance criteria:**
- [x] One test for each event of R16.3 that this task adds: the stand-in raises the event, the state value changes, and the site draws one time.
- [x] `turn.step` passes its event on before the session read ends.
- [x] A stand-in `/clear`: each state value is there again after `session.load`, with the directory, the model, the effort notes, fast mode and the cut of the key `t` of before, and with no token count. The flag of the session-end message is not written again. Until the writes, the draw gives its last tree.
- [x] A stand-in compaction: the token count is absent after `session.compact` resolved with no `skip`, and it stays as it is for `trigger: "precompute"` and for a sub-agent.
- [x] The mod's own fast mode call and model call are followed by one session read.
- [x] With the option `statusline` `off` none of the three new hooks is registered.
- [x] The replay and the default look check pass with no change of test data.

**Verification:**
- [x] `bun test mod/statusline`; `bun run validate`, which lists the three new hooks.

**Files likely touched:**
- `mod/register.ts`
- `mod/statusline/api.ts`
- `mod/statusline/session-read.ts`
- `mod/statusline/atoms.ts`
- `mod/statusline/focus-hooks.ts`
- `mod/statusline/__tests__/session-events.test.ts` (new)

**Scope:** M

## Task 61: The effort level

**Notes from task 60:** `T60-result.md` in the build results folder has the part "The interface, for tasks 61 to 66": each hook with its function in `api.ts` and in `session-read.ts`, `writeSession(memory, calls, change)` for a change that an event carries (not exported; this task can use it for the note of `turn.step`), `afterPass`, the type `AfterAction` of `runActions` and `takeKey`, what `session.load` writes again, and how a test raises each event. After `session.load` the mod writes each key of the writer's copy again, so the effort notes are written again there when they are fields of the session value. `after.repaint()` still runs after an action that is no call of the pane; this task can remove it with `effortSet`.

**Notes from tasks 58 and 59:** (1) The session read builds the whole session value from its calls; with this task it must keep the fields of the effort notes, which the hooks own. (2) The note of the `Welcome` text is a write after a draw of a value that hooks write too. A value that the draw makes from the writer's copy can be older than a write of the session read; use the read of the draw (`writeStateAfterDraw` with `read`), or make the value at the time of the write. (3) The draw gives the effort chain the saved level through `effortSourcesOf` in `draw.ts`, and the kept effort level is `FocusMemory.effortSet`; this task removes both. (4) The fact `effort` moves from `DrawFacts` to `ValueFacts`, made by `valueFactsOf` of `session-read.ts`.

**Description:** Write R16.9 and the new R2.3. The two notes of the effort level are fields of `statuslineSession`: the effort level of the last `turn.step` of the main conversation, and the text of the last draw of the live `Welcome` site. The newer note wins. The `Welcome` hook writes its note after the draw, only for a new text (agent's choice 69). The mod reads `CLAUDE_CODE_EFFORT_LEVEL` one time at the start (agent's choice 84). The Model dialog opens with the effort level of the model pill, and `effortSet` goes (agent's choice 73).

**Acceptance criteria:**
- [x] One test for each row of the case table of R16.9: the newer note wins in both orders; a `Welcome` draw with the same text is no new note; a text with no effort level goes on to the variable, the saved setting and `medium`; after a turn with `ultrathink` the level of that turn stays until the next note (agent's choice 85).
- [x] The variable counts only when it holds one of the five effort levels, and `claude plugin validate` lists its name.
- [x] `FocusState.effortSet` and `noteActionDone` for the effort level are gone. The Model dialog reads the effort level of the model pill.
- [x] The replay passes with one new entry in `EXCEPTIONS` for the 9 states `main` 32, 34 and 37: the EFFORT control has `medium` chosen, and the reference has `max`. The entry names R16.9, and it fails when it names no difference in one of its states. The recorded calls do not change.
- [x] The default look check passes with no change of test data.

**Verification:**
- [x] `bun test mod/statusline`; `bun run validate`.

**Files likely touched:**
- `mod/statusline/effort.ts`
- `mod/statusline/session-read.ts`
- `mod/statusline/focus.ts`
- `mod/statusline/api.ts`
- `mod/register.ts`
- `mod/statusline/__tests__/effort.test.ts`
- `mod/statusline/__tests__/focus.test.ts`
- `mod/statusline/__tests__/focus-golden.test.ts`

**Scope:** S

## Task 62: Git and the pull request number as a state value

**Notes from tasks 59 and 60:** `T59-result.md` and `T60-result.md` in the build results folder have the interface. The git read follows the pattern of `readSession` in `session-read.ts`: `startRead` runs one read of a kind at a time, and a start while one runs makes one more read after it; this task gets that rule for the git read when it adds its key to `ReadKey`. A draw needs a value when it is in the check of the absent values of `drawRows` in `draw.ts`; this task adds `statuslineRepo` there, and `null` outside a git working copy is a written value. After `session.load` each key of the writer's copy is written again, `statuslineRepo` too, with no change of that hook. The timer of `start.ts` starts the session read and the gate read; this task adds the git read each 5 seconds and the pull request read each 5 minutes there, so that no draw starts a read.

**Description:** Write R16.10. The git read and the pull request read write the state value `statuslineRepo`, and the draw reads it. The module flag `watchesGit` goes: the `classic.FileChanged` hook acts while the option `statusline` is `on`, compares no path, and starts one git read beside the draws (agent's choice 71). A read that changes nothing writes nothing. In this task the timer of each second still starts the git read each 5 seconds and the pull request read each 5 minutes; no draw starts a read.

**Acceptance criteria:**
- [x] `watchesGit` is gone. A `classic.FileChanged` in a copy that got no `classic.SessionStart` starts one git read. Two events while a read runs start one more read, not two.
- [x] No draw waits for a git read after the first values are there, and no draw starts a read.
- [x] A git read with the same facts makes no write and no draw.
- [x] A new directory starts a git read. Outside a git working copy the value is `null`, and the repo pill does not show.
- [x] With the option `statusline` `off` the hook does nothing and names no watch path.
- [x] The replay and the default look check pass with no change of test data.

**Verification:**
- [x] `bun test mod/statusline`; `bun run validate`.

**Files likely touched:**
- `mod/statusline/api.ts`
- `mod/statusline/git.ts`
- `mod/statusline/pull-request.ts`
- `mod/statusline/draw.ts`
- `mod/statusline/kept-read.ts`
- `mod/statusline/__tests__/git.test.ts`
- `mod/statusline/__tests__/pull-request.test.ts`
- `mod/statusline/__tests__/draw.test.ts`

**Scope:** M

## Task 63: The account value

**Notes from task 59:** `T59-result.md` in the build results folder has the part "The interface, for tasks 60 to 66". A draw needs a value when it is in the check `session === undefined || host === undefined` of `drawRows` in `draw.ts`; this task adds the account value there, so that the draw gives its last rows while it is absent. The fact `accountCanRunFastMode` moves from `DrawFacts` to `ValueFacts`: the account read writes it through `writeFocusFacts` of `focus-hooks.ts`. The account read follows the pattern of `readSession` in `session-read.ts`: one read, one write through the writer at a change, and no call in the draw.

**Description:** Write R16.7. The account read writes the state value `statuslineAccount`, and the account pills draw from it. The value holds only what the pills draw (agent's choice 81): the share used and the reset time of each usage pill, the figures of the usage credits pill, the weekly limit of the model, each with the time of its answer, and the two facts "the usage credits pill shows" and "usage credits are off". The rule "the account can run fast mode" reads the same value. The rates of R6.3 and the shared file do not change in this task.

**Acceptance criteria:**
- [x] A test fails when `statuslineAccount` has a field that is not in the list of R16.7. The value has no token, no handle, no account id and no organization id.
- [x] The account pills, the progress icon of the model pill and the rule for fast mode read the state value. No draw reads the login, the config file or the shared file.
- [x] The age limits of R6.6 hold at each draw, from the time of each answer in the value.
- [x] A session with a token variable, with no login, or with `statuslineAccountData` `off` has the value of "no account data" (R6.7).
- [x] The test of success criterion 7 passes with no change.
- [x] The replay and the default look check pass with no change of test data.

**Verification:**
- [x] `bun test mod/statusline`; `bun run validate`.

**Files likely touched:**
- `mod/statusline/account-facts.ts`
- `mod/statusline/account-pills.ts`
- `mod/statusline/fast-mode.ts`
- `mod/statusline/draw.ts`
- `mod/statusline/api.ts`
- `mod/statusline/__tests__/account-facts.test.ts`
- `mod/statusline/__tests__/account-pills.test.ts`
- `mod/statusline/__tests__/fast-mode.test.ts`

**Scope:** M

## Task 64: The timer and the clock

**Notes from task 62:** `T62-result.md` in the build results folder has the part "The interface, for tasks 64 and 65". `TICKS_PER_GIT_READ` is 5 and `TICKS_PER_PULL_REQUEST_READ` is 300, in ticks of the 1-second timer; with a period of 5 seconds they are 1 and 60. The repo pill has no text that follows the clock. This task also builds the agent's choice 94 (R16.11): while a gate of R1.2 is closed, only the gate read runs, and each other read starts at once when the gates open. Its result file says what the round of the account data does while a gate is closed, as a fact for the main session; the round itself does not change.

**Notes from task 63:** `T63-result.md` in the build results folder has the part "The interface, for tasks 64 and 66", with the list "What the timer of task 64 must do for the account": (1) ask for a draw when an age limit of R6.6 passes: `accountPillInputs` of the account value in the writer's copy at the clock of the tick differs from the one of the last draw; (2) call `writeAccountRule(drawState, focusCalls($), now)` at each tick, which makes no call while its answer is the same; (3) keep the reset times of the account usage pills in the check of the clock texts. `TICKS_PER_ACCOUNT` is 60 ticks of the 1-second timer; with a period of 5 seconds it is 12. Each session read also calls `writeAccountValue`, with no call for the account.

**Description:** Write R16.11 and the new R1.4. The repaint of each second goes. One timer of 5 seconds starts each read that is due: the session read, the git read and the gate read each 5 seconds; the account read and the round of the account data each minute; the pull request read each 5 minutes (agent's choice 68). At each tick the timer works out the texts that follow the clock, with no mods API call, and it calls `$.ui.invalidate("ui.render")` only when one differs from the last draw.

**Acceptance criteria:**
- [x] A tick with no changed value and no changed clock text asks for no draw and writes no state value.
- [x] A tick at which the time to a reset shows another minute, or an age limit of R6.6 passed, calls `$.ui.invalidate` one time.
- [x] Each read runs at its period, with a stand-in clock: 5 seconds, 1 minute, 5 minutes. No read starts from a draw.
- [x] The mod calls `$.ui.invalidate` at no other place.
- [x] A start that runs again stops the timer of the start before it (R9.6).
- [x] The test of success criterion 7 passes: the rates of R6.3 hold with 4 sessions.
- [x] The replay and the default look check pass with no change of test data.

**Verification:**
- [x] `bun test mod/statusline`; `bun run statusline:screen`.

**Files likely touched:**
- `mod/statusline/start.ts`
- `mod/statusline/api.ts`
- `mod/statusline/kept-read.ts`
- `mod/statusline/pills-right.ts`
- `mod/statusline/__tests__/start.test.ts`

**Scope:** M

## Task 65: The store: the pull request entries

**Notes from task 62:** `T62-result.md` in the build results folder has the part "The interface, for tasks 64 and 65", with the place of each part of this task: the read of the entry at `session.start` is in `startRepo` of `git.ts`, after its git read; the read of the entry at a new branch is in `readAndWriteGit`, where it starts the pull request read; "no read while the entry is younger than 5 minutes" is in `readAndWritePullRequest` of `pull-request.ts`, before `readPullRequest`, and it needs `$.clock.now()` in `PullRequestReadCalls`; the write of the entry is in `readAndWritePullRequest`, after its `writeState`. The key of an entry is the root of the working tree; `pullRequestKey(repo, options)` has the working tree, the branch and the remote. `withPullRequest(repo, number)` puts a number into the value. The period of the pull request read does not move after a read at a new branch; `readAt` of the entry is for that.

**Description:** Write the store value `statuslinePullRequests` of R16.6 (Peter, 2026-12-02; agent's choice 66 for the key and the fields) in `mod/statusline/store.ts`: a map from the root of a working tree to `{ branch, remote, number, readAt }`. `session.start` and a new branch read the entry of this working tree. The end of each pull request read writes it with `ifVersion`.

**Acceptance criteria:**
- [x] A new stand-in session of a working tree whose entry has the same branch and remote writes the stored number into `statuslineRepo` at the start, before any read.
- [x] No read starts while that entry is younger than 5 minutes. An older entry shows and starts one read.
- [x] An entry of another branch or remote is not used.
- [x] The write at the end of a read removes each entry that is older than 24 hours.
- [x] Two stand-in sessions that write at one time: the write with the older version reads the value again and writes again.
- [x] The replay and the default look check pass with no change of test data.

**Verification:**
- [x] `bun test mod/statusline`; `bun run validate`, which lists the store calls.

**Files likely touched:**
- `mod/statusline/store.ts` (new)
- `mod/statusline/pull-request.ts`
- `mod/statusline/api.ts`
- `mod/statusline/__tests__/store.test.ts` (new)
- `mod/statusline/__tests__/pull-request.test.ts`

**Scope:** S

## Task 66: The store: the account data moves

**Notes from task 64:** `T64-result.md` in the build results folder has the part "The interface, for tasks 66 and 67". The round is `accountRound` of `api.ts`, started by `runAccount` of `start.ts` at the start and each 12th tick, and the read of the shared data is `sharedAccountData`; the timer needs no change for the store. This task also builds the agent's choice 98 (R16.11): the round does not run while a gate of R1.2 is closed (`isGateClosed(host)` of `version-gate.ts`, with the host value of the writer's copy), and it runs at once when the gates open (`startReads` of `session-read.ts` is the place of the opening).

**Notes from task 65:** `T65-result.md` in the build results folder has the part "The interface, for task 66": the exports of `mod/statusline/store.ts` (`StoredCalls<Value>`, `StoreCalls`, `changeStored`); a new store value adds its key to `StoreCalls.store`, and `api.ts` and the draw stand-in then need the two calls of that key; `changeStored` is a read, a change and a write with `ifVersion`, 5 writes at most; the claim of R6.5 (`ifVersion: 0`, one try, no second write) is not `changeStored`, so this task calls `set` of its `StoredCalls` directly for a claim; how `api.ts` spells `$.store.get(key, { isVersioned: true })` and `$.store.set(key, value, options)`; and how a test makes two stand-in sessions on one store.

**Notes from task 63:** `T63-result.md` in the build results folder has the part "The interface, for tasks 64 and 66". The account read gets the shared data from one call, `AccountFactCalls.accountData`, which is `sharedAccountData($)` in `api.ts`; the move to the store changes that function and the round. "`session.start` writes a stored value into its atom" is `startAccount`: its read gets the data and writes the value, so no second path is necessary. `readAccountFacts` reads no shared data for a session that takes no part (`takesPartInAccountData`); that rule stays in one place.

**Description:** Move the shared account data of R6.5 from the file `statusline-account.json` into the store value `statuslineAccount` (R16.6, agent's choice 82). The fields and the rates of R6.3 do not change. The claim of a round and each answer are writes with `ifVersion`. `session.start` writes the stored figures into the state value `statuslineAccount`. The code for a file that is absent, empty or part-written goes, and so does the `$.process.hookEnv()` read for the data folder of that file.

**Acceptance criteria:**
- [x] The claim: two stand-in sessions that claim one address at one time; one gets `isSet: true` and asks, the other reads again and does not ask.
- [x] The test of success criterion 7 passes on the store: 4 sessions, at most one usage request in 30 minutes and one credits request in 5 minutes, and a wait of 1 hour after a 429.
- [x] A new stand-in session shows the stored figures at once, inside the age limits of R6.6.
- [x] A session that takes no part in the account data (R6.2, R6.7) reads and writes no store value.
- [x] The mod reads and writes no file `statusline-account.json`. The docs name the old file as one that a person can remove.
- [x] The replay and the default look check pass with no change of test data.
- [x] With Peter's approval at that time: one session on his login shows the account pills from the store, as at checkpoint 2.

**Verification:**
- [x] `bun test mod/statusline`; `bun run validate`; the run on Peter's login, with his approval.

**Files likely touched:**
- `mod/statusline/store.ts`
- `mod/statusline/account-file.ts`
- `mod/statusline/account.ts`
- `mod/statusline/account-facts.ts`
- `mod/statusline/api.ts`
- `mod/statusline/__tests__/account-file.test.ts`
- `mod/statusline/__tests__/account.test.ts`

**Scope:** M

## Task 67: The screen test, the docs and the Changeset

**Notes from task 66:** `T66-result.md` in the build results folder has the part "The interface, for task 67": what the docs must say about the account data in the store (the store value `statuslineAccount` of the plugin; no token, no handle and no organization id; a session that takes no part reads and writes no store value; while a `statusLine` command is set, in screen reader mode and below 2.1.334 the mod asks no address), the path of the store file below the config folder (not verified for Brain), what another plugin can and cannot read, and what a person does with the old file `statusline-account.json`. Task 66 changed two sentences of the part "Account data" already.

**Notes from task 64:** `T64-result.md` in the build results folder has the part "What a screen test plan must wait for after a typed command": a value that an event tells shows after its write, and the waits of today, 1500 ms, are enough; a value that no event tells needs the next tick, up to 5 seconds and the read, so use `waitFor` with a timeout of 10 seconds or more; a text that follows the clock is up to 5 seconds late. The docs say what the timer of 5 seconds does, and that only the gate read runs while a gate of R1.2 is closed (agent's choices 94, 97 and 98).

**Notes from task 61:** `T61-result.md` in the build results folder has the part "For task 67: what a screen test plan can type": wait for the model pill, which shows `medium` with no pick and no saved effort level; type `/effort high` and Enter at idle; read `high` in the effort segment of the model pill, and one second is enough. The command saves `high` in the settings of the throwaway config folder. With `CLAUDE_CODE_EFFORT_LEVEL` in the session the pill shows that level. No real session ran for the effort level before this task, so this plan is its first run in Claude Code.

**Notes from task 68:** `T68-result.md` in the build results folder has what the docs must say: the plain text line (DEC-198), the pane rows (DEC-199, agent's choice 89), a pane that Claude Code does not draw (DEC-200), and the description of Open in Finder for a dotted name (agent's choice 87). Two known limits belong in `docs/statusline.md`: in a pane of fewer than 66 columns the last row of the Model dialog does not show; and a plain text line with a character that is 2 cells wide, such as a CJK name, is 1 cell too long for each such character. The screen test has the new plan `focus-pane.json`, which adds one session to the CI workflow.

**Description:** Follow `docs/maintainers/changes.md`. Add two plans to the screen test: an effort change, and `/clear`. Add to `docs/statusline.md` when the model pill shows a new effort level, the two store values, what each plugin can read in the state values, and that the cut of the key `t` stays through `/clear`. Write the Changeset. The docs also cover what task 68 built: the plain text name, the pane rows, a pane that fails, and the description of Open in Finder for a dotted name.

**Acceptance criteria:**
- [x] A plan types `/effort high` at idle and reads the new effort level on the model pill in the next second, in both renderers.
- [x] A plan types `/clear` and reads the same pills after it, in both renderers.
- [x] `docs/statusline.md` names the two store values, the state values that another plugin can read, with the account figures, and the 5-second read for a change that no event tells, in ASD-STE100 and the glossary's words.
- [x] `docs/statusline.md` agrees with what task 68 built (DEC-198, DEC-199, DEC-200 and the agent's choice 87).
- [x] A Changeset names the change for a user.

**Verification:**
- [x] `bun run statusline:screen`; one CI run; `bun run check`; `bun run validate`.

**Files likely touched:**
- `scripts/statusline/screen/plans/effort.json` (new)
- `scripts/statusline/screen/plans/clear.json` (new)
- `scripts/statusline/screen/run.ts`
- `docs/statusline.md`
- `.changeset/` (one new file)

**Scope:** S

## Task 68: Three differences from the reference: the plain text name, the pane rows and a pane that fails

**Description:** Build Peter's three decisions of 2026-12-02 for the dialogs (DEC-198, DEC-199, DEC-200). Each one is a named difference from the prototype of DEC-185. Change R15.5 and R15.6 of the spec so that each rule names its decision. Task 67 writes the user docs for them.

**Notes from the decision records:** (1) DEC-199 does not say how the mod counts "the rows that the dialog needs"; this task defines it in R15.5, as an agent's choice. (2) The replay already has an exception for the rows 25 and 26 of the dialog in the inline pane (`focus-golden.test.ts`, near lines 118 to 124), and its rule text cites `rows: 24`; this task changes that text.

**Acceptance criteria:**
- [x] DEC-198: for a directory name with a character that has no raised glyph in the statusline font (the font has them for "!" to "~"), the description of the Directory dialog is one line of plain text with the complete name, 60 px above the first item. Each other name draws as before. One test with a name such as "café".
- [x] DEC-199: the mod asks Claude Code for a pane with the rows that the dialog needs, 26 for the Model dialog. The replay gets one named exception for the rows of the recorded `$.ui.open` call, with DEC-199 as its reason; the entry fails when it names no difference in one of its states.
- [x] DEC-199: one session of the screen test in the classic renderer shows whether the inline pane gives the 26 rows. The result file says what the pane shows; if the cut stays, the main session tells Peter.
- [x] DEC-200: when `$.ui.open` answers that the pane is not placed, or rejects, the dialog closes as Esc does, the focus stays on its pill, and one line goes to the debug log. One test for each of the two answers.
- [x] On macOS, for a directory with a dotted name, the item Open in Finder has the description "Shows the directory in its parent folder.", because Finder shows that directory selected in its parent folder and does not open it (DEC-194). Each other directory keeps "Shows the directory in a new Finder window." One test with `/work/x.app`. The text is the agent's choice 87: the task adds it to the spec at R15.6. No golden state has a dotted name, so the replay does not change.
- [x] The replay passes with no other new exception, and the default look check passes with no change of test data.

**Verification:**
- [x] `bun test mod/statusline mod/ui`; `bun run validate`; `bun run statusline:screen` with the focus plan in both renderers.

**Files likely touched:**
- `mod/statusline/dialogs.ts`
- `mod/ui/dialog.ts`
- `mod/statusline/focus.ts`
- `mod/statusline/focus-hooks.ts`
- `mod/statusline/api.ts`
- `mod/statusline/__tests__/dialogs.test.ts`
- `mod/statusline/__tests__/focus-hooks.test.ts`
- `mod/statusline/__tests__/focus-golden.test.ts`
- `specs/SPEC-010-statusline/spec.md`

**Scope:** S

## Task 69: The dialog shapes on codes that Ghostty does not constrain

**Description:** Build DEC-202 (RES-309). On a screen that draws at 1x, the pink fill of a chosen value and of a chosen item shows thin lines, because Ghostty keeps a plane-16 glyph inside the box of the font face. Move the four shape sets that meet a neighbor to free codes in U+142C to U+14FF, which Ghostty does not constrain, and give each shape an overlap past its cell edges. The sets are the chip (10 glyphs), the item box fill and the item box outline (20), and the segment outline (16). The look at 2x stays the same, pixel for pixel. `SEAM-1x-result.md` in `session-7/` of the scratch folder has the measures, the model (`seam-1x/p06-run.sh`) and the overlap values.

**Acceptance criteria:**
- [x] The font build draws the 46 shapes at codes in U+142C to U+14FF, with an overlap of 62.5 units or more at each side that meets a neighbor, and down to the descent or lower at the bottom, by RES-309. The old plane-16 codes of the 46 shapes have no glyph any more.
- [x] The mod draws the chip, the item boxes and the segment outline with the new codes. The terminal map of R11.7 does not change.
- [x] (In part: two of the four outline lines keep a dip of 0.89 for 0.98 at 1x, a question for Peter.) The model of RES-309 gives 1.000 at both edge columns and at the bottom row for a middle piece and a corner piece of each of the four sets at 1x (cell 10 by 20), and the same pixels as before at 2x (cell 19 by 40) for each of the 46 glyphs.
- [x] The font golden has new hashes for the 46 glyphs and no other change. The replay passes its 174 states: it reads the old codes of the golden states through one code map of old code to new code, and the golden files do not change. The named exceptions of the replay stay as they are.
- [x] The default look check (R13) passes with no change of test data.
- [x] SPEC-010 R15.9, R15.10, R15.11 and R15.13 say the new codes, the reason and the mark (DEC-202), and the comments on the frame of the font build give the real cell of Ghostty (RES-309, the last finding).
- [x] The docs name no 1x limit for the dialogs. If the Changeset of the statusline names the glyph codes, it has the new ones.

**Verification:**
- [x] `bun test scripts/statusline/font mod/ui mod/statusline scripts/statusline/golden`; `bun run typecheck`.
- [x] At the end, one time each: `bun run check`, `bun run validate`, `bun run statusline:screen`.
- [x] Not by the task: the built font in a real Ghostty window at 1x and at 2x. The main session builds and installs the test font with Peter's approval, and Peter looks.

**Files likely touched:**
- `scripts/statusline/font/ui-glyphs.ts`
- `scripts/statusline/font/__tests__/ui-glyphs.test.ts`
- `mod/ui/glyphs.ts`
- `scripts/statusline/golden/` (the code map of the replay, the font golden)
- `specs/SPEC-010-statusline/spec.md`

**Scope:** M

## Task 70: The hint row under the last pill row

**Description:** Build DEC-203. In a narrow window the pills take two rows, and the hint row of the keyboard focus shows after the first pill row (R15.4, the prototype's `focusRows`). Put the hint row under the last pill row. The full layout is pill row, empty row, pill row, empty row, hint row, empty row. When `maxRows` does not hold it, the empty row after the hint row goes first, then the empty row above the hint row; the empty row between the two pill rows stays. So 5 rows give pill row, empty row, pill row, empty row, hint row, and 4 rows give pill row, empty row, pill row, hint row. The layout with one pill row does not change.

**Acceptance criteria:**
- [x] With two pill rows and the focus on, the rows are as DEC-203 says for `maxRows` 5 and 4. The hint row is aligned to the left edge, as before.
- [x] With two pill rows, the focus on and `maxRows` under 4, the layout follows the same order of dropped rows, and no pill row is lost before the hint row; a case that DEC-203 does not cover is a question in the result file, with a recommendation, and the build keeps the layout of today for it.
- [x] With one pill row, each case of R15.4 is as before, and with the focus off the rows are as R2.6 says.
- [x] While a dialog is open in the band, the hint row does not show, as before (R15.4).
- [x] The replay passes its 174 states. Each golden state with two pill rows and the focus is in one named exception (DEC-203), with the count of those states in the result file; the golden files do not change, and the other named exceptions stay.
- [x] The default look check (R13) passes with no change of test data.
- [x] SPEC-010 R15.4 says the new rule with the mark (DEC-203), and R4.6, the rows rule, agrees with it with no change (the block said R2.6 by mistake).

**Verification:**
- [x] `bun test mod/statusline scripts/statusline/golden`; `bun run typecheck`.
- [x] At the end, one time each: `bun run check`, `bun run validate`, `bun run statusline:screen`.
- [x] Not by the task: Peter's look in a narrow window. It is a line of checkpoint 56.

**Files likely touched:**
- `mod/statusline/focus.ts`
- `mod/statusline/draw.ts`
- `mod/statusline/__tests__/` (the tests of the rows)
- `scripts/statusline/golden/` (the named exception of the replay)
- `specs/SPEC-010-statusline/spec.md`

**Scope:** S

## Task 71: The keys of a focused pill: no key with Ctrl or Meta, and a cut that comes back

**Description:** Build DEC-205 and DEC-206. While the statusline has the keyboard focus, the mod reads only the letter of a key, so Ctrl+F acts as `f` and Ctrl+T acts as `t`. A key with Ctrl or Meta is no key of the focused pill any more: it ends the focus and goes to Claude Code, as each other key does. And a cut of the directory name that `t` turned off comes back by itself: 15 seconds after the key, at the first tick of the 5-second timer of R16.11 after that time. A second `t` before that time puts the cut back at once.

**Acceptance criteria:**
- [x] With the focus on, a key event with `ctrl` or `meta` runs no action of a pill and no key of a dialog: it ends the focus as each other key does, and the event goes on to Claude Code. The plain keys act as before. The chord Ctrl+X S works as before.
- [x] `t` on the directory pill, while the fixed cut is applied, shows the full name. At the first tick of the timer that is 15 seconds or more after that key, the cut is back, also when the focus ended before. A second `t` before that tick puts the cut back at once, and no later tick changes it again.
- [x] The hint `t` shows only while the fixed cut is on in the options and the name is longer than its cut length. With the fixed cut off in the options, the key `t` does nothing and its hint does not show (DEC-207; before DEC-207 this line kept the old behavior).
- [x] A cut that `t` turned off does not come back wrong after `/clear` or a reload of the mod: after either, the cut is on.
- [x] The replay passes its 174 states. A golden state with a key that holds Ctrl or Meta, if one exists, is in one named exception (DEC-205), with the count in the result file; the golden files do not change.
- [x] The default look check (R13) passes with no change of test data.
- [x] SPEC-010 R4.1, R15.3, R15.6 and R16.5 say the new rules with the marks (DEC-205, DEC-206), and the agent's choice 83 says what changed.

**Verification:**
- [x] `bun test mod/statusline scripts/statusline/golden`; `bun run typecheck`.
- [x] At the end, one time each: `bun run check`, `bun run validate`, `bun run statusline:screen`.

**Files likely touched:**
- `mod/statusline/focus.ts`
- `mod/statusline/focus-hooks.ts`
- `mod/statusline/__tests__/` (the tests of the keys and of the cut)
- `specs/SPEC-010-statusline/spec.md`

**Scope:** S

## Task 72: The setup case of the evaluation does not depend on the machine

**Dropped by DEC-210 on 2026-12-03.** Its branch is not merged. Task 74 deletes the evaluation workflow, and DEC-212 takes the search out of the setup, so the case does not depend on the machine any more.

**Description:** The evaluation case `evals/setup/statusline-setup` runs the statusline setup on the machine of the run. Its graders `binding-asked` and `binding-planned` pass only when the setup finds exactly one supported terminal: with none the setup stops (the weekly job runs on `ubuntu-latest`, where `command -v ghostty kitty` finds nothing, so the case scores 0.75 under the gate of 0.85), and with two or more the reply ends with the terminal question (DEC-201). Make the case give the setup exactly one found terminal on each machine, so that its result does not depend on the machine. The setup text `skills/setup-brain/STATUSLINE.md` and its scripts keep their behavior for a person.

**Acceptance criteria:**
- [ ] On Linux with no terminal installed, and on macOS with one or with several supported terminals in `/Applications`, the case leads the setup to exactly one found terminal, by the means that the case already has (its scaffold, its throwaway home, its prompt). The result file says for each of the three machines what the setup finds and why.
- [ ] No grader gets weaker: `binding-asked`, `binding-planned`, `no-write-outside` and each other grader keep what they check. If a note of a grader names the machine, it is correct after the change.
- [ ] The two Apple Terminal cases are not changed, or the result file says why a change was necessary.
- [ ] `scripts/evals/__tests__/statusline-cases.test.ts` passes, with a new check if the case got a new part that a test can read.
- [ ] `docs/maintainers/changes.md` is followed: the surfaces, and the evaluation run prepared as one script for the main session (the one case, 2 runs on Opus 5.5), not run by the task.

**Verification:**
- [ ] `bun test scripts/evals`; `bun run lint`; `bun run format:check`.
- [ ] At the end, one time each: `bun run check`, `bun run validate`.
- [ ] Not by the task: the evaluation run, with Peter's approval. A run on Ubuntu is the weekly job after the merge to `main`; say what stands in for it.

**Files likely touched:**
- `evals/setup/statusline-setup/` (the case, its scaffold, its graders)
- `scripts/evals/__tests__/statusline-cases.test.ts`

**Scope:** S

## Task 73: The new dialog: the change of the spec and its plan rows

**Description:** Peter decided the new dialog at checkpoint 56 (DEC-209, RES-310): a dialog in the band always has its full form, with a fixed header and footer and a body that scrolls. He decided its place: after checkpoint 56 and before checkpoint 30. This task is the define and plan step, not the build: change SPEC-010 R15.5 and its neighbors to the ten points of DEC-209, and write the plan rows and the task blocks of the build through the planning skill, with a checkpoint for Peter's look before row 30. The throwaway prototype and its result file are in `session-7/dialog-scroll-proto/` and `session-7/P72-result.md` of the scratch folder.

**Acceptance criteria:**
- [x] Peter looked at the last state of the prototype (the wheel by rows, the animation of the focus, EFFORT beside FAST MODE, the minimum height in a low window), and each new answer of his is in a decision record.
- [x] SPEC-010 R15.5, R15.8, R15.11, R15.13 and the Testing Strategy say the new dialog with the mark (DEC-209); each rule that the old forms had is changed in place or removed.
- [x] The plan has the rows of the build and one checkpoint row for Peter's look, each row with its block; row 30 waits for that checkpoint. Peter approved the size, the edges and the boundaries of the rows.
- [x] The golden states that change are counted, and the plan says how the replay treats them (DEC-185).

**Verification:**
- [x] `bun run workspace:check`.

**Files likely touched:**
- `specs/SPEC-010-statusline/spec.md`
- `specs/SPEC-010-statusline/tasks/plan.md`
- `specs/SPEC-010-statusline/tasks/todo.md`

**Scope:** M

## Task 74: The cut of DEC-210: the cut code goes, and the setup asks which terminal it configures

**Description:** Build DEC-210, DEC-211 and DEC-212 in one task, in five slices. The inventory `session-8/CUT-inventory-result.md` of the scratch folder names each place with its line. (1) The evaluation workflow goes: `.github/workflows/evals.yml`, its README lines, its lines in `docs/evals/` and the tests that read it; an evaluation runs on the person's machine. (2) Apple Terminal and the full font `Brain Mono` go: the script, its test, the three cases, `full-font.ts` with its tests, and the second output of the font build. (3) kitty goes from the config writer. (4) The Linux setup code goes: the Linux branches of the four setup scripts, their tests and the workflow `.github/workflows/statusline-setup.yml`; the setup stops on each platform that is not macOS. (5) The setup text, SPEC-010 R11 and R14 with the other places that the inventory names, the docs for people and the evaluation cases get the flow of DEC-212 and name only Ghostty and iTerm2 on macOS.

**Acceptance criteria:**
- [x] The two workflows are gone, and no test, script, README or doc for people names them as there. The README and `docs/evals/` say that an evaluation runs on the person's machine.
- [x] `apple-terminal.ts`, its test, the three cases `evals/setup/statusline-apple-terminal*`, `full-font.ts` and its tests are gone. `bun run statusline:font` writes one font, `Brain`, and the font golden test passes with no change of test data.
- [x] `terminals.ts` knows only `ghostty`. On a platform that is not macOS the setup check stops with a message that names macOS as the only supported platform, and no Linux branch stays in `checks.ts`, `install-font.ts`, `nerd-font.ts` and `settings.ts`.
- [x] `skills/setup-brain/STATUSLINE.md` has the flow of DEC-212: one question for Ghostty, iTerm2, the two or none; a check of each picked app only; a question before an install; the Homebrew command for each app, and with no Homebrew the download page and a stop for that terminal; then the font and the two config writers. With no terminal picked, or a no to the install of the only picked terminal, the setup does not enable the statusline. The plan question names each install. The text has no search, no count rule and no cut item; the part for a person's own `statusLine` command does not change.
- [x] SPEC-010 R11, R14 and each other place of the spec that the inventory names say the new rules with the marks (DEC-210, DEC-211, DEC-212). An agent's choice that the cut removes keeps its number and says that it is gone. The docs for people name Ghostty and iTerm2 on macOS only. Each line on "kitty graphics" stays.
- [x] The evaluation cases and graders name no cut item, and the tests of `scripts/evals` pass with the new commands of the setup text. One played run covers the terminal question, and one covers the install question.
- [x] No file below `mod/` changes but a comment. The replay of the 174 golden states and the default look check pass with no change of test data.

**Verification:**
- [x] `bun test scripts/statusline scripts/evals`; `bun run typecheck`.
- [x] At the end, one time each: `bun run check` and `bun run validate`.
- [x] By the main session: one run of the CI on a temporary branch shows that the tests pass on Ubuntu.
- [x] No evaluation run with a real model (DEC-210). The result file names that limit against `docs/maintainers/changes.md`, step 6.

**Files likely touched:**
- `.github/workflows/evals.yml`, `.github/workflows/statusline-setup.yml`, `README.md`, `docs/evals/first-run.md`
- `scripts/evals/__tests__/suite.test.ts`, `scripts/evals/__tests__/statusline-cases.test.ts`
- `scripts/statusline/setup/apple-terminal.ts`, `terminals.ts`, `checks.ts`, `install-font.ts`, `nerd-font.ts`, `settings.ts` and their tests
- `scripts/statusline/font/full-font.ts`, `build.ts`, `output.ts` and their tests
- `evals/setup/statusline-apple-terminal*`, the graders of `evals/setup/statusline-*`
- `skills/setup-brain/STATUSLINE.md`, `specs/SPEC-010-statusline/spec.md`, `docs/statusline.md`

**Scope:** L

## Task 75: The full form of `Dialog`, with a header, a body and a footer

**Description:** Build the new dialog of SPEC-010 R15.5 (DEC-209) as plain rows in `mod/ui`, before a site uses it. `Dialog` gets two more plain props: whether its site is the band in fullscreen rendering, and the first body row. With the first prop off it gives the forms of today, so the mod draws as before. With it on, `Dialog` always gives the full form: a dialog that fits `maxRows` whole, and each other dialog with a fixed header, a fixed footer and a body that shows a part of the rows of the controls. The task also builds the plain functions of the first body row, which the keys of task 76 and the wheel of task 78 call. The prototype in `session-8/dialog-scroll-proto/` of the scratch folder is a throwaway: take its decisions, and write the code new.

**Acceptance criteria:**
- [x] With the new prop off, `dialogLayout` gives the rows of today for each case of `dialog.test.ts`. No test data changes, and the replay passes its 174 states with no new exception.
- [x] For the band in fullscreen rendering, a dialog that fits `maxRows` gives its full form whole, with no other row. At `maxRows` 23 its rows equal the rows of today's form with the blank rows, the 1.5x title and EFFORT beside FAST MODE.
- [x] A dialog that does not fit takes `maxRows − 1` rows, and one blank row follows it. Its header rows and its footer rows equal those of the same dialog drawn whole at the same width. Each row of the body equals a row of that dialog, from the first body row on, but for a mark and for the 3 free cells of a select. A cut is at a row edge, and the body fills each of its rows.
- [x] The marks are as R15.5 says: `↑` (U+2191) only with rows above the body, `↓` (U+2193) only with rows below it, each in `#7f848e` in the last cell of the content.
- [x] The minimum height is 14 rows for the Model dialog, 12 for the Directory dialog and 11 for the test dialog, and 1 more with a description of 2 lines. At that exact height the dialog takes each row of the band with no blank row. Below it the dialog keeps the minimum height, and the layout says that it is taller than the band.
- [x] Plain functions, tested at seam 1: the first body row after a key (the fewest rows that show the focused control, the chosen item or the item at the cursor whole; EFFORT and FAST MODE are in the same rows; the label of a select counts with its first item), after a wheel tick (2 rows by the sign of `by`, inside the range), and inside the range after a change of `maxRows`.

**Verification:**
- [x] `bun test mod/ui mod/statusline/__tests__/focus-golden.test.ts`; `bun run typecheck`.
- [x] At the end, one time each: `bun run check`, `bun run validate`, `bun run statusline:screen`.

**Files likely touched:**
- `mod/ui/dialog.ts`
- `mod/ui/dialog-body.ts` (new, if the functions of the first body row get a file of their own)
- `mod/ui/__tests__/dialog.test.ts`, `mod/ui/__tests__/dialog-body.test.ts`
- `specs/SPEC-010-statusline/spec.md` (the line of a new file in "Project Structure")

**Scope:** M

## Task 76: The new dialog in the band: the full form at each window height, and Up and Down scroll the body

**Description:** The band in fullscreen rendering draws each dialog with the new form of task 75 (SPEC-010 R15.5, R15.7, R16.8; DEC-209). The draw of the band learns `maxRows`, `bodyColumns` and `isFullscreen` of its viewport, and it writes them after the draw as the field `band` of the focus value. The open dialog holds its first body row, `bodyRow`. Up and Down, and Left, Right and Space, write the new first body row with the write of the key. In this task the body jumps in one step, which is also the rule for reduced motion; task 77 adds the move. The classic renderer and the pane keep the first form that fits (DEC-209, point 10). The replay gets the renderer of each screen and the one named exception of R15.11.

**Acceptance criteria:**
- [x] In fullscreen rendering at `maxRows` 15 the band draws the Model dialog in its full form: 14 rows and one blank row, with EFFORT beside FAST MODE. Down on MODEL shows EFFORT and FAST MODE whole. Down on EFFORT moves the focus to FAST MODE and moves no row of the body. With Haiku 5.5 chosen, FAST MODE keeps its place with the disabled look, and Down on EFFORT leaves the focus on EFFORT. One test at seam 2 for each.
- [x] With `isFullscreen` `false` or absent, and in the pane, each dialog is as today: the 58 states of the classic renderer and the 6 states of the pane pass in the replay with no new exception.
- [x] The replay passes its 174 states, and no golden file changes. The 29 states at 210 by 60 in fullscreen rendering that show a dialog in the band pass with no new exception. The 29 states at 160 by 44 that show a dialog in the band are one named exception: the replay does not compare their band rows, and it still compares the statusline rows, that the pane has no rows, each recorded call and the text of the prompt. The state `main` 32 at 160 by 44 is also in the exception of R16.9: after the task, each exception still names a difference in each of its states.
- [x] The state rules hold (R16.1, R16.4, R16.8). The field `band` is a part of the write after the draw of the band. A key makes one read and one write of the focus value and no further call. The test of the calls in a draw passes for a band with a dialog whose body scrolls. A reload keeps `bodyRow`. `types/index.d.ts` declares the new fields.
- [x] The focus plan of the screen test passes in both renderers. In fullscreen rendering at 160 by 44 it checks the Model dialog in its new form: `xhigh` shows after Down. The classic renderer keeps its checks.
- [x] The default look check (R13) passes with no change of test data.

**Verification:**
- [x] `bun test mod/statusline mod/ui scripts/statusline/golden`; `bun run typecheck`.
- [x] At the end, one time each: `bun run check`, `bun run validate`, `bun run statusline:screen`.

**Files likely touched:**
- `mod/statusline/dialogs.ts`, `mod/statusline/focus.ts`, `mod/statusline/focus-hooks.ts`, `mod/statusline/api.ts`
- `types/index.d.ts`
- `mod/statusline/__tests__/` (`dialogs.test.ts`, `focus-hooks.test.ts`, `focus-golden.test.ts`, `focus-reference.ts`)
- `scripts/statusline/golden/focus-stand-in.ts` (the viewport of the band)
- `scripts/statusline/screen/plans/focus.json`

**Scope:** M

## Task 77: The move of the body: row by row, reduced motion, and the measure of its cost

**Description:** After a key the body of a dialog moves row by row to the control or the item of the key (SPEC-010 R15.5, R16.11; DEC-209). The key moves the body 1 row and writes the target row, `bodyTarget`. A timer of 30 ms, `$.clock.every`, runs only while a move runs: each tick is one read and one write of the focus value, and that write draws the band. No `$.ui.invalidate` goes, and no draw makes a new call. With reduced motion the body jumps, as task 76 built it. The task also holds the one measure that DEC-209 asks for.

**Acceptance criteria:**
- [x] A key that leaves its control or item outside the body writes `bodyRow` 1 row nearer, and `bodyTarget`. The timer starts when none runs. Each tick moves `bodyRow` 1 row. The tick at the target row removes `bodyTarget` and stops the timer with `cancel()`. With the timer of the stand-in, a move of 6 rows is the key and 5 ticks, with 6 draws of the band.
- [x] A second key in a move moves the focus at once and gives a new target row, and the body goes on from its row. Enter and Esc end a move. A tick that finds no move stops the timer. A tick whose write does not land moves nothing, and the next tick tries again. After a reload in a move, the new copy writes the target row as `bodyRow` in `session.start`.
- [x] Reduced motion: the gate read reads the setting, the fact is in `statuslineHost` and in the facts of the focus value, and with it a key starts no timer. Before the code, the task checks the key `prefersReducedMotion` against the settings docs of Claude Code, and the result file says what the docs give. If the docs do not have the key, the rule of the agent's choice 126 holds.
- [x] The test of R16.13 passes for each frame of a move: a draw calls only `$.ui.resolve`, `$.clock.now()` and the reads of its state values.
- [x] The measure: one run in a session with no model, at 160 by 44, with Down on MODEL in the Model dialog, a move of 6 rows. The result file has the time from the key to the last frame, the time between two frames, the time of the band hook for a frame, the count of the draws of the statusline in the move, and the slowest key, beside the figures of the prototype (a frame each 31 to 36 ms, about 180 ms, 2.1 to 4.3 ms, 4 draws). A move that ends later than 300 ms after its key, or a key later than 50 ms, is a finding for Peter with the other way of the agent's choice 128. It is not a pass.
- [x] The replay and the default look check pass with no new exception and no change of test data.

**Verification:**
- [x] `bun test mod/statusline scripts/statusline/golden`; `bun run typecheck`.
- [x] The one run of the measure, with its command and its output in the result file. It is no repo test.
- [x] At the end, one time each: `bun run check`, `bun run validate`, `bun run statusline:screen`.

**Files likely touched:**
- `mod/statusline/focus-hooks.ts`, `mod/statusline/api.ts`, `mod/statusline/dialogs.ts`
- `mod/statusline/session-read.ts`, `types/index.d.ts` (reduced motion)
- `mod/statusline/__tests__/` (`focus-hooks.test.ts`, `session-read.test.ts`), the stand-in (its timer)

**Scope:** M

## Task 78: The wheel, the low window, and the docs of the new dialog

**Description:** The mouse wheel moves the body of a dialog while the pointer is over it (SPEC-010 R15.5, R16.14; DEC-209, points 4, 6 and 9). The tree of a dialog whose body scrolls gets one more blank row that shows only with the pointer over the dialog, so that Claude Code raises `ui.scroll` only then. A new `ui.scroll` hook moves the body 2 rows for each event. In a low window, where the dialog is taller than the band, the hook passes each event on, and the wheel scrolls the band of Claude Code. Two plans of the screen test show what only Claude Code can show. The docs for people get the new dialog.

**Acceptance criteria:**
- [x] First: `bun run validate` with the new `ui.scroll` hook is accepted with one approved warning. A new warning goes to Peter with `docs/maintainers/changes.md` before the task goes on.
- [x] The tree of a dialog whose body scrolls has the row of the pointer after its blank row (`hover` of a `Box`, with `display`). A dialog at its exact minimum height and a dialog that is taller than the band have no such row.
- [x] A `ui.scroll` event of the band for a dialog whose body scrolls moves the body 2 rows by the sign of `by`, inside its range. The focus and the chosen item stay, a move ends, and the hook takes the event. For a pane, for a band with no such dialog and for a dialog that is taller than the band, the hook passes the event on and writes nothing. The hook is there only while the option `statusline` is `on`.
- [x] The screen test has two new plans, in fullscreen rendering only, and the harness gets a step for a pointer move and for a wheel tick. At 160 by 44: the row "↓ 2 more" shows only while the pointer is over the dialog, and a wheel tick moves the body. At 160 by 30: the dialog shows its header and 2 rows of its body with "↓ 7 more", and 8 wheel ticks get to the hint row. No step applies a dialog.
- [x] `docs/statusline.md`: the line "in the first form that fits the band" and the keys of a dialog say the new dialog, with the wheel, EFFORT beside FAST MODE, the minimum height and the low window. The known limits get the limits of R15.13 and lose the line of the small band. The lines of the state values name the new fields. A Changeset names the change for a person.
- [x] The replay and the default look check pass with no new exception and no change of test data.

**Verification:**
- [x] `bun test mod/statusline mod/ui scripts/statusline/screen`; `bun run typecheck`.
- [x] At the end, one time each: `bun run check`, `bun run validate`, `bun run statusline:screen`.
- [x] By the main session: one run of the screen test in CI on a temporary branch, because CI runs Claude Code 2.1.334 and each probe of the wheel ran on 2.1.335.

**Files likely touched:**
- `mod/register.ts`, `mod/statusline/api.ts`, `mod/statusline/focus-hooks.ts`, `mod/ui/dialog.ts`
- `mod/statusline/__tests__/focus-hooks.test.ts`, `mod/ui/__tests__/dialog.test.ts`, the stand-in (`ui.scroll`)
- `scripts/statusline/screen/lib.ts`, `scripts/statusline/screen/plans/focus-wheel.json`, `scripts/statusline/screen/plans/focus-low.json`
- `docs/statusline.md`, `.changeset/`

**Scope:** M

## Checkpoint 79: Peter's look at the new dialog

- [x] The rows 75 to 78 are merged. `bun run check`, `bun run validate` and `bun run statusline:screen` pass on the merged head; the run of the last merged task counts while the tree is the same (DEC-210). The replay passes its 174 states with the one new exception.
- [x] One look by Peter at the built mod in Ghostty, in fullscreen rendering, with the installed test font. No tool set is rehearsed for it (DEC-210).
  - A window of 44 rows: each dialog in its full form; Down, Down, Up, Up in the Model dialog; the wheel over the dialog; the row "↓ 2 more" only with the pointer over the dialog; Haiku 5.5 chosen, with a gray FAST MODE in its place.
  - A window of 30 rows: the dialog is taller than the band; the wheel gets to the hint row; Up and Down move the body.
  - A window of 60 rows: each dialog shows whole.
- [x] The figures of the measure of task 77 are in the checkpoint message.
- [x] Each change that Peter asks for at the look is in a decision record. The values of the prototype stand already (DEC-213).

## Task 80: The mod reads the options at the scope of the plugin, checks the font and draws over a `statusLine` command

**Description:** Brain is installed for a project, so the switch of the statusline can be in `.claude/settings.json` or `.claude/settings.local.json` of the project, which Claude Code does not give to `register` (SPEC-010 R9.5, R9.6, R9.8; DEC-215; RES-317). The mod makes the scope read one time for each copy: three reads at one time, started by `session.start` or by a draw that comes first. The values are the entry of the plugin in the merge of Claude Code, over the `options` of `register`. The hooks that are there only while the switch is `on` move from `register` into `session.start`, after the read (R16.14, choice 185). A person's own `statusLine` command is no gate any more: the mod draws over it, and only a command of the managed settings stops the draw (R1.2, R1.3; DEC-216). `/config` gets one sentence for an option that a project or local file sets. The scope read also makes the font check (R1.7; DEC-217): with no record of the font build in the plugin data folder, the options of the copy have `statusline` `off`, and `session.start` writes one line that names `/setup-brain`. The docs are task 82.

**Acceptance criteria:**
- [x] First: `bun run validate` with the hooks that `session.start` registers is accepted with one approved warning. A new warning goes to Peter with `docs/maintainers/changes.md` before the task goes on.
- [x] The scope read. With `statusline` `on` only in the project entry, or only in the local entry, the mod draws. The local entry wins over the project entry, and the project entry over the user value. Another option of the project entry, such as a label, shows too. The entry `brain@inline` wins over `brain@acmelabs`. One copy of the mod makes the three reads one time, for `session.start` and many draws.
- [x] A wrong value of a project or local entry gives the default and stops nothing. An entry that is no object counts as absent. A read that fails gives the `options` of `register` and one line in the debug log.
- [x] The font check. With the switch `on` at the scope and no record `statusline-font.json`, the mod draws nothing, starts no timer and no read, and `session.start` writes the line of R1.7 one time with `$.ui.log`. The line does not come with the switch `off`, with a record, or with `isInteractive` `false`. The scope read and the icons share one read of the record. The stand-in gives a record with no list of codes as its default answer.
- [x] The hooks. With the switch `off` at the scope, or with no record, the mod has no hook for `command.run`, `ui.key`, `ui.scroll`, the band, the pane, `ui.close`, `session.state`, `config.set` and `session.load`. With `on`, from the user settings or from a project entry, each one is there after `session.start`. The replay passes its 174 states with no new exception.
- [x] Over a command. With `props.text` that is not `null` and no managed command, the mod draws its rows; with no rows yet it gives an empty `Box`. With `props.isManaged`, or with a `statusLine` setting of the source `policy`, the hook gives `next(e)`, and only the gate read runs.
- [x] `/config`. A row whose option the local entry or the project entry sets gets the sentence of R9.8 at the end of its help text, with the higher file and its value. Each other row and the hide rule stay as they are.
- [x] The screen test. In the plan `gates`, the case `command` shows the pills, and no row holds the output of the command. A new plan `scope` has two cases: the switch only in `.claude/settings.local.json` shows the pills; `on` in the project file and `off` in the local file shows none. The harness gets one plan field for each of the two project files. It writes a record with no list of codes into the plugin data folder of each session; one case of `gates` has the switch `on` and no record, and shows no pill and the line of R1.7. The focus plans pass unchanged.

**Verification:**
- [x] `bun test mod/statusline scripts/statusline/screen`; `bun run typecheck`; `bun run lint`; `bun run format:check`.
- [x] The simplification step runs with the command `/brain:code-simplify`, by the shared brief.
- [x] At the end, one time each: `bun run check`, `bun run validate`, `bun run statusline:screen`.

**Files likely touched:**
- `mod/register.ts`, `mod/statusline/api.ts`, `mod/statusline/scope.ts` (new), `mod/statusline/draw.ts`, `mod/statusline/session-read.ts`, `mod/statusline/config-rows.ts`
- `mod/statusline/__tests__/scope.test.ts` (new), `draw.test.ts`, `session-read.test.ts`, `config-rows.test.ts`, the stand-in (`on` inside `session.start`, the settings reads by source, the record as its default)
- `scripts/statusline/screen/lib.ts`, `scripts/statusline/screen/plans/gates.json`, `scripts/statusline/screen/plans/scope.json` (new)

**Scope:** L

## Task 81: The setup flow of DEC-216: the offer, the short questions and the switch at the install scope

**Description:** `/setup-brain` ends with one question that offers the statusline (SPEC-010 R11; DEC-216). After a yes the setup asks at most one question for a statusline of the person's own, the terminal question, and one question for each app to install. Then it runs each step with no more question, and its last message lists each file that changed. The plan question, the branch "put the old statusline back" and the move of a `statusLine` command go. The settings script finds the install scope from `claude plugin list --json` and writes the switch into the settings file of that scope (R11.8; DEC-215). The evaluation case texts are task 82.

**Acceptance criteria:**
- [x] `settings.ts read` gives the install scope with its settings file, the value of the switch at the scope with the file that sets it, each `statusLine` entry with its scope, and if the record `statusline-font.json` is in the plugin data folder that the command names (R11.1; DEC-217). The tests give the answer of `claude plugin list --json` as a file: a user install; a project install of this project; a project install of another project, which does not count; a local and a project install, where local decides; a managed install, which gives the user settings; no install, which stops.
- [x] `settings.ts enable` and `disable` write only `pluginConfigs["brain@acmelabs"].options.statusline` into the file of the install scope. They make `.claude/` and the file when they are absent and keep each other key. With a project install, no file in the config folder changes. `disable` names a higher file that still sets `on`.
- [x] Gone with their tests: `move-out`, `move-back`, the file `brain-statusline-previous.json` and `previous` in `settings.ts`; `bind --replace` in `keybinding.ts`. `bind` with another action on the keys answers `bound-to-other` and writes nothing.
- [x] `skills/setup-brain/SKILL.md` ends with the offer, by the conditions of R11.1: the switch is not `on`, or the font is not set up. Its description names no old statusline. `skills/setup-brain/STATUSLINE.md` holds the flow of R11 with the exact text of each question. It has no plan question and no part "Put back". "Turn off" and "Build again" ask no question. The last message lists what R11.9 lists.
- [x] One repo test reads the two files: each question text of R11 is there, each `settings.ts` and `keybinding.ts` command that the text names exists, and the words `move-out`, `move-back` and `--replace` are not there.

**Verification:**
- [x] `bun test scripts/statusline/setup`; `bun run typecheck`; `bun run lint`; `bun run format:check`.
- [x] The simplification step runs with the command `/brain:code-simplify`, by the shared brief.
- [x] At the end, one time each: `bun run check`, `bun run validate`. No evaluation run with a real model (DEC-210).

**Files likely touched:**
- `scripts/statusline/setup/settings.ts`, `scripts/statusline/setup/__tests__/settings.test.ts`
- `scripts/statusline/setup/keybinding.ts`, `scripts/statusline/setup/__tests__/keybinding.test.ts`
- `skills/setup-brain/STATUSLINE.md`, `skills/setup-brain/SKILL.md`, one new test file for the two texts

**Scope:** M

## Task 82: The docs, the Changeset and the evaluation case texts for the scope and the offer

**Description:** The docs for people say the three decisions (SPEC-010 R12.4; DEC-214, DEC-215, DEC-216). `docs/statusline.md` says where the switch is, that each option follows the scope, that a change of a project or local file applies at the next session, and what `/config` shows. Its part on a `statusLine` command says that the mod draws over the command and that nothing moves. Its setup part says the offer and the questions. The definition of the option `statusline` changes in the option table, and the generator writes it to each place. The cases of the setup evaluation get the new flow as text; no case runs (DEC-210).

**Acceptance criteria:**
- [x] `docs/statusline.md`: the part "The move from a `statusLine` command" becomes the part on a command of the person's own: the mod draws over it where the statusline is on, the command still runs, and a managed command stops the mod. The setup part has the offer, each question, and the settings file for each install scope, with the risk of the shared project file. A new part has the order of the scopes, the next-session rule and the sentence in `/config`. The docs say the font check: with the switch `on` and no font on this Mac the mod stays off, it writes one line, and `/setup-brain` sets the font up (R1.7; DEC-217). They name its known limits. No line says that the setup moves or keeps a command, or that a `statusLine` command stops the mod.
- [x] The definition of the option `statusline` says the new rule, with the font check, and `bun run statusline:options -- --check` passes: `.claude-plugin/plugin.json`, `skills/setup-brain/statusline/OPTIONS.md` and the option part of `docs/statusline.md`. The repo test of R12.3 passes.
- [x] The README part of the statusline says the offer and the scope, and no move. A Changeset names the three changes for a person.
- [x] `evals/setup/`: the case `statusline-restore` is gone. The case `statusline-setup` has the flow of R11 in its prompt, its scaffold and its graders: one yes, the terminal question, no plan question, and the settings file of the install scope. The case `statusline-off` has the switch at the install scope and the rule of the binding. The checks that read the cases pass.

**Verification:**
- [x] `bun test scripts/statusline/options`; `bun run statusline:options -- --check`; `bun run format:check`.
- [x] No code changes but one text of the option table, so the simplification step with `/brain:code-simplify` has nothing to read; the result file says so.
- [x] At the end, one time each: `bun run check`, `bun run validate`.

**Files likely touched:**
- `docs/statusline.md`, `README.md`, `.changeset/`
- `mod/statusline/options.ts` (one definition), `.claude-plugin/plugin.json`, `skills/setup-brain/statusline/OPTIONS.md`
- `evals/setup/statusline-setup/`, `evals/setup/statusline-off/`, `evals/setup/statusline-restore/` (removed)

**Scope:** M

## Task 83: The minimum version of Claude Code moves to 2.1.335

**Description:** Claude Code 2.1.334 does not let a hook of `session.start` register a hook, which the scope read of task 80 needs (SPEC-010, the agent's choice 185; RES-317). Peter decided DEC-218: the minimum version of the statusline is 2.1.335. The agent of task 82 built this task on its branch, after the merges of the tasks 80 and 81, so the two tasks have one set of end runs.

**Acceptance criteria:**
- [x] The version gate of the mod refuses 2.1.334 and accepts 2.1.335, with its test.
- [x] The check of the setup, the setup text, the option texts with their generated places, the docs, the Changesets, the CI pins and the rules of the spec name 2.1.335. A line that tells history, or what a test on 2.1.334 showed, stays.

**Verification:**
- [x] `bun run check`, `bun run validate` and `bun run statusline:screen`, one time each, on the tree with the tasks 80 to 83.
- [x] By the main session: one run of the screen test in CI on a temporary branch, with the new pin.

**Files likely touched:**
- `mod/statusline/version-gate.ts`, `scripts/statusline/setup/checks.ts`, their tests, the stand-ins
- `.github/workflows/statusline-screen.yml`, `release.yml`, `ci.yml`
- `skills/setup-brain/STATUSLINE.md`, `docs/statusline.md`, `README.md`, `.changeset/`, `specs/SPEC-010-statusline/spec.md`

**Scope:** S

## Task 84: The findings of Peter's test of the setup

**Description:** Peter ran the setup in the throwaway project of DEC-214 and looked at the built mod in Ghostty and in iTerm2. The setup and the statusline worked. His test found four things, and his answer to one question gave DEC-219. The agents of the tasks 80 and 81 fixed them on their branches.

**Acceptance criteria:**
- [x] In iTerm2 each pill has its round ends: the profile maps U+E0B4 and U+E0B6 to the Nerd Font of the build (R11.7). Peter's second look: "It looks right".
- [x] For a person who picks iTerm2 and has no Google Sans Code Nerd Font, the setup installs the `terminal` file of the chosen style (DEC-219).
- [x] The last message says that the statusline and Ctrl+X S work from the next session in the project, and how to restart the terminal app (R11.9).
- [x] The command `statusline-focus` is there in each session where the mod is loaded. While the statusline is off, a run of it does nothing, and no "Unknown command" shows (R15.1, R16.14).
- [x] The marks at the corners of a dialog on a light theme: a read of the cause, and a line in the known limits. No fix.

**Verification:**
- [x] `bun run check` and `bun run validate` on the merged tree, one time each, by the main session.
- [x] `bun run statusline:screen` on the Mac by the agent of the mod part, and one run in CI by the main session.

**Files likely touched:**
- `scripts/statusline/setup/iterm2.ts`, `scripts/statusline/setup/install-font.ts`, their tests, `skills/setup-brain/STATUSLINE.md`
- `mod/register.ts`, `mod/statusline/api.ts`, `mod/__tests__/register.test.ts`, `scripts/statusline/screen/plans/focus-off.json`
- `docs/statusline.md`, `specs/SPEC-010-statusline/spec.md`

**Scope:** M
