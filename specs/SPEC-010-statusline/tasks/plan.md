---
spec: SPEC-010
---
# SPEC-010 plan: The statusline feature of the Brain mod

## Overview
This plan builds the statusline feature of SPEC-010 in six phases, as DEC-126 asks: the pills without the account data come first, with a checkpoint where Peter looks at them, and the account data comes next. Phase 0 makes an empty Brain mod load, moves the screen-test harness into the repo and CI, proves the mod calls that the spec needs, and writes the option table and the name list. The font phase builds the statusline font `Brain` on Bun and ends with Peter's font checkpoint. The pill phase builds the levels, the pills, the layout, the default look check, the draw at the `StatusLine` site, the `/config` rows, the pull request number and the session-end message, and ends with checkpoint 1. The account phase adds the account data and ends with checkpoint 2. The setup phase writes the setup inside setup-brain for macOS and Linux and ends with checkpoint 3, where Peter switches from his script. The Apple Terminal phase starts with Peter's own test and ends with checkpoint 4. The release phase finishes the docs, the last tests and the checks.

Rows 39 to 56 add the answers of rows 80 to 92 of IDEA-022 (row 87, a draft for Peter's review). Three small slices change the pills: the fixed cuts of the three names with the mark `…`, and the warning colors with the effort `medium`. The focus phase then moves the frozen reference into the repo, builds the shared components of `mod/ui/`, adds the glyph sets to the font build, and builds the focus, the pill hints, the two dialogs and the pane. It ends with the replay of the 174 golden states, the setup of the focus key, and a checkpoint where Peter compares the build with the frozen prototype. Peter chose the place on 2026-12-02 (option B): rows 39 to 41 come before checkpoint 25, and the focus rows 42 to 56 come after checkpoint 25 and before checkpoint 30. So Peter's switch at checkpoint 30 already sets up the focus key and the new code ranges. Each focus row lists task 23 beside checkpoint 25, because it builds on the finished pills.

Rows 57 to 67 build SPEC-010 R16 "State and events" (DEC-195, DEC-196): the stand-in with state values and a store, then the focus, the session values, the events, the effort level, git, the account value, the timer, the two store values, and last the screen test, the docs and the Changeset. Peter approved their order on 2026-12-02 ("this order looks good") and moved checkpoint 56 behind them. Each task from 58 to 66 changes `mod/statusline/api.ts`, in the functions of its own concern. Peter decided on 2026-12-02, in the question dialog ("Three pairs"): 58, then 59, then 60 with 63, then 61 with 62, then 64 with 65, then 66, then 67. Row 59 lists row 58, because it uses the writer calls that task 58 puts into `api.ts`; row 66 lists row 65 for `store.ts`. The second task of a pair merges the head after the first one is merged, and runs its check again. The replay of the 174 golden states and the default look check pass after each task.

## Decisions
- DEC-122: The worktree icon is nf-cod-worktree_small
- DEC-123: The mod draws all of the statusline
- DEC-124: The plugin ships the font's build script, not the font
- DEC-125: The mod gets the account data itself, on for each person
- DEC-126: The first version holds all pills, built in phases
- DEC-127: The pull request number comes from plain git; vim mode stays out
- DEC-128: A person's own statusLine command wins; setup offers the switch and keeps the old one
- DEC-129: The permission mode stays in the hint line
- DEC-130: The statusline setup is a part of setup-brain, read on demand
- DEC-131: The statusline needs the font and Claude Code; no fallback look
- DEC-132: The statusline words of the glossary; Level names good, warning and critical
- DEC-133: The statusline keeps one row by three steps, then uses two rows
- DEC-134: A switch or a name is a pick, and a limit is a free number
- DEC-135: Each pill has options for its parts, and the logic of the pill stays
- DEC-136: A custom icon is a Nerd Font name, built into the statusline font
- DEC-137: Limits and the pull request switch are options; colors and a second context layout are not
- DEC-138: The levels of the context pill follow the token count and the window, not auto-compact
- DEC-139: The four limits of the context pill are options
- DEC-140: The statusline has an empty row between its pill rows, and one pill row in a low terminal
- DEC-141: Peter confirms nine readings of the statusline rules
- DEC-142: Each statusline option is one declared flat key
- DEC-143: The mod tells the main agent to prepare the end of the session, as a part of the statusline spec
- DEC-144: The session-end message is a note inside the turn, one time for each full context
- DEC-145: The session-end message has a switch, on by default, and needs the statusline
- DEC-146: The text of the session-end message (superseded by DEC-177)
- DEC-147: The statusline needs Claude Code 2.1.334
- DEC-148: The statusline setup supports Ghostty, kitty and iTerm2
- DEC-149: The statusline setup asks which terminals get the statusline, and asks before it sets a terminal font
- DEC-150: The branch name is cut with three dots before the branch segment goes (changed by DEC-178)
- DEC-151: Before the first turn, the effort level comes from a chain of sources (changed by DEC-187)
- DEC-152: The /config menu hides the detail rows of the statusline, and one switch shows them
- DEC-153: The statusline setup stores only the options that it changes
- DEC-154: Each content of a pill sits on one center line
- DEC-155: Four kinds of test for the mod, each one run with no step by hand
- DEC-156: The mod asks the usage address each 30 minutes and the credits address each 5 minutes
- DEC-157: With no account data the pills act as the script, and a person with no login gets no credits pill
- DEC-158: The statusline font has the fixed family name Brain
- DEC-159: Each icon of the Nerd Font is in the statusline font, and Brain ships the name list
- DEC-160: The first version supports Apple Terminal, with one full font
- DEC-161: The statusline draws in both renderers, and not in screen reader mode
- DEC-162: The cut of the statusline by an open task list is a known limit
- DEC-163: The ten open points of the statusline option list
- DEC-164: The Brain mod has one entry file with each hook, and one folder for each part (DEC-184 adds `mod/ui/`)
- DEC-165: The list of the statusline options (DEC-178 to DEC-180 add six)
- DEC-166: A segment shows when it has content, and the default look is the look of today
- DEC-167: The spend pill goes before the usage pill 7d in a narrow row
- DEC-168: Feature is the word for one thing that the mod does
- DEC-169: The full font for Apple Terminal has the family name Brain Mono
- DEC-170: One test with the login runs before the spec, and the spec and the plan time each other test
- DEC-171: The raw usage answer of the test stays in the scratch folder until the build is done
- DEC-172: An icon option takes the cheat-sheet name or code; the copies keep their own codes
- DEC-173: The statusline setup supports macOS and Linux
- DEC-177: The session-end note names the critical limit and its reason
- DEC-178: The directory name is cut at 20 cells with an ellipsis, and the width cut stays
- DEC-179: The repo name gets its own fixed cut at 20 cells
- DEC-180: The branch name gets its own fixed cut at 20 cells
- DEC-181: The two pill groups sit at the edges in one row and at the left in two rows
- DEC-182: A pill at the level warning has the fill #f58130
- DEC-183: The statusline dialogs draw in the band above the prompt, with its collapse mark
- DEC-184: The mod draws its dialogs, hints and controls with shared components in mod/ui
- DEC-185: The final focus prototype is the exact reference for the build
- DEC-186: The directory pill takes the focus and opens the Directory dialog
- DEC-187: The model pill takes the focus and opens the Model dialog
- DEC-188: A session with a token variable takes no part in the account data
- DEC-189: The Model dialog makes a call only for a changed value
- DEC-190: The statusline shows fast mode as not usable when the account cannot run it (changed by DEC-193)
- DEC-192: While the focus is on, the mod gives a collapsed band one row, so that the band can expand
- DEC-193: A person can turn fast mode off while the account cannot run it
- DEC-194: Open in Finder selects a directory with a dotted name and does not open it
- DEC-195: The UI values of the statusline are state atoms, and the store keeps what must stay over sessions
- DEC-196: The store keeps the account data and the pull request number of each working tree
- DEC-198: The Directory dialog draws a directory name with a character outside ASCII as plain text
- DEC-199: The pane of a dialog asks for the rows that the dialog needs
- DEC-200: A dialog closes when Claude Code does not draw its pane

## Tasks
This table holds the only status of each task; its block in `todo.md` holds the detail. A resolved row's result is the commit SHA, then the verification command and its outcome.

| # | Task | Type | Status | Blocked by | Result |
|---|---|---|---|---|---|
| 01 | Prefactor: an empty Brain mod loads, and the checks cover `mod/` | task | resolved | — | 1772738d (merge of 1e1bbb84); `bun run check`: 1087 tests, 0 fail; `bun run validate`: accepted with one approved warning |
| 02 | The screen-test harness runs from the repo and in CI | task | resolved | 01 | 73da4523 (merge of 43fc93ec); CI run https://github.com/acmelabs-15/brain/actions/runs/46821242561: success on Ubuntu; `bun run statusline:screen` on 73da4523: pass in both renderers; `bun run check`: 1190 tests, 0 fail |
| 03 | Probe the mod calls that the spec needs | task | resolved | 01, 02 | 000a8376 (merge of 47b0c058): RES-295; `brain check`: no finding; `bun run check`: 1309 tests, 0 fail; the probe is gone from `mod/` |
| 04 | The option table and the generated `userConfig` | task | resolved | 01 | 953b01fe (merge of aa417381); `bun run check`: 1137 tests, 0 fail, "every output matches the option table"; `bun run validate`: accepted with one approved warning |
| 05 | The definition of each option in the three places | task | resolved | 04 | 6ecef070 (merge of dc369c7a); `bun run check`: 1325 tests, 0 fail, "every output matches the option table"; `bun run validate`: accepted with one approved warning; Peter's approval on 2026-12-02 |
| 06 | The name list file and the copy code rule | task | resolved | 01 | 95757ee9 (merge of 72ab181e); `bun test mod/statusline scripts/statusline/font`: 56 pass; `bun run check` on a7682894: 1180 tests, 0 fail |
| 07 | The font tables and the shapes of the statusline font | task | resolved | — | ac324451 (merge of 80c31db5); `bun test scripts/statusline/font`: 33 pass; `bun run check`: 1120 tests, 0 fail |
| 08 | The icon copies in the statusline font | task | resolved | 06, 07 | dd866713 (merge of 76316b83); `bun test scripts/statusline/font`: 69 pass; `bun run statusline:font` into a throwaway folder: 10,616 copies in 0.23 s; `bun run check`: 1278 tests, 0 fail |
| 09 | Checkpoint F: the statusline font in Ghostty | checkpoint | resolved | 07, 08 | Peter's yes on 2026-12-02 ("everything looks great") for the worktree icon, the center line and the icon copies in a second Ghostty with `Brain`; A5 not run (DEC-175); `bun run check` on acaa9653: 1304 tests, 0 fail |
| 10 | The levels and the option values | task | resolved | 04, 06 | ffdd3f2b (merge of 40c00b88); `bun test mod/statusline`: 83 pass; `bun run check`: 1251 tests, 0 fail |
| 11 | The directory pill, the repo pill and the model pill | task | resolved | 10 | c252fcda (merge of 332f23b6); `bun test mod/statusline`: 132 pass on the branch; `bun run check`: 1369 tests, 0 fail |
| 12 | The context pill, the usage pills and the usage credits pill | task | resolved | 10 | 3585238d (merge of 01441cb5); `bun test mod/statusline`: 171 pass on the branch; `bun run check`: 1452 tests, 0 fail |
| 13 | The layout of the pill rows | task | resolved | 11, 12 | bbd24197 (merge of e36f5dc3); `bun test mod/statusline`: 310 pass on the branch; `bun run check`: 1593 tests, 0 fail |
| 14 | The default look check against the script | task | resolved | 13 | d856dedd (merge of fb885794); `bun test mod/statusline/__tests__/default-look.test.ts`: 66 pass; the `shasum` of `~/.claude/settings.json` and `~/.claude/statusline.ts` equal before and after; `bun run check`: 1805 tests, 0 fail |
| 15 | The mod draws at the `StatusLine` site | task | resolved | 03, 13 | aabdaee6 (merge of 2bf00bd6); `bun test mod/statusline`: 428 pass on the branch; `bun run check`: 1739 tests, 0 fail; `bun run validate`: accepted with one approved warning; a real session drew the pills in both renderers with 0 requests |
| 16 | The screen test of the draw rules | task | resolved | 02, 15 | 9ae1ad81 (merge of fde6b2a6, with the harness changes of task 17); `bun run statusline:screen`: 6 plans, 68 checks pass in both renderers; CI on the merged head https://github.com/acmelabs-15/brain/actions/runs/46841780279: success on 2.1.334 and latest; `bun run check`: 1883 tests, 0 fail |
| 17 | `/config` hides the detail rows | task | resolved | 04, 15 | 1fcb2cac (merge of 5dbcd1d0); a stand-in test and `bun run statusline:screen` show 5 rows with the switch off and 79 on, in both renderers; `bun run check` on 02baa307: 1864 tests, 0 fail |
| 18 | The pull request number | task | resolved | 11, 15 | 945a6325 (merge of 906d00ab); `bun test mod/statusline`: the open rule, the host, a failed read and the switch; `bun run check` on 02baa307: 1864 tests, 0 fail |
| 19 | The session-end message | task | resolved | 03, 10, 15 | 02baa307 (merge of 156f6a6f, the overlap in `register.ts` resolved); stand-in tests: one note at critical, again after a compaction, never with a switch off, also in screen reader mode, text of DEC-146; `bun run validate` lists `$.session.append`; `bun run check`: 1864 tests, 0 fail |
| 20 | Checkpoint 1: the pills without the account data | checkpoint | resolved | 09, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19 | Peter's yes on 2026-12-02: pills "Looks right" in both renderers; model test passed with the note of DEC-177 (RES-300, after RES-298); `bun run check` on df5e4a14: 1895 tests, 0 fail; CI screen test run 46841780279: success |
| 21 | The shared account file, the rates and the age limits | task | resolved | 03 | a3b0861d (merge of cdb1e69e); `bun test mod/statusline`: 139 pass on the branch; `bun run check`: 1503 tests, 0 fail |
| 22 | The requests to the two addresses and the model match | task | resolved | 21 | cd2bd362 (merge of 10c1bdb8), then 943ccdff (fixture trimmed); `bun test mod/statusline`: 373 pass; `bun run check`: 1656 tests, 0 fail; `bun run validate` lists `$.session.authorize` and `$.http.fetch` |
| 23 | The account data in the pills | task | resolved | 12, 20, 22 | 1d7f16cd (merge of 7f77dfd7); each row of the DEC-157 table has a seam 2 test and a default look case, 7 new golden cases; `bun test mod/statusline`: 625 pass on the branch; `bun run check` on 1d7f16cd: 1970 tests pass, 0 fail, 4 skip; `bun run validate`: accepted with one approved warning |
| 24 | The login tests of RES-284, each with Peter's approval | task | resolved | 22 | cefabb11 (merge of d2f47f60): RES-297; tests 1 and 2 skipped by Peter; test 3: handle `bearer` with a custom base URL on a stored login, 0 model requests; no constant of DEC-156 or DEC-157 changes; `brain check`: no finding |
| 25 | Checkpoint 2: the account data | checkpoint | resolved | 20, 21, 22, 23, 24, 39, 40, 41 | Peter's yes on 2026-12-02 ("Close it, move the test"); his look in Ghostty on his login: "looks right"; RES-305: run 1 on the login shows the account data, run 2 in fast mode got no answer (the API refused fast mode for the account), and run 3 after Peter's account change shows the usage pills with the account data after an answer in fast mode; the review fixes merged as f36d6f54; `bun run check` on f36d6f54: 2071 tests pass, 0 fail; `bun run validate`: accepted with one approved warning; `bun run statusline:screen`: 68 checks pass in both renderers; CI run https://github.com/acmelabs-15/brain/actions/runs/46943014385: success on 2.1.334 and latest; DEC-188 and DEC-189 |
| 26 | The setup scripts for the platform, the Nerd Font and the font install | task | resolved | 08, 09 | 63fdec6f (merge of 906abac9); CI on Ubuntu https://github.com/acmelabs-15/brain/actions/runs/46826938664: success, `fc-match` finds `Brain`; `bun run check`: 1549 tests, 0 fail |
| 27 | The terminal config for Ghostty, kitty and iTerm2 | task | resolved | 06 | acaa9653 (merge of b8868778); `bun test scripts/statusline/setup`: 46 pass; `bun run check`: 1304 tests, 0 fail; the Ghostty writer on a copy of Peter's config: 3 old lines out, 3 `Brain` lines in |
| 28 | The settings: the switch and the old `statusLine` command | task | resolved | 01 | a7682894 (merge of 0a28130e); `bun test scripts/statusline/setup`: 20 pass; `bun run check` on a7682894: 1180 tests, 0 fail |
| 29 | `STATUSLINE.md` and the changes of setup-brain | task | resolved | 05, 09, 26, 27, 28 | af65c71b (merge of e7c073c5); evaluation on Peter's login (37 runs, $11.90): statusline-setup and statusline-restore 3 of 3 pass with the new skill and fail with the old one, no repo setup reads STATUSLINE.md, statusline-option 3 of 3 and statusline-named 3 of 3 after the fixes; migrate-08 stops on a sandbox git fault (note in task 37); `bun run check`: 1895 tests, 0 fail; `bun run validate`: accepted with one approved warning |
| 30 | Checkpoint 3: the setup, Peter's switch, kitty, iTerm2 and Linux | checkpoint | open | 25, 26, 27, 28, 29, 56 | — |
| 31 | The Apple Terminal test (DEC-176) | task | resolved | — | 22aff322 (merge of bf3888e8): RES-296; profile D passes (line spacing 0.8333), A, B and C fail; cleanup checked; `brain check`: no finding |
| 32 | The full font `Brain Mono` | task | resolved | 08, 09, 31 | 2779ceaa (merge of 015ded8a); `bun test scripts/statusline/font`: 97 pass; Core Text loads `Brain Mono`; each code of `Brain` with the same outline, except the wider dividers U+E0D6 and U+E0D7; `bun run check`: 1684 tests, 0 fail |
| 33 | The setup for Apple Terminal | task | in-progress | 29, 30, 31, 32 | — |
| 34 | Checkpoint 4: Apple Terminal | checkpoint | open | 30, 31, 32, 33 | — |
| 35 | The user docs, the README and the Changeset | task | open | 05, 29, 30 | — |
| 36 | The tests for a Team or Enterprise seat and a Console API key | task | resolved | 22, 25 | fde57697 (merge of 761d37d8); no seat and no key were given, so no test ran and no RES record exists; `docs/statusline.md`, part "Account data", marks both cases as not tested (R14); `brain check`: no finding; `bun run check` on 761d37d8, the same tree as the merge: 2259 tests pass, 0 fail |
| 37 | The full checks, the review and the cleanup of DEC-171 | task | open | 30, 33, 34, 35, 36, 47, 53, 55, 56 | — |
| 38 | Checkpoint: the release is ready | checkpoint | open | 37 | — |
| 39 | The six cut options in the option table | task | resolved | 04, 05, 17, 20 | 4019f86c (merge of ef94e107); 85 options (34 picks, 39 free texts, 12 numbers); `bun run check` on 4019f86c: 1904 tests pass, 0 fail, 4 skip, "every output matches the option table"; `bun run validate`: accepted with one approved warning; `/config` screen plan on the branch: 5 rows off and 85 on, in both renderers |
| 40 | The fixed cut and the mark `…` in the pills and the layout | task | resolved | 13, 20, 39 | e3542f04 (merge of dacc94a7); `bun test mod/statusline`: 682 pass on the branch, the default look test included; `bun run check` on e3542f04: 2027 tests pass, 0 fail, 4 skip; `bun run validate`: accepted with one approved warning |
| 41 | The colors of the level warning and the effort `medium` | task | resolved | 11, 12, 14, 20 | 8fb90541 (merge of 9452cc49); `bun test mod/statusline`: 553 pass on the branch; `bun run check` on 8fb90541: 1893 tests pass, 0 fail, 4 skip |
| 42 | The focus reference in the repo: the import and the golden data | task | resolved | 14, 20, 23, 25 | 8e2019f1 (merge of 7ef65da2); 174 states, 656 glyph hashes and 4 pictures, 1.10 MB; the frozen folder is equal before and after; `bun test scripts/statusline/golden`: 68 pass; `bun run check` on 8e2019f1: 2184 tests pass, 0 fail; the five-axis review found no defect |
| 43 | `mod/ui`: the glyph codes, the labels and `Hints` | task | resolved | 20, 23, 25, 42 | 4c289999 (merge of 8e03f7db); the four hint rows and the three labels draw the cells of the golden states; `bun test mod/ui`: 9 pass; `bun run check` on 4c289999: 2200 tests pass, 0 fail; the wave review has not run (Open questions) |
| 44 | `mod/ui`: `SegmentControl` and `Select` | task | resolved | 20, 23, 25, 43 | 6b47f38e (merge of 90e025d0); the controls of the Model dialog and the single select of the Directory dialog draw the cells of the golden states; the multi form meets the measures of R15.8, and its four pictures equal the pictures of run h93 by SHA-256; `bun test mod/ui`: 37 pass; `bun run check` on 6b47f38e: 2259 tests pass, 0 fail; `bun run validate`: accepted with one approved warning; the wave review has not run (Open questions) |
| 45 | `mod/ui`: `Dialog` and the corner pictures | task | resolved | 20, 23, 25, 43, 44 | bfaa7aa3 (merge of 3bc4f7f7); the Directory dialog and the Model dialog draw the cells and the pictures of 7 golden states, at 210 by 60 and 160 by 44 and in both renderers; the four corner pictures have the pixel hashes of task 42, and a tree holds at most 1,520,000 bytes of `Image` source; `bun test mod/ui`: 55 pass; `bun run check` on bfaa7aa3: 2280 tests pass, 0 fail; one question for Peter (Open questions) |
| 46 | The font build: the shape sets of the reference | task | resolved | 08, 09, 20, 23, 25, 42, 43 | e9ae50fb (merge of 3cda11b3); the 56 codes of the 9 shape sets have the hash of the frozen font in `Brain` and in `Brain Mono`; both fonts build in 0.49 s; `bun test scripts/statusline/font`: 103 pass; `bun run check` on e9ae50fb: 2231 tests pass, 0 fail; the wave review has not run (Open questions) |
| 47 | The font build: the letter sets of the reference | task | resolved | 09, 20, 23, 25, 46 | 807ebc3c (merge of 32e259cc); the 600 codes of the 10 letter sets have the hash of the frozen font, and `Brain` and `Brain Mono` hold the 656 codes; `check-font.ts` counts 167 differences, none of them one of the 656 codes; both fonts build in 0.49 s; `bun test scripts/statusline/font`: 106 pass; `bun run check` on 807ebc3c: 2262 tests pass, 0 fail; the agent's choice 58 now names each character that the glyph sets read |
| 48 | The focus: the command, the focus stops, the keys and the dim pills | task | resolved | 15, 20, 23, 25, 42 | 217c0691 (merge of 3dfe642f); the pill rows of `focus-directory`, `focus-model` and `focus-esc-idle` equal the golden states at the three screens; `bun run check` on 217c0691: 2225 tests pass, 0 fail; `bun run validate`: accepted with one approved warning, the `ui.key` hook adds notes only; `bun run statusline:screen`: 68 checks pass; the wave review has not run (Open questions) |
| 49 | The pill hints and the keys `c`, `t` and `f` | task | resolved | 20, 25, 40, 41, 43, 48 | 9d30336e (merge of 3a699c8c); the hint rows of 5 golden states equal the reference at the three screens; `t`, `c`, `f` and the rule of DEC-190 have their tests; `bun test mod/statusline`: 775 pass; `bun run check` on 9d30336e: 2308 tests pass, 0 fail; `bun run validate`: accepted with one approved warning; the agent's choices 60 and 61 answer its two questions |
| 50 | The Directory dialog and its actions | task | resolved | 20, 25, 45, 49 | 16432b67 (merge of 05904158); 15 tests compare the band and the statusline rows with the golden states of the Directory dialog, 5 at each of the three screens, and no cell or picture differs; Enter records the call of each item, for macOS and for Linux; the test dialog opens with `g` only with the variable; `bun test mod/statusline`: 801 pass; `bun run check` on 05904158, the same tree as the merge: 2334 tests pass, 0 fail; `bun run validate`: accepted with one approved warning, the `AbovePrompt` hook adds notes only; the agent's choices 44 and 62 answer its two questions |
| 51 | The Model dialog and its actions | task | resolved | 20, 25, 45, 49, 50 | 82fd9e57 (merge of 25cb32a9); 75 tests compare 26 states of the Model dialog in the runs `main`, `nofast` and `haiku` at the three screens, and no cell or picture differs; Enter records model, effort level and fast mode in that order, only for a changed value, and no fast mode call with Haiku 5.5 chosen; `bun test mod/statusline`: 885 pass; `bun run check` on 25cb32a9, the same tree as the merge: 2418 tests pass, 0 fail; `bun run validate`: accepted with one approved warning; the agent's choices 63 and 64; two questions for Peter (Open questions) |
| 52 | The collapse of the band and the pane | task | resolved | 20, 25, 51 | 76c0ab9b (merge of ba37f2bb); the golden states `main` 33 to 39 draw the same cells at the three screens, with the cells of Claude Code not compared; a survey acts as a collapse (agent's choice 62); the ✕ mark of the pane closes its dialog; `bun test mod/statusline`: 911 pass; `bun run check` on ba37f2bb, the same tree as the merge: 2444 tests pass, 0 fail; `bun run validate`: accepted with one approved warning, one new note line for the `ui.close` hook; two points for Peter's look (Open questions) |
| 53 | The replay of the 174 golden states, and the focus plan of the screen test | task | resolved | 16, 20, 25, 52 | 6b0d8859 (merge of bd6cf322); `bun test mod/statusline/__tests__/focus-golden.test.ts`: 174 of 174 states pass, with 4 exceptions in one table, each with its rule; `bun run statusline:screen` on macOS: pass, 18 sessions, 129 PASS lines, the focus plan with 29 PASS lines in each renderer; CI run https://github.com/acmelabs-15/brain/actions/runs/46982728259 on 6b0d8859 with one temporary trigger commit: success on both legs, each on 2.1.334, because `latest` on npm is 2.1.334; `bun run check` on 6b0d8859: 2484 tests pass, 0 fail; 136 older golden tests that the replay covers are removed |
| 54 | The setup: the Ctrl+X S binding and the four new code ranges | task | resolved | 23, 25 | b1bb83b2 (merge of fda683d3), then a3e8ece0 (the two defects of the five-axis review); `bun test scripts/statusline/setup`: 141 pass, 3 skip; `bun run check` on a3e8ece0: 2191 tests pass, 0 fail; Peter's real config files have the same SHA-256 before and after |
| 55 | `STATUSLINE.md`, the docs and the evaluation for the cuts and the focus | task | resolved | 20, 25, 39, 54 | 10dd7334 (merge of fe7f4c53); evaluation on Peter's login, with his approval: `setup/statusline-setup` and `setup/statusline-off`, 2 runs each on Opus 5.5, each grader passes, $1.50; `bun run check` on 10dd7334: 2204 tests pass, 0 fail; `bun run validate`: accepted with one approved warning; the wave review has not run (Open questions) |
| 56 | Checkpoint 5: the focus and the dialogs beside the frozen prototype | checkpoint | open | 25, 42, 43, 44, 45, 46, 47, 48, 49, 50, 51, 52, 53, 54, 55, 57, 58, 59, 60, 61, 62, 63, 64, 65, 66, 67, 68 | — |
| 57 | The stand-in with state values and a store, and the writer | task | resolved | — | cd606122 (merge of d9b8496f); `bun run check` on d9b8496f, the same tree as the merge: 2507 tests pass, 0 fail, 4 skip; `bun run validate`: accepted with one approved warning, and it lists the five new state values; the replay and the default look check pass with no change of test data; the code simplification step ran (1 change); the type file of the task worktree is of Claude Code 2.1.335; the agent's choice 86 answers its question (task 58 writes it) |
| 58 | The focus as a state value | task | resolved | 57 | db1b7f02 (merge of 51f14120, with the agent's merge of the head, docs only); `bun run check` on b7255312, the same tree as the merge: 2518 tests pass, 0 fail, 4 skip, and no workspace finding; the replay passes its 174 states with no new exception; `bun run validate`: accepted with one approved warning; `bun run statusline:screen`, the focus plan: 61 checks pass in both renderers, after one run that failed and one fix (a write after a draw names the version of the draw's read); the code simplification step ran (3 changes); the agent's choices 86 and 88 answer its two questions |
| 59 | The session value and the session read | task | resolved | 57, 58 | 429304d3 (merge of 70108984, which holds the merge of the head with task 68); `bun run check` on 70108984, the same tree as the merge: 2536 tests pass, 0 fail, 4 skip, and no workspace finding; `bun run validate`: accepted with one approved warning; the replay and the default look check pass with no change of test data; each long command ran one time; the code simplification step ran (1 change); the agent's choices 88 and 90 answer its two questions; a limit until task 60: after the key `f` the fast segment shows at the next session read, up to 1 second later |
| 60 | The event hooks and the events of the session | task | resolved | 58, 59 | c8349a1e (merge of 3bcee9fb); `bun run check` on 3bcee9fb, the same tree as the merge: 2554 tests pass, 0 fail, 4 skip; `bun run validate`: accepted with one approved warning, and it lists the three new hooks; the replay and the default look check pass with no change of test data; each long command ran one time; the code simplification step ran (1 change); the cut of the key `t` is a sixth key of the writer; the token count goes from the copy at a clear only, as R16.5 says; a limit: the error guard `afterPass` of the three hooks that give the answer of `next(e)` has no test (note in task 37) |
| 61 | The effort level | task | resolved | 58, 60 | 182ef7c0 (merge of 0fc0049a, which holds the merges of the head with tasks 63 and 62); `bun run check` on 0fc0049a: 2577 tests pass, 0 fail; the merge adds docs only, and the workspace check passes on it; `bun run validate`: accepted with one approved warning, with `CLAUDE_CODE_EFFORT_LEVEL` in its list; the replay passes its 174 states with the one new named exception of R16.9, the 9 states `main` 32, 34 and 37; two runs of each long command, the second one after the merge of the head with task 62, because the tree was new; the code simplification step ran (1 change); the agent's choice 95 answers its question; no real session ran |
| 62 | Git and the pull request number as a state value | task | resolved | 59, 60 | ead8470f (merge of cd559acb, which holds the merge of the head with task 63); `bun run check` on cd559acb, the same tree as the merge: 2571 tests pass, 0 fail, 4 skip, and no workspace finding; `bun run validate`: accepted with one approved warning; the replay and the default look check pass with no change of test data; each long command ran one time; the code simplification step ran (2 changes; `keptRead` goes with its tests); the agent's choice 94 answers its question, and task 64 builds it; no real session ran for the file watch with no flag |
| 63 | The account value | task | resolved | 58, 59 | 56faee3f (merge of 822edd8d, which holds the merge of the head with tasks 60 and 33); `bun run check` on 822edd8d: 2569 tests pass, 0 fail; the merge adds docs only, and the workspace check passes on it; `bun run validate`: accepted with one approved warning; the replay and the default look check pass with no change of test data; two runs of each long command, the second one after the merge of the head, because the tree was new; the code simplification step ran (2 changes); the agent's choice 93 answers its three questions |
| 64 | The timer and the clock | task | open | 59, 62, 63 | — |
| 65 | The store: the pull request entries | task | open | 62 | — |
| 66 | The store: the account data moves | task | open | 63, 64, 65 | — |
| 67 | The screen test, the docs and the Changeset | task | open | 57, 58, 59, 60, 61, 62, 63, 64, 65, 66, 68 | — |
| 68 | Three differences from the reference: the plain text name, the pane rows and a pane that fails | task | resolved | 58 | 65731453 (merge of f1098e6a); `bun run check` on f1098e6a: 2523 tests pass, 0 fail, 4 skip; the merge adds docs only, and the workspace check passes on it; the replay passes its 174 states with one new named exception, the rows of the `ui.open` call (DEC-199); `bun run validate`: accepted with one approved warning; `bun run statusline:screen` with `focus.json` and the new `focus-pane.json`: pass, 3 sessions, and the inline pane of the classic renderer shows all 26 rows of the Model dialog; each long command ran one time; the code simplification step ran and found nothing to change; the agent's choices 87 and 89 |

## Parallel waves
| Wave | Rows |
|---|---|
| 1 | 64, 65 |
| 2 | 66 |
| 3 | 67 |
| 4 | 56 (checkpoint) |
| 5 | 30 (checkpoint) |
| 6 | 33, 35 |
| 7 | 34 (checkpoint) |
| 8 | 37 |
| 9 | 38 (checkpoint) |

Critical path, 9 rows: 64, 66, 67, 56, 30, 33, 34, 37, 38.

Files that more than one task in a wave touches:
- Wave 1: `mod/statusline/api.ts` (64, 65)

Phases that share a wave: none.

## Risks
| Risk | Impact | Mitigation |
|---|---|---|
| The screen-test harness does not run in CI on Ubuntu | high | Task 02 proves it first. If it fails, Peter decides again (DEC-155). |
| A mod call that the spec needs does not work (the read of `.claude.json`, the write in `CLAUDE_PLUGIN_DATA`, the marketplace load of the entry outside `hooks/`) | high | Task 03 probes each call before the pills use it. A failed call goes to Peter as a decision. |
| A new Claude Code version changes the mods API, which is early access | medium | The daily screen test in CI shows a break the next day (DEC-155). |
| A real model does not follow the session-end message as a note | medium | Peter's approved test at checkpoint 1. A failure gets a new record that changes DEC-144. |
| The usage address refuses a person that Peter's rate does not show | medium | The 1-hour wait and the age limits (DEC-156, DEC-157); the pills act as the script with no account data. |
| kitty, iTerm2, Apple Terminal or Linux size or place the font differently from Ghostty | medium | A look at checkpoints 3 and 4; the config lines and the build can change per terminal. |
| No Linux desktop and no Team or Enterprise seat for a test | low | The docs mark the case as not tested (R14). |
| The golden captures are 204 MB as the harness wrote them | medium | Task 42 keeps only the mod's rows as runs of equal cells (about 9.5 MB for the full screens before the trim) and reports the size; a size above 5 MB goes to Peter. |
| The `ui.key` hook adds a warning of `claude plugin validate` ("may take Enter in the prompt box", RES-301), and `bun run validate` accepts only one approved warning | medium | Task 48 runs `bun run validate` first. A new warning goes to Peter with `docs/maintainers/changes.md` before the task goes on. |
| The font golden of the reference has the outline points of letters of Google Sans Code; the plugin ships no glyph (DEC-124) | medium | The repo gets one hash for each code (R15.11, agent's choice 36). The points stay in the scratch folder. |
| The equality of the letter sets holds only for the SemiBold source of 3.5.1 | low | Task 47 tests with that file; another style builds from its own letters (agent's choice 38). |
| kitty, iTerm2 and Apple Terminal place the new glyphs otherwise than Ghostty | medium | A look at the checkpoints of R14; the docs name each terminal that is not tested. |
| A golden state depends on a prototype detail that the build does not have, such as the logged calls | medium | The import removes the log text, and the stand-in records the calls (R15.11). A remaining difference goes to Peter as a decision (DEC-185). |

## Open questions
- None for rows 01 to 38. Peter approved the spec and this plan on 2026-12-01: the task size ("Size is correct"), the blocking edges ("Edges are correct") and the task boundaries ("Keep the boundaries"). The build starts when Peter asks.
- Rows 39 to 56 (row 87 of IDEA-022): Peter chose their place on 2026-12-02, option B: rows 39 to 41 before checkpoint 25, rows 42 to 56 after checkpoint 25 and before checkpoint 30. He also reversed choice 43: `Select` gets its multi form now (task 44). On 2026-12-02 Peter approved the blocking edges of rows 39 to 56, in the chat: "consider all of the later edges approved". He has not reviewed the size and the boundaries of those rows.
- The one review of the focus phase (tasks 43 to 53 and 55) ran on 2026-12-02, and its fix round is merged: see the line of the fix round below. The rows 43, 44, 46, 48 and 55 say "the wave review has not run"; that text is from before the review.
- Decided by DEC-198, DEC-199 and DEC-200 on 2026-12-02, and built by row 68: the next line (task 45, the blank cell), the line of task 52 below (the cut of the inline pane), and question 3 of `T52-result.md` (a pane that Claude Code does not draw). Row 68 runs beside row 59 (Peter, 2026-12-02, in the question dialog); it also builds the description of Open in Finder for a dotted name, which moved from row 67.
- For Peter at checkpoint 56, from task 45: in a dialog form with blank rows, the description above an item box is drawn with raised glyphs, and the font has them for the characters "!" to "~" only. So a directory name with another character, such as "café", shows a blank cell for it in the description of the Directory dialog, as the prototype does (`proto.tsx` lines 1554 to 1559). The build follows the prototype (DEC-185). The agent's recommendation: draw such a line as plain text, 60 px above the first item, not 69 px; the cost is about 3 lines and one test. It is a difference from the reference, so Peter decides. `T45-result.md`, part "Question".
- The two questions of task 51 are decided: the effort level by DEC-195 and SPEC-010 R16.9 (the events of RES-307 write its state value), and fast mode off by DEC-193.
- The fix round is merged as `472b5753` (merge of `d7c17e81`), after the one review of the focus phase on `9b7fca13..6b0d8859` (`W56-merged-list.md` and `W56-fix-result.md` in the build results folder): the four required findings of the review, DEC-192, DEC-193, DEC-194 and the defect of task 55, each as one commit. `bun run check` on `472b5753`: 2491 tests pass, 0 fail; `bun run validate` on `d7c17e81`: accepted with one approved warning; `bun run statusline:screen`: pass, 129 PASS lines; the 174 states pass with no new exception. A real session must still show three things at checkpoint 56: the row "plugin panel hidden" with the one-cell row of the build, a second attached surface, and Open in Finder on a folder `x.app`. Not built: the effort level (RES-307), which waits for the spec part "State and events". What the round built: DEC-194: Open in Finder runs `open -R` for a directory with a dotted name (`directoryItems` of `dialogs.ts`, one test with `/work/x.app`). DEC-192 (RES-306): while the focus is on and the band is collapsed, the band hook gives one row; the replay keeps its band collapsed. DEC-193: while fast mode is on, `f`, its hint and the FAST MODE control stay usable for the change to off (`canSwitchFastMode` of `focus.ts`, `modelControls` of `dialogs.ts`). The fix round runs after the merge of task 53, with the findings of the review.
- For checkpoint 56, from task 52 (`T52-result.md`, part "Questions"): in the classic renderer the inline pane shows 24 of the 26 rows of the Model dialog: the hint row and the bottom edge of the panel are cut, in the reference too. Peter sees it at his look.
- SPEC-010 R16 "State and events" is in the spec since 2026-12-02 (DEC-195, DEC-196, RES-307, RES-308), with the older rules changed in place. Its 11 tasks are the rows 57 to 67, with their blocks in `todo.md`, from `SPEC-state-tasks.md` in the build results folder. Peter approved their order in the question dialog ("this order looks good"). The edges are the ones of that file, with two additions of the main session: row 59 lists row 58, and row 66 lists row 65. Peter chose three pairs for the rows after 59 (the overview). Peter has not reviewed the size and the boundaries of these rows. The build starts when Peter says so. Checkpoint 56 comes after task 67. Task 67 also changes the description of Open in Finder for a directory with a dotted name (Peter, 2026-12-02).
- Row 33 starts before checkpoint 30: Peter decided it on 2026-12-02 in the question dialog ("Start task 33 now"), and the build of the task runs beside the rows 59 and 68. The row keeps its edge to row 30, because it depends on rows of that phase and the workspace check asks for the edge; so the row is `in-progress` from its start, and it closes after checkpoint 30. A defect that his switch at checkpoint 30 finds in the setup can need a small change of task 33 afterwards. Its evaluation on his login needs his approval at that time. Row 35 still waits for checkpoint 30. The task is built and merged as `a1fa6be6` (merge of `7dd1c308`): `bun run check` on `7dd1c308`: 2532 tests pass, 0 fail; `bun run validate`: accepted with one approved warning; each long command ran one time; the code simplification step ran (2 changes). The evaluation ran with Peter's approval on 2026-12-02: 4 cases, 2 runs each on Opus 5.5, each grader passes, $3.17; after it Apple Terminal did not run and had no new profile. Not proved in a real Apple Terminal, and each a look of checkpoint 34: `open` of a profile file of this script, a second `open` when a profile of that name exists, and the look of `Brain Mono` (`T33-result.md`, part 9, has the smallest real run). The agent's choices 91 and 92.
- Row 36 is closed with both cases marked as not tested (R14): Peter's kick-off prompt of 2026-12-02 gave no seat and no key. When a person with a Team or Enterprise seat or a Console API key is available, the tests of RES-284 can still run, with Peter's approval.
