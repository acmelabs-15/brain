---
spec: SPEC-010
---
# SPEC-010 plan: The statusline feature of the Brain mod

## Overview
This plan builds the statusline feature of SPEC-010 in six phases, as DEC-126 asks: the pills without the account data come first, with a checkpoint where Peter looks at them, and the account data comes next. Phase 0 makes an empty Brain mod load, moves the screen-test harness into the repo and CI, proves the mod calls that the spec needs, and writes the option table and the name list. The font phase builds the statusline font `Brain` on Bun and ends with Peter's font checkpoint. The pill phase builds the levels, the pills, the layout, the default look check, the draw at the `StatusLine` site, the `/config` rows, the pull request number and the session-end message, and ends with checkpoint 1. The account phase adds the account data and ends with checkpoint 2. The setup phase writes the setup inside setup-brain for macOS and Linux and ends with checkpoint 3, where Peter switches from his script. The Apple Terminal phase starts with Peter's own test and ends with checkpoint 4. The release phase finishes the docs, the last tests and the checks.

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
- DEC-150: The branch name is cut with three dots before the branch segment goes
- DEC-151: Before the first turn, the effort level comes from a chain of sources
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
- DEC-164: The Brain mod has one entry file with each hook, and one folder for each part
- DEC-165: The list of the statusline options
- DEC-166: A segment shows when it has content, and the default look is the look of today
- DEC-167: The spend pill goes before the usage pill 7d in a narrow row
- DEC-168: Feature is the word for one thing that the mod does
- DEC-169: The full font for Apple Terminal has the family name Brain Mono
- DEC-170: One test with the login runs before the spec, and the spec and the plan time each other test
- DEC-171: The raw usage answer of the test stays in the scratch folder until the build is done
- DEC-172: An icon option takes the cheat-sheet name or code; the copies keep their own codes
- DEC-173: The statusline setup supports macOS and Linux
- DEC-177: The session-end note names the critical limit and its reason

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
| 23 | The account data in the pills | task | open | 12, 20, 22 | — |
| 24 | The login tests of RES-284, each with Peter's approval | task | resolved | 22 | cefabb11 (merge of d2f47f60): RES-297; tests 1 and 2 skipped by Peter; test 3: handle `bearer` with a custom base URL on a stored login, 0 model requests; no constant of DEC-156 or DEC-157 changes; `brain check`: no finding |
| 25 | Checkpoint 2: the account data | checkpoint | open | 20, 21, 22, 23, 24 | — |
| 26 | The setup scripts for the platform, the Nerd Font and the font install | task | resolved | 08, 09 | 63fdec6f (merge of 906abac9); CI on Ubuntu https://github.com/acmelabs-15/brain/actions/runs/46826938664: success, `fc-match` finds `Brain`; `bun run check`: 1549 tests, 0 fail |
| 27 | The terminal config for Ghostty, kitty and iTerm2 | task | resolved | 06 | acaa9653 (merge of b8868778); `bun test scripts/statusline/setup`: 46 pass; `bun run check`: 1304 tests, 0 fail; the Ghostty writer on a copy of Peter's config: 3 old lines out, 3 `Brain` lines in |
| 28 | The settings: the switch and the old `statusLine` command | task | resolved | 01 | a7682894 (merge of 0a28130e); `bun test scripts/statusline/setup`: 20 pass; `bun run check` on a7682894: 1180 tests, 0 fail |
| 29 | `STATUSLINE.md` and the changes of setup-brain | task | resolved | 05, 09, 26, 27, 28 | af65c71b (merge of e7c073c5); evaluation on Peter's login (37 runs, $11.90): statusline-setup and statusline-restore 3 of 3 pass with the new skill and fail with the old one, no repo setup reads STATUSLINE.md, statusline-option 3 of 3 and statusline-named 3 of 3 after the fixes; migrate-08 stops on a sandbox git fault (note in task 37); `bun run check`: 1895 tests, 0 fail; `bun run validate`: accepted with one approved warning |
| 30 | Checkpoint 3: the setup, Peter's switch, kitty, iTerm2 and Linux | checkpoint | open | 25, 26, 27, 28, 29 | — |
| 31 | The Apple Terminal test (DEC-176) | task | resolved | — | 22aff322 (merge of bf3888e8): RES-296; profile D passes (line spacing 0.8333), A, B and C fail; cleanup checked; `brain check`: no finding |
| 32 | The full font `Brain Mono` | task | resolved | 08, 09, 31 | 2779ceaa (merge of 015ded8a); `bun test scripts/statusline/font`: 97 pass; Core Text loads `Brain Mono`; each code of `Brain` with the same outline, except the wider dividers U+E0D6 and U+E0D7; `bun run check`: 1684 tests, 0 fail |
| 33 | The setup for Apple Terminal | task | open | 29, 30, 31, 32 | — |
| 34 | Checkpoint 4: Apple Terminal | checkpoint | open | 30, 31, 32, 33 | — |
| 35 | The user docs, the README and the Changeset | task | open | 05, 29, 30 | — |
| 36 | The tests for a Team or Enterprise seat and a Console API key | task | open | 22, 25 | — |
| 37 | The full checks, the review and the cleanup of DEC-171 | task | open | 30, 33, 34, 35, 36 | — |
| 38 | Checkpoint: the release is ready | checkpoint | open | 37 | — |

## Parallel waves
| Wave | Rows |
|---|---|
| 1 | 23 |
| 2 | 25 (checkpoint) |
| 3 | 30 (checkpoint), 36 |
| 4 | 33, 35 |
| 5 | 34 (checkpoint) |
| 6 | 37 |
| 7 | 38 (checkpoint) |

Critical path, 7 rows: 23, 25, 30, 33, 34, 37, 38.

Files that more than one task in a wave touches: none.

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

## Open questions
- None. Peter approved the spec and this plan on 2026-12-01: the task size ("Size is correct"), the blocking edges ("Edges are correct") and the task boundaries ("Keep the boundaries"). The build starts when Peter asks.
