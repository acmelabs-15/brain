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
- [ ] With Peter's approval at that time: the session-end message with a real model (DEC-144). If the model does not follow the note, a new record changes DEC-144. **Open, 2026-12-02:** the test ran on Peter's login (RES-298). The note arrived, but the model judged it wrong (28,463 of 1,000,000 tokens with a test limit of 2000) and did not prepare the end. Peter decides the new note text first; the proposal adds the limit and its reason ("This is the critical limit that the user set for this session: {limit} tokens. Past it, the answers of a model get worse."). Then a new record replaces DEC-146 and changes DEC-144, the mod fills `{limit}`, and the one-turn test runs again with his approval, with a critical limit just above the start size of a session (about 28,000 tokens).
- [ ] Review with Peter before the account data.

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
- [ ] Each case of the table of DEC-157 gives its look; a person with no login gets no usage credits pill.
- [ ] The default look test passes with the account cases.

**Verification:**
- [ ] `bun test mod/statusline`.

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
- [ ] All tests pass, `bun run check`, `bun run validate` and the CI screen test pass.
- [ ] With Peter's approval at that time: one session on his login with the account data, and one run in fast mode for the fast segment and the usage pills (R14).
- [ ] Peter looks at the full statusline in Ghostty.
- [ ] Review with Peter before the setup.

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

## Checkpoint 30: The setup, Peter's switch, kitty, iTerm2 and Linux
- [ ] All tests pass, `bun run check`, `bun run validate` and the CI runs pass.
- [ ] Peter runs the setup on his Mac in Ghostty: it keeps his `statusLine` command, builds `Brain`, writes the config and enables the statusline. His script and job are then not necessary (DEC-126, DEC-128).
- [ ] With kitty and iTerm2 installed by Peter, he looks at the pills after the setup and after a restart (DEC-148, DEC-158). In iTerm2 he also checks the dividers U+E0D6 and U+E0D7: the statusline profile of task 27 keeps the parent's "Use built-in Powerline glyphs", and iTerm2 draws those codes itself when it is on.
- [ ] With Peter's approval and a Linux desktop: the setup and a look in Ghostty and kitty on Linux (DEC-173). Without a desktop, the docs mark the look as not tested.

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

**Description:** Choose, from the result of task 31, the way to set the font of a profile (a new profile or the person's profile; `defaults` while Terminal is closed, or AppleScript). Add it to the setup with the question of DEC-149, the check of "Unicode East Asian Ambiguous characters are wide", and the gate of macOS 26.

**Acceptance criteria:**
- [ ] The chosen way is written in `STATUSLINE.md` with its reason, and a test sets a throwaway profile.
- [ ] The setup does not offer Apple Terminal before macOS 26, and stops for a profile with the East Asian setting on.

**Verification:**
- [ ] `bun test scripts/statusline/setup`.

**Files likely touched:**
- `scripts/statusline/setup/apple-terminal.ts`
- `scripts/statusline/setup/__tests__/apple-terminal.test.ts`
- `skills/setup-brain/STATUSLINE.md`

**Scope:** M

## Checkpoint 34: Apple Terminal
- [ ] All tests pass, `bun run check` passes.
- [ ] Peter starts a Claude Code session in Apple Terminal after the setup and looks at the pills: the colors and the characters pass unchanged (DEC-160).

## Task 35: The user docs, the README and the Changeset

**Description:** Finish `docs/statusline.md` by R12.4: the two minimum versions, the account data requests, the known limits, the font need and the move from a `statusLine` command. Add a short README part that points to it, and a Changeset.

**Acceptance criteria:**
- [ ] Each item of R12.4 is in the doc, in ASD-STE100 and the glossary's words.
- [ ] The Changeset names the statusline feature.

**Verification:**
- [ ] `bun run check`.

**Files likely touched:**
- `docs/statusline.md`
- `README.md`
- `.changeset/statusline-mod.md`

**Scope:** S

## Task 36: The tests for a Team or Enterprise seat and a Console API key

**Description:** Ask Peter if a person with a Team or Enterprise seat or a valid Console API key is available for the tests of RES-284. With his approval, run them with the method of RES-284 and write the result to a RES record. Without them, `docs/statusline.md` marks the two cases as not tested.

**Acceptance criteria:**
- [ ] Each case has a result or a "not tested" line in the docs.

**Verification:**
- [ ] `brain check`; `bun run check`.

**Files likely touched:**
- `docs/research/RES-NNN-team-seat-and-api-key.md`
- `docs/statusline.md`

**Scope:** S

## Task 37: The full checks, the review and the cleanup of DEC-171

**Description:** Run `bun run check`, `bun run validate` and the screen test on 2.1.334 and the newest version. Run code-review-and-quality on the branch and fix the findings. Delete the raw usage answer of RES-294 from the scratch folder, as DEC-171 says, with Peter's yes.

**Note from tasks 11 and 12:** `pills-left.ts` and `pills-right.ts` each have small helpers for a switch, a label and an icon (`pickValue`, `labelValue`); move them into one shared file.

**Note from task 29:** in the `claude plugin eval` sandbox on macOS, `/usr/bin/git` (the Xcode shim) fails with `couldn't create cache file ... xcrun_db` and `xcode-select: Failed to locate 'git'`, so the case `setup/migrate-08` stops before its migration in most runs. Give the eval a usable git, or run these cases on the Ubuntu CI. The graders `overlap-ran` (migrate-08) and `reports-unchanged` (second-run) and the second-run scaffold failed before task 29 too; update them.

**Acceptance criteria:**
- [ ] Each check passes; the review has no open finding of severity important.
- [ ] `~/Dev/ACMElabs/brain-statusline-scratch/session-4/row77/out/live-raw.json` is deleted.

**Verification:**
- [ ] The outputs of the checks and the review in the task result.

**Files likely touched:**
- the files that the review findings name

**Scope:** M

## Checkpoint 38: The release is ready
- [ ] Each row of this plan is resolved, and each Success Criterion of SPEC-010 has its evidence.
- [ ] Peter decides on the commit, the push and the release.
