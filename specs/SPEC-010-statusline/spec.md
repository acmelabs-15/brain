---
spec: SPEC-010
sources: [IDEA-022, DEC-122, DEC-123, DEC-124, DEC-125, DEC-126, DEC-127, DEC-128, DEC-129, DEC-130, DEC-131, DEC-132, DEC-133, DEC-134, DEC-135, DEC-136, DEC-137, DEC-138, DEC-139, DEC-140, DEC-141, DEC-142, DEC-143, DEC-144, DEC-145, DEC-146, DEC-147, DEC-148, DEC-149, DEC-150, DEC-151, DEC-152, DEC-153, DEC-154, DEC-155, DEC-156, DEC-157, DEC-158, DEC-159, DEC-160, DEC-161, DEC-162, DEC-163, DEC-164, DEC-165, DEC-166, DEC-167, DEC-168, DEC-169, DEC-170, DEC-171, DEC-172, DEC-173, DEC-177, DEC-178, DEC-179, DEC-180, DEC-181, DEC-182, DEC-183, DEC-184, DEC-185, DEC-186, DEC-187, DEC-188, DEC-189, DEC-190, DEC-192, DEC-193, DEC-194, DEC-195, DEC-196, DEC-198, DEC-199, DEC-200, DEC-201, DEC-202, DEC-203, DEC-204, DEC-205, DEC-206, DEC-207, DEC-208, DEC-209, DEC-210, DEC-211, DEC-212, DEC-213, DEC-214, DEC-215, DEC-216, DEC-217, DEC-218, RES-267, RES-268, RES-269, RES-270, RES-271, RES-272, RES-273, RES-274, RES-275, RES-276, RES-278, RES-279, RES-280, RES-281, RES-282, RES-283, RES-284, RES-285, RES-286, RES-287, RES-288, RES-289, RES-290, RES-291, RES-292, RES-293, RES-294, RES-299, RES-300, RES-301, RES-302, RES-303, RES-305, RES-306, RES-307, RES-308, RES-309, RES-310, RES-317] # the IDEA, DEC and RES files this spec comes from
---
# SPEC-010: The statusline feature of the Brain mod

Status: approved by Peter on 2026-12-01. Amended on 2026-12-02 with the answers of rows 80 to 92 of IDEA-022 (row 87): R2.3, R3.6, R4, R9, R11, R13, R14 and the new R15. The amendment is a draft for Peter's review. Amended again on 2026-12-02 with the new R16, by DEC-195 and Peter's answer on the store values: R1.4, R2, R2.1, R2.3, R6.5, R7.3, R15.6, R15.7 and R15.11. The agent's choices 65 to 85 are for Peter's check at checkpoint 56. Amended on 2026-12-03 by DEC-202, for the lines on a 1x screen (RES-309): R15.8 (the codes), R15.9, R15.10, R15.11, R15.13 and acceptance criterion 20. Amended on 2026-12-03 by DEC-209, for the new dialog in the band in fullscreen rendering (RES-310): R1.4, R14, R15.3, R15.5 to R15.8, R15.11 to R15.13, R16.1 to R16.4, R16.8, R16.11, R16.13, R16.14, the Testing Strategy, the Boundaries, the user stories 62 and 63, the success criteria 19, 22 and 23, and the agent's choices 117 to 131. Peter approved this change on 2026-12-03, in the question dialog ("Approve"), after his look at the last prototype (DEC-213). Amended on 2026-12-03 by DEC-210, DEC-211 and DEC-212 (task 74): the supported terminals are Ghostty and iTerm2 on macOS, and the setup asks which of the two it configures: the Objective, R10.5, R10.6, R11, R14, R15.10, R15.13, the Project Structure, the user stories 28 to 30, Out of scope, the success criteria 10 to 12, and the agent's choices 132 to 143. Amended on 2026-12-03 by DEC-214, DEC-215 and DEC-216 (RES-317): the options are read and written at the scope where the plugin is installed, the mod draws over a person's own `statusLine` command, and setup-brain ends with the offer of the statusline: the Objective, R1.2, R1.3, R9.5 to R9.8, R11, R12.4, R15.1, R16.1, R16.3, R16.11, R16.14, the Boundaries, the Open Questions, the user stories 25, 26, 32, 58, 59 and 64 to 68, Out of scope, the success criteria 1, 2, 11, 13, 21 and 24 to 26, and the agent's choices 179 to 196. Amended on 2026-12-03 by DEC-217, with Peter's answers to the three questions of that amendment: the new R1.7 (the font check), R1.2, R5.4, R9.5, R11.1, R11.8, R16.14, the user story 69, the success criterion 27, the Open Questions, and the agent's choices 197 to 202. The two amendments are a draft for Peter's review. Amended on 2026-12-03 by DEC-218: the minimum version of Claude Code for the statusline is 2.1.335, not 2.1.334: the Objective, R1.2, R1.3, R11.2, R12.4, the Tech Stack, the Commands, the success criteria 1 and 2, and the agent's choice 23.

This spec carries IDEA-022 on, whose intent Peter confirmed on 2026-12-01. Each rule names its decision record. The decision record holds the reason and the rejected options; this spec holds the rule that the build must meet. Where a decision said "the spec decides", the rule is a choice of the agent and is marked **(agent's choice)**. The part "Choices of the agent" lists them for Peter's check.

The words are the words of `GLOSSARY.md`, part "The mod and its statusline". DEC-168 gives the word **feature** for one thing that the mod does; the older records say "part" for it.

## Objective

Brain ships Peter's Claude Code statusline as one feature of its one mod (DEC-164, DEC-168). The mod draws the directory pill, the repo pill, the model pill, the context pill, the usage pills `5h`, `7d` and `spend`, and the usage credits pill at the `StatusLine` site of Claude Code, with no script and no `statusLine` entry (DEC-123). Where the statusline is on, it draws over a person's own `statusLine` command (DEC-216). It draws in the two renderers of Claude Code (DEC-161). It gets the account data itself (DEC-125). It sends the session-end message at the level critical of the context pill (DEC-143). A setup inside setup-brain builds the statusline font, writes the terminal config and enables the statusline (DEC-130). Setup-brain offers it at its end (DEC-216), and the switch is written at the scope where the plugin is installed (DEC-215). A key chord gives the statusline the keyboard focus: the directory pill and the model pill each open a dialog with actions (DEC-186, DEC-187). The final focus prototype is the exact reference for that work (DEC-185).

- User: Peter first. Then each person on Claude Code 2.1.335 or newer (DEC-218, which changes DEC-147), on macOS, in Ghostty or iTerm2 (DEC-148, DEC-210, DEC-211), with the built statusline font (DEC-131).
- Why now: the statusline is a script outside the plugin, and Claude Code holds data back from that script (RES-271). The views (IDEA-015), the opening question (IDEA-013) and the board tool are features of the same mod, so the statusline sets the layout of the mod (DEC-164).
- Done: the part "Success Criteria" lists the conditions. In short: all pills in one release (DEC-126); with each option at its default the statusline looks as `~/.claude/statusline.ts` does today, with the exceptions of R13 (DEC-166); the 85 options of R9 work and each one has a clear definition (DEC-165, DEC-178 to DEC-180); the focus and the dialogs look and act as the frozen prototype (DEC-185); after the switch, `~/.claude/statusline.ts` is not necessary.

## Requirements

### R1. When the mod draws

1. The mod draws at the `StatusLine` site with `on('ui.render', { component: 'StatusLine' }, …)` (RES-270). It returns its own tree of `Box` and `Text`, with hex colors and the glyphs as code points in the text.
2. The mod draws only when all of these hold:
   - The option `statusline` is `on` at the scope of this project (R9.5, DEC-215). Its default is `off` (DEC-131). Where the statusline font is not set up, the option counts as `off` (R1.7, DEC-217).
   - The managed settings name no `statusLine` command. A person's own `statusLine` command is no gate (DEC-216, which changes DEC-128). The mod takes `e.props.isManaged` as a managed command. The gate read also reads the setting `statusLine` of the managed settings, with `$.settings.read({ source: "policy", key: "statusLine" })` **(agent's choice 187)**: the prop comes only with a draw, and the reads of R16.11 need this gate with no draw.
   - The session is not in screen reader mode (`$.session.info().isScreenReader`, DEC-161).
   - The Claude Code version is 2.1.335 or newer, when the mod can read the version (DEC-218, which changes DEC-147). Claude Code 2.1.334 does not let a hook of `session.start` register a hook, which R16.14 needs: the probe of RES-317 ran there in task 80, and the call threw. The mod reads it with `$.session.version()` (RES-295). With an unknown version it draws, because the site exists only from 2.1.332 (RES-295) **(agent's choice)**. This one version gate holds for the whole feature: below 2.1.335 the mod also asks no address (R6), writes no file (R6.5) and sends no session-end message (R8) **(agent's choice 23)**. The first reason for one gate stays: on 2.1.332 and older `$.fs.write` ignores `ifVersion` (RES-295).
3. Otherwise the hook returns `next(e)`, so a person's own command shows unchanged. On an older version, in the Desktop app and in VS Code nothing shows and no error shows (DEC-131, DEC-147, DEC-218).
   - **Over a person's own command** (DEC-216). While each gate holds, the tree of the mod takes the place of the output of a `statusLine` command of the user settings, the project settings or the local settings (RES-270, run `sl-tree-over-script`; RES-317, P3, on 2.1.335 in the two renderers). The mod changes and removes no `statusLine` entry. The command still runs, and nobody sees its output. In each project where the statusline is off, the command shows as before.
   - While the mod draws over a command and has no rows yet (R16.5), it gives an empty `Box` and not `next(e)` **(agent's choice 188)**. So the output of the command does not show for a moment at each start of a session. `e.props.text` that is not `null` tells the mod that a command printed.
4. The mod does not repaint on a timer. A write of a state value draws the site again (R16.1). One timer of 5 seconds (`$.clock.every`) starts the reads that stay, and it calls `$.ui.invalidate('ui.render')` only when a text of the clock changed (R16.11), because the hook does not run on a clock (RES-285). The timer starts in the start function of the feature and stops at a reload. One more timer runs only while the body of a dialog moves (R15.5, DEC-209): it has a period of 30 ms, each of its ticks writes one state value, and it stops when the move ends (R16.11).
5. The mod does not react to `isWorking`. It is true for about 10 ms at each slash command, and a pill that follows it blinks (RES-285).
6. The mod has no pill for the permission mode and does not read the hint line (DEC-129). It shows no vim mode (DEC-127).
7. **The font check** (DEC-217). The mod checks at its start that the statusline font is set up on this Mac. Where it is not, the mod acts as if the option `statusline` is `off`, also while the switch is `on` at the scope. A person who clones a repo with the switch `on` in the shared project settings then sees no wrong glyphs.
   - **The check (agent's choice 197).** The font is set up when the record of the font build, `statusline-font.json`, is in the plugin data folder (R10.6). The setup writes that file when it installs the font (R11.6). The mod reads it today for the icons (R5.4), with `$.process.hookEnv()`, `$.fs.exists` and `$.fs.read`, so the check needs no new call. Not taken: a look for `Brain.ttf` in `~/Library/Fonts`. It needs a path of macOS and the home folder in the mod, and a font file in each test session.
   - **When (agent's choice 198).** The scope read of R9.5 reads the record, one time for each copy of the mod, and the icons use the same text. The result is fixed for one copy, as the values at the scope are (R9.6). So after the setup, the statusline shows from the next session. The gate read of R16.3 does not make this check: with the statusline off, no timer runs.
   - **What "off" means (agent's choice 199).** The same as the switch `off` at the scope: the options of the copy have `statusline` `off`. So the mod draws nothing, registers no hook of the focus (R16.14), starts no timer and no read, asks no address and sends no session-end message. A `statusLine` command of the person's own shows.
   - **The warning (agent's choice 200).** In `session.start`, after the scope read, the mod writes one line with `$.ui.log`:
     ```text
     The Brain statusline is on for this project, but its font is not set up on this Mac. Run /setup-brain to set it up.
     ```
     - The line comes only in this one case: the switch is `on` at the scope, the font is not set up, and a person is at the prompt (`e.isInteractive`).
     - `$.ui.log` appends one line to the transcript, drawn as a system notice and not sent to the model (type file). It is one call, it reaches the person with no model turn, and it works where the built-in guard stops the `classic.*` hooks (RES-272).
     - Not taken: a line for the agent in the session-start context of the plugin. It needs a second place that reads the three settings files, or the `classic.SessionStart` hook of the mod, and the person gets it only when the agent says it.
   - **How often (agent's choice 201).** The line comes one time for each start of the mod: one time for a session, and again after a reload of the mod by a change of an option in the user settings. An exact "one time for a session" needs one more state value, which stays through a reload.
   - **Known limits.** The record says that the font build ran for this config folder of Claude Code. A person who removes the font file by hand keeps the record and sees wrong glyphs. A second config folder has no record, so the setup must run there again. The record says nothing of the terminal config: a terminal that is not set up shows wrong glyphs, as before (R11.9).
   - **The tests (agent's choice 202).** The stand-in of seam 2 and each session of the screen test give the mod a record, as the setup does: the stand-in as its default answer, and the screen harness as a file in the plugin data folder of the throwaway config folder. That record has no list of codes, so each code counts as present (R5.4), as in the tests of today. One test at seam 2 and one case of a screen plan have no record: no pills, no hook of the focus, and the line of the warning.

### R2. The pills and their data

The pills, their parts and their segments are the ones of today's script (DEC-135). The logic of a pill decides if and how a part shows; an option only permits a part (DEC-135). The table names the source of each value. R16 says at which event the mod reads a source, and in which state value it keeps the answer; no draw reads a source (R16.1).

| Pill | Data | Source in the mod |
|---|---|---|
| Directory pill | The directory of the session | `$.session.cwd()`, in the session read (less than 1 ms, RES-272). |
| Repo pill | The project on its host, the branch, the state of the working tree, the pull request number | `$.vcs.detect()` for the remote (task 15), the branch, a linked worktree and a detached HEAD; `$.fs.exists` of `MERGE_HEAD`, `rebase-merge`, `rebase-apply`, `CHERRY_PICK_HEAD`, `REVERT_HEAD` and `BISECT_LOG` for an unfinished operation (RES-272). Pull request: R7. |
| Model pill | The model name, the effort segment, the fast segment, the progress icon of the weekly limit of the model | Name: `modelLabel` of `$.session.usage({breakdown: "summary"})`. Effort: R2.3. Fast mode: the `fast` row of `$.config.list()`. Progress icon: R6.4. |
| Context pill | The tokens of the context and the context window | `$.session.usage().context` (`tokens`, `window`); `tokens` is absent before the first answer (RES-272). |
| Usage pills `5h`, `7d`, `spend` | The share used and the reset time of each limit | `rateLimits` of `$.session.usage()`, kinds `five_hour`, `seven_day` and `spend_limit`. In fast mode the list is empty, so the mod takes the account data (R6). |
| Usage credits pill | The credits used this month, the monthly limit, the total segment and the reloads segment | The account data (R6). |

1. **When the mod reads git.** It reads the git state at the session start and at each reload of the mod, when the directory changes, at each `classic.FileChanged`, and each 5 seconds **(agent's choice)**. The `classic.FileChanged` hook acts while the option `statusline` is `on`, also after a reload, with no flag and no compare of the path (R16.10). `classic.*` hooks do not run where the built-in guard of a Team or Enterprise login loads (RES-272), so the 5-second read is necessary. `$.vcs.detect` costs 4 to 13 ms.
2. **The repo pill icon.** The icon shows the state of the working tree: main branch, branch, linked worktree, detached HEAD, merge, rebase, bisect, cherry-pick or revert (DEC-136, DEC-165). `statuslineRepoIconMain` has the value `host`: the GitHub logo for a project on GitHub, the git logo for a project on another host (DEC-165, point 3). The worktree icon is `nf-cod-worktree_small` (DEC-122).
3. **The effort level** (DEC-151, changed by DEC-187 and by R16.9). The newer of two notes gives it: the typed value `e.effort` of the last `turn.step` of the main conversation, and the text of the last draw of the live `Welcome` site, `props.model` (RES-307). The text names an effort level when it matches the strict pattern `^(.+) with (low|medium|high|xhigh|max) effort$` (RES-272; tested on 2.1.334). Before the first note, and when the newer note is a text that names no effort level, the mod uses this chain:
   1. The variable `CLAUDE_CODE_EFFORT_LEVEL`, when it holds one of the five effort levels. The mod reads it one time at the start **(agent's choice 84)**.
   2. Else the saved setting: `$.settings.read({ key: "modelSettings" })[<model id>].effortLevel`.
   3. Else `medium`, the default effort level of each model (DEC-187, RES-302).
4. **The fast segment** shows only while fast mode is on, its switch is on, and it has an icon or a label (DEC-166).
5. **A segment with data** (branch, effort, the three reset segments, total, reloads) shows while its switch is on and its data is there, with or without an icon and a label (DEC-166).
6. **The usage credits pill.** It shows by the logic of today: not when `cachedExtraUsageDisabledReason` in the config file of Claude Code says that extra usage is off (DEC-157). When the key is absent, the pill shows by the account data **(agent's choice)**. A person with no login gets no usage credits pill (DEC-157). The total segment shows the credits left; the reloads segment shows one reload with the label `reloads` (DEC-133 rule 6, DEC-163 point 5; `~/.claude/statusline.ts:718-724`).

### R3. Levels and limits

1. The levels are good, warning and critical (DEC-132).
2. **Context pill** (DEC-138, DEC-139): warning = the smaller of `statuslineContextLargeWindowWarningTokens` (200000) and `statuslineContextSmallWindowWarningPercent` (50) % of the window; critical = the smaller of `statuslineContextLargeWindowCriticalTokens` (400000) and `statuslineContextSmallWindowCriticalPercent` (80) % of the window. The start of auto-compact has no part in the rule.
3. **Usage pills:** warning from the warning limit of the pill (75 % by default, three keys, DEC-163 point 8). A usage pill has no level critical, as in the script (`~/.claude/statusline.ts:631-658`).
4. **Usage credits pill:** warning from 75 %, critical from 90 % of the money that the account can spend (DEC-137).
5. **A value that makes no sense** (DEC-139) **(agent's choice)**:
   - A number that is not finite, or below 0: the default.
   - A percent above 100: 100.
   - A warning limit above its critical limit: the warning limit takes the critical value, so the pill goes from good to critical.
   - The mod declares no `min` and no `max`, so a wrong number cannot stop the mod (DEC-134). A text in a number option still stops the full mod at the next start; the docs say so (RES-278).
6. **The colors of the level warning** (DEC-182): a pill at the level warning has the fill `#f58130`, the text and the used progress `#fff1e6`, and the free progress `#b85f22` (RES-303, part "Final reference (version 5.0)", table "The colors"). The colors of good and critical do not change. Colors stay no option (DEC-137).

### R4. Layout

The layout rules are DEC-133 with the changes of DEC-140, DEC-141, DEC-150, DEC-167 and DEC-178 to DEC-181. In short:

1. The mod measures at each draw from `e.props.columns` and `e.props.maxRows` (RES-279).
   - **The fixed cuts** (DEC-178, DEC-179, DEC-180) apply before the mod measures. The directory name, the repo name (the project on its host) and the branch name each have a switch and a length (R9). While the switch is `on`, a name that takes more cells than its length shows its first cells and `…` (U+2026, one cell), so that the name and the mark take exactly the length. The defaults are `on` and 20 cells.
   - The length counts cells. The cut does not split a character that takes two cells; that character goes too, and the name can take one cell less than the length **(agent's choice 26)**.
   - Before the cuts, a name keeps at most 30 characters that take no cell in a row; the characters after the 30th of such a run go. 30 is the limit of the Stream-Safe Text Format of Unicode (UAX #15). A real name has no such run, so it shows unchanged. Without this rule a name of combining marks takes no cell, and no cut and no step of R4.4 bounds it **(agent's choice 48)**.
   - A length that makes no sense **(agent's choice 25, from DEC-178)**: below 9, the cut takes 9, so the fixed cut never cuts shorter than the width cut (R4.4); not finite or below 0, the default; not a whole number, the whole number below it.
   - While the directory pill has the keyboard focus, `t` turns the fixed cut of the directory name off, so that the pill shows the full name. The cut comes back by itself 15 to 20 seconds after the key, and a second `t` before that time puts it back at once (R15.6, DEC-206). While the switch is `off`, the key `t` does nothing and its hint does not show (DEC-207).
2. One row while possible. Before the right group moves to a second row, these steps apply, each to all pills with a progress bar at one time (DEC-133):
   1. The pull request number goes.
   2. Step 1: each progress value goes.
   3. Step 2: the total segment shows only the amount; the reloads segment shows only its label.
   4. Step 3: each progress bar goes; the pill shows its progress icon and its label. The segments stay. A pill whose icon option holds a person's own icon or `none` keeps that icon, because the person chose it in place of the progress icon **(agent's choice)**.
3. Then the right group moves to a second row. Each row is measured alone, and its steps start again (DEC-133 rule 3).
4. A row that is still too wide hides parts in a fixed order (DEC-133 rule 4, DEC-150, DEC-167):
   - Right row: the segments `reloads` and `total`; the usage credits pill; the reset segment of the spend pill; the spend pill; the reset segment of the usage pill `7d`; the usage pill `7d`.
   - Left row: the branch name is cut to at least 8 characters and `…`; the branch segment goes; the directory name is cut to at least 8 characters and `…`; the effort segment goes.
   - This width cut uses the mark `…` (U+2026, one cell), as the fixed cut does (DEC-178). It starts from the name as the fixed cut left it, and it cuts a name that already ends in `…` further, with one mark only.
   - A name of 9 cells or fewer is not cut by the width cut: 8 characters and `…` are not shorter (DEC-178, which changes the 11 characters of DEC-150).
   - The width cut counts cells, as the fixed cut does: "8 characters" is 8 cells. It does not split a character that takes two cells; that character goes too, and the name and the mark can take 8 cells **(agent's choice 45)**.
   - The repo name has no width cut. Its fixed cut bounds it, and the hide order of the left row stays (DEC-179).
5. A pill that still does not fit is hidden whole, from the right end of its row, in each row at each height (DEC-141 reading 2). When no pill fits, the row is empty **(agent's choice)**.
   - **The place of each group** (DEC-181): in one shared row, the left group starts at the left edge and the right group ends at the right edge, with at least 2 cells between the groups, the gap between two pills of one group (`mod/statusline/layout.ts`, `GAP`). When the right group moves to a second row, it starts at the left edge of that row, as the left group does.
6. Rows (DEC-140, DEC-161): an empty row follows each pill row. With `maxRows` of 4 or 5 the layout uses the rows that the width needs (2 or 4). With 2 or 3 one pill row and its empty row. With 1 one pill row. With 0 nothing. In the one shared row the right list goes first, then the left list (DEC-141 reading 9). While the statusline has the keyboard focus, the hint row adds rows by R15.4.
7. An option that hides a part comes first; a step hides only a part that still shows (DEC-133).
8. Known limit: an open task list in an idle session cuts rows with no signal to the mod. The docs name it, with Ctrl+T as the way out (DEC-162).

### R5. Icons

1. An icon option takes (DEC-136, DEC-172):
   - a name of the Nerd Fonts cheat sheet, with its `nf-` prefix, such as `nf-dev-git_compare`;
   - a code of the cheat sheet: 4 or 5 hex digits, with or without `U+` or `0x`, upper or lower case, such as `e725` **(agent's choice for the form)**;
   - `none`;
   - `progress`, for a pill that can have the progress icon (model, context, the usage pills, the usage credits pill);
   - `host`, for `statuslineRepoIconMain` only.
2. The mod finds the source code of a name in the name list of Nerd Fonts, which Brain ships (DEC-159). A code value needs no list lookup, but must be a code in the list.
3. **The copy code.** The statusline font holds a copy of each icon at its own code (DEC-172). The rule **(agent's choice, from RES-291 B2 and B3)**:
   - a source code from U+F0000 (the `md` set): `C + 0x14000`, that is `0x100000 + 0x4000 + (C & 0xFFFF)`, which gives U+104001 to U+105AF0;
   - each other source code: `0x100000 + (C & 0xFFFF)`, which gives U+1023FB to U+102B58 and U+10E000 to U+10F533.
   - The build stops with an error when two copies get the same code, or a copy gets a code of a shape of R10.3 or of a glyph set of R15.9.
4. **A value that the mod cannot use** (DEC-136, DEC-159 consequences) **(agent's choice)**:
   - an empty text: the default of the option;
   - a name or code that the list does not hold: the default of the option;
   - `progress` or `host` on an option that does not take it: the default of the option;
   - a code that the person's built font does not hold: the default of the option. The font build writes the list of the codes that it copied (R10.6). With no such file the statusline is off (R1.7, DEC-217). With a record that has no list of codes, or a list that the mod cannot read, the mod takes each code as present.
5. The name list is a file of the plugin, read with `$.fs.read` at the start of the feature, as `name code` lines (about 250 KB, under the limit of 4 MiB). A mod cannot import JSON (RES-291 B3). It carries the copyright and permission notice of Nerd Fonts (MIT), in `licenses/` (DEC-159). The plan proves the read with `claude plugin validate` and a session (DEC-159 consequence).

### R6. Account data

1. **When the mod asks.** Only while `statusline` and `statuslineAccountData` are `on` (DEC-125, DEC-131), with a handle of kind `bearer` from `$.session.authorize()` (DEC-157), and while `CLAUDE_CODE_DISABLE_NONESSENTIAL_TRAFFIC` is not set (RES-284: the fetch is refused then, so the mod does not try).
2. **The two addresses** (RES-275):
   ```text
   https://api.anthropic.com/api/oauth/usage
   https://api.anthropic.com/api/oauth/organizations/<org>/prepaid/credits
   ```
   - The request: `$.http.fetch(url, { auth: handle, headers, timeoutMs: 15000, redirect: "manual" })`, with `anthropic-beta: oauth-2025-04-20` and `user-agent: brain-statusline/<version>`. No request sends the client name of Claude Code (IDEA-022 Constraint).
   - The organization id comes from `oauthAccount.organizationUuid` in `.claude.json` of the config folder (`CLAUDE_CONFIG_DIR`, else `HOME`) (RES-284 §1).
   - When `ANTHROPIC_AUTH_TOKEN` or `CLAUDE_CODE_OAUTH_TOKEN` is set, the token can belong to another account than `.claude.json`. Such a session takes no part in the account data (DEC-188): it asks neither address, it reads and writes no shared file (R6.5), and its pills act as with no account data (R6.7).
3. **Rates** (DEC-156): the usage address one time each 30 minutes; the credits address one time each 5 minutes; after a status 429, a wait of 1 hour for that address. All sessions of one config folder share one file (R6.5). The rates are constants.
4. **The weekly limit of the model** (RES-294) **(agent's choice for the exact match)**:
   1. An entry of `limits` with `scope.model.id` as a text that equals `$.session.model()`: that entry.
   2. Else an entry with `group` `weekly` and a text `scope.model.display_name` whose lower-case form is one of the words of the model id split at `-` (`Fable` matches `claude-fable-5-2`).
   3. Else no model entry: the progress icon shows the weekly limit for all models, as the script does (RES-294 part 4). That limit has two sources, in the order of the script (`~/.claude/statusline.ts`, line 558): first `seven_day` of `rateLimits`, which Claude Code keeps current, then the account data, which a session in fast mode needs **(agent's choice 46)**.
   4. An entry of a `kind` that the mod does not know, and an entry whose `scope` has no `model`, are ignored.
   With no account data the progress icon shows the `seven_day` limit of `rateLimits`; with no limit at all, the robot icon (DEC-157, DEC-141 reading 8).
5. **The shared account data** (DEC-156, DEC-195) **(agent's choice for name and fields)**: the store value `statuslineAccount` of the plugin, written with `$.store.set` and `ifVersion` (R16.6). The other rules of R6 say "the shared file" for it.
   - Fields: for each address, `askedAt`, `waitUntil` and the parts of the answer that the pills use (`answeredAt` with the figures). No token, no handle and no account id beyond what the pills need. The organization id is not stored.
   - Absent: the mod takes it as empty. The first write is the claim of a session before it asks, not the answer: without the claim, the sessions cannot share one rate (task 21).
   - Two sessions that write at one time: the write with the older version gives `isSet: false`, and that session reads the value again before it asks (RES-308, run s1).
   - Until the task that moves it is built, the value is the file `statusline-account.json` in the data folder of the plugin (`CLAUDE_PLUGIN_DATA`), written with `$.fs.write` and `ifVersion`. A file that is absent, empty, part-written or not readable counts as empty **(agent's choice 82)**.
6. **Old data** (DEC-157): saved credits amounts show for 2 hours, saved usage figures for 9 hours. After that, the pills act as with no account data. No pill shows a mark for missing or old data.
7. **No account data** (DEC-157): the pills act as the script does today; table in DEC-157. Three cases count as no account data at once, also while the shared file holds figures of another session: a session with no login and `statuslineAccountData` `off` **(agent's choice 47)**, and a session with a token variable (R6.2, DEC-188).
8. The README and the docs say which addresses the mod asks, how often, with which login, and how to turn it off (DEC-125).

### R7. Pull request number

1. While `statuslinePullRequest` is `on`, the mod runs `git ls-remote origin 'refs/pull/*/head' 'refs/pull/*/merge'` with `$.process.run` (DEC-127, RES-276).
2. The number is the N whose `head` commit is the commit of the remote branch (`refs/remotes/origin/<branch>`). It shows only when N also has a `merge` ref (an open pull request).
3. The mod reads at the session start, at a change of the branch, and each 5 minutes **(agent's choice)**. One read takes about 1 second, almost all of it network (RES-276). The store keeps the number of each working tree (R16.6): an entry of the same branch and remote shows at once, and no read starts while that entry is younger than 5 minutes.
4. A project that is not on GitHub, a failed read, or no match shows no number. Known limits: an open pull request with a conflict can have no `merge` ref; a merged one reads as not open (RES-276).

### R8. Session-end message

1. The mod sends the message only while `statusline` and `statuslineSessionEndMessage` are `on` (DEC-145), also in screen reader mode (DEC-161).
2. The mod checks the context tokens in a `turn.step` hook and in a `session.measure` hook (DEC-144, RES-283). When the tokens get to the critical limit of R3.2 and the flag is not set, it calls `$.session.append({ message: { type: "user", content: [{ type: "text", text }] } })` with no `name`, so nothing shows on the screen (RES-283).
3. The text is the text of DEC-177, with `{used}`, `{window}` and `{limit}` filled. `{limit}` is the critical limit of R3.2 at that moment. The text is fixed and no option.
4. The flag is a `$.state` value with `lasts: "transcript"` (DEC-144). The mod clears it at `session.compact`. `/clear` clears it by itself. After a compaction the message is ready again only from the first token count that differs from the count before the compaction, so that an old count cannot send it again at once **(agent's choice 24)**.
5. Known limit **(agent's choice to accept it)**: no call removes a note that waits. A note that waits when a compaction comes can reach the agent after the compaction with old figures (DEC-144). The note says the figures of the moment it was made, so the agent can see that.

### R9. Options

1. The option list is the table of DEC-165 with the six options of DEC-178 to DEC-180: 85 options (34 picks, 39 free texts and 12 numbers). The key, the title, the kind, the values and the default of each option are as in that table. DEC-172 adds the code form to each icon option. The six new options, each a detail row of `/config` (DEC-152):

   | Key | Title | Kind | Values | Default | Decision |
   |---|---|---|---|---|---|
   | `statuslineDirectoryCut` | Statusline directory cut | pick | `on`, `off` | `on` | DEC-178 |
   | `statuslineDirectoryCutLength` | Statusline directory cut length | number | a number of cells | `20` | DEC-178 |
   | `statuslineRepoCut` | Statusline repo cut | pick | `on`, `off` | `on` | DEC-179 |
   | `statuslineRepoCutLength` | Statusline repo cut length | number | a number of cells | `20` | DEC-179 |
   | `statuslineRepoBranchCut` | Statusline repo branch cut | pick | `on`, `off` | `on` | DEC-180 |
   | `statuslineRepoBranchCutLength` | Statusline repo branch cut length | number | a number of cells | `20` | DEC-180 |

   The keys are the agent's choices inside DEC-178 to DEC-180; the titles follow the rule of DEC-165 (the words of the key, in order) **(agent's choice 27)**.
2. Each option is one declared flat key in `userConfig` of `.claude-plugin/plugin.json` (DEC-142). A pick is `type: "string"` with `options`; a free text is `type: "string"`; a number is `type: "number"` with no `min` and no `max` (DEC-134, RES-278).
3. The rows are in the order of the table of DEC-165 **(agent's choice)**: the 5 main switches first, then the pills in the order of the screen, and in each pill its switch, icon, label, progress bar, progress value, segments and limits. Each cut switch and its length come right after the label of their pill or segment: the directory cut after `statuslineDirectoryLabel`, the repo cut after `statuslineRepoLabel`, the branch cut after `statuslineRepoBranchLabel` **(agent's choice 27)**.
4. One source file holds the table, with a definition for each option (R12). A generator writes the `userConfig` block from it; `bun run check` fails when the block differs **(agent's choice)**.
5. **The options at the scope** (DEC-215). The second argument of `register(on, options)` holds the values of the user settings, of `--settings` and of the managed settings, with each default (RES-267). Claude Code leaves an entry of the project settings and of the local settings out of it. The mod reads those entries itself:
   - **The scope read (agent's choices 179 and 240).** One time for each copy of the mod, the mod makes four reads at one time: `$.settings.read({ source, key: "pluginConfigs" })` with the source `project`, `local`, `flag` and `policy`. `session.start` starts the read. A draw of the `StatusLine` site that comes first starts it in its place. `session.start` and each draw wait for it. `register` has no `$`, and `session.start` is the first hook that has it (RES-317, P1).
   - **The order (agent's choice 240, in the place of choice 180).** The values are the `options` of `register`, which hold the user settings, and over them the entry of the plugin in each source: the local settings over the project settings, and `--settings` and the managed settings over the two. That is the order of Claude Code. The mod does not use the read with no source, the merge of Claude Code: since 2.1.353 that merge leaves out `pluginConfigs` of the project settings and of the local settings, and the read of each source still gives it. The reads `project` and `local` also tell R9.8 which file sets an option.
   - **The entry (agent's choice 181).** The mod reads the entry with the key `brain@acmelabs`, the id of the release, and the entry `brain@inline`, the id of a plugin that `--plugin-dir` loads. A value of `brain@inline` wins. The mods API gives the mod its name, not the name of its marketplace (RES-317).
   - **Each option follows the scope (agent's choice 182),** not the switch `statusline` only. DEC-215 says "a value there applies in that project". The read and the merge are the same code for one option and for 85. The cost of "each option" is in `/config`: a row shows and changes the value of the user settings (R9.8), for 85 rows and not for one. A shared project file can then set each option for each person who clones the repo, such as `statuslineAccountData`.
   - **A wrong value (agent's choice 184).** A value of a project or local file gets the rules of the mod: R3.5 for a number, R5.4 for an icon, and the default for a pick that is not in its list. Such a value never stops the mod, also not a text in a number option: Claude Code checks only the values that it gives to `register` (RES-267). An entry that is no object, and an `options` value that is no object, count as absent. When a read fails, the mod uses the `options` of `register` and writes one line to the debug log.
   - **Before the read ended (agent's choice 186),** each other hook uses the `options` of `register`. So with the switch only in a project or local file, an event of the first moments of a session is not noted, as with a closed gate (choice 97). The reads of the start function give each value. The effort level shows the chain of R2.3 until the next note.
   - **The font check** (R1.7, DEC-217) is a part of the scope read. Where the font is not set up, the options of the copy have `statusline` `off`.
   - Each rule of this spec that says "the option" or "the options" means the value at the scope, after the font check.
6. A change of an option in the user settings reloads the mod, and `session.start` runs again (RES-278, RES-290). The start function of the feature must be safe to run again: it starts one timer, and it reads the shared file again. Each new copy of the mod makes the scope read again.
   - **A change of a project or local file (agent's choice 183)** does not reach a running copy of the mod. The values at the scope are fixed for one copy, as the `options` of `register` are. Claude Code does not reload the mod at such a change, and the mod has no call that reloads it (RES-317, P2). The change applies at the next start of the mod: a new session, or a reload by a change of an option in the user settings. The setup says so in its last message (R11.9).
   - Not taken: the mod follows the change in the running session. Claude Code raises `classic.ConfigChange` 1.1 s after the write (RES-317, P2), so the mod can read again. But the hooks of the focus are registered by the switch (R16.14), and the type file names only `register` and `session.start` as places for `on`. A switch that goes to `on` in a running session then gives pills with no keyboard focus.
7. `/config` hides each row except the 5 rows that DEC-165 marks as visible, while `statuslineAllOptions` is `off`. A `config.describe` hook answers `isHidden: true` for the other 80 rows (DEC-152, RES-290).
8. **`/config` and an option that a project or local file sets** (DEC-152, DEC-215). Claude Code owns the value of a row. A row shows the value of the user settings, of `--settings` or of the managed settings, and a change in the menu goes to the user settings (RES-267). A `config.describe` hook can change the label, the help text and the hidden flag of a row, and not its value (type file, `ConfigDescribeInput`).
   - So for a row whose option the project settings or the local settings set, the hook adds one sentence at the end of the help text **(agent's choice 189)**:
     ```text
     In this project, <file> sets this option to <value>. A change here goes to your user settings.
     ```
   - `<file>` is `.claude/settings.local.json` or `.claude/settings.json`: the higher one that sets the option.
   - The hide rule of R9.7 does not change. The docs say the same for each option (R12.4).

### R10. Font build

1. A Bun script of the plugin builds the font on the person's machine (DEC-124). It reads and writes the font tables itself, with no library (RES-274 option b). It writes the tables `OS/2`, `cmap` (formats 4 and 12), `glyf`, `head`, `hhea`, `hmtx`, `loca`, `maxp`, `name` and `post`, each on a 4-byte boundary.
2. **Input:** Google Sans Code Nerd Font of Nerd Fonts 3.5.0 or newer (DEC-122, DEC-124). Metrics from the Mono file of the person's terminal style; icons from the non-Mono file (RES-274). A source with no U+EC7D or with a composite glyph stops the build with a message.
3. **The statusline font `Brain`** (DEC-158) holds:
   - the dividers at U+E0D6 and U+E0D7 and the progress bar pieces at U+16D8 to U+16DB, as `build-font.py` draws them today;
   - the progress icon steps at U+16A1 to U+16B4 (fill) and U+16C0 to U+16D3 (track);
   - a copy of each icon of the Nerd Font at its copy code (R5.3, DEC-159);
   - the glyph sets of the keyboard focus and the dialogs (R15.9).
4. **Size and place** (DEC-124, DEC-136, DEC-154): each icon is scaled by `min(cap height / icon height, 1700 / icon width)` and centered on x 600 and on the middle of a capital letter. The text, the icons, the progress icon and the progress bar sit on that one center line (DEC-154; the bar moves from 680 to 716 units). The build copies the x-height of the person's terminal style, so Ghostty scales the mapped font by exactly 1 (RES-274).
5. **The full font `Brain Mono`** is gone (DEC-211). It was only for Apple Terminal, which the cut of DEC-210 removes. The build writes one font, `Brain`.
6. **Output:** the build writes the font to a temporary name and renames it (RES-291 A4). It removes each older file with the same family name. It writes `statusline-font.json` into the data folder of the plugin with the Nerd Fonts release of the source and the list of copied codes (R5.4) **(agent's choice)**.
7. The plugin ships no font file and no glyph (DEC-124).

### R11. Setup

The setup is a reference file of setup-brain, `skills/setup-brain/STATUSLINE.md`, which the skill reads in full only on Claude Code: after a yes to its offer, or for a statusline request (DEC-130, DEC-216). The steps with a fixed result are Bun scripts that the skill starts. The setup asks only the questions of R11.1: one yes covers each write of the setup (DEC-216, which changes DEC-130, DEC-149 and DEC-212). Each question goes through ask-user-question, and it is one or two short sentences. The setup is for macOS, and for Ghostty and iTerm2 only (DEC-210, DEC-211).

1. **The flow** (DEC-216):
   1. `/setup-brain` runs its repo steps, as before.
   2. **The offer.** At its end, setup-brain asks one question, with the options `Yes` and `No`:
      ```text
      Enable the Brain statusline?
      ```
      On a no, the report says in one line that "set up the statusline" starts the setup later.
   3. On a yes, the setup looks for a statusline of the person's own. With one, it asks one more question (R11.3).
   4. The terminal question, and one install question for each picked terminal with no app (R11.4).
   5. The setup then runs each step with no more question: the Nerd Font (R11.5), the font (R11.6), the terminal config (R11.7), the switch and the focus key (R11.8).
   6. The last message (R11.9).
   - **When setup-brain makes the offer (agent's choice 190):** the host is Claude Code, the run is no `--check`, the checks of R11.2 pass, and one of these two holds: the switch is not `on` at the scope of this project, or the font is not set up (R1.7, DEC-217). When a check fails, the report says the reason in one line, and setup-brain asks nothing. When the switch is `on` and the font is set up, the report says that the statusline is on. Setup-brain stores no answer: after a no, its next run makes the offer again.
   - **A person who has the switch already** (DEC-217), such as after a clone of a repo with `on` in the shared project settings: the offer comes, because the font is not set up. After a yes the setup runs as for each person. Its write of the switch changes nothing. The setup makes the check of R1.7 itself: the settings script says if the record `statusline-font.json` is in the plugin data folder.
   - **The request "set up the statusline"** starts the same flow at step 3. The request is the yes of the offer.
   - **The other branches** of the reference file: turn the statusline off; build the font again after a Brain update or a new Nerd Fonts release; a question about one option. "Turn it off" and "build the font again" ask no question: the request is the yes **(agent's choice 193)**.
   - **Turn off** writes the switch `off` into the settings file of the install scope (R11.8). When the settings of a higher scope still set `on`, the last message names that file. The setup removes its binding of the focus key only for an install of the scope `user`. For another scope the binding stays, because one `keybindings.json` serves each project **(agent's choice 195)**.
   - **Gone by DEC-216:** the branch "put the old statusline back", the file `brain-statusline-previous.json`, and the script commands `move-out` and `move-back` with their tests. No release has them, so no person has a kept command (DEC-211 removed unused code in the same way). Gone too: the plan question (DEC-149), and each question before one write.
2. **Checks first:** the host is Claude Code (DEC-131); `claude --version` is 2.1.335 or newer, else the setup tells the person to update and stops (DEC-218, which changes DEC-147); the platform is macOS, else the setup says that macOS is the only supported platform and stops (DEC-211).
3. **A statusline of the person's own** (DEC-216, which changes DEC-128 and DEC-163 point 10). The setup reads each `statusLine` entry with its scope.
   - With an entry of the user settings, the project settings or the local settings **(agent's choice 191)**, it asks one question, with the options `Yes` and `No`:
     ```text
     You already have a statusline. Show the Brain statusline in its place here?
     ```
     The option `Yes` says: "Yours is not removed. It shows where the Brain statusline is off." The option `No` says: "Nothing changes." On a no, the setup stops and changes nothing.
   - The setup moves, changes and removes no `statusLine` entry. The mod draws over the command where the statusline is on (R1.3), and the person's own statusline shows in each other project.
   - With an entry of the managed settings, the setup asks nothing. It says that an administrator set a statusline and that the mod draws nothing over it, and it stops.
4. **Terminals** (DEC-148, DEC-210, DEC-212): the setup does not look for installed terminals, so the terminal question of DEC-212 stays, as one short question **(agent's choice 196)**, with the options `Ghostty`, `iTerm2` and `Both`:
   ```text
   Which terminal do you use for Claude Code?
   ```
   - With another answer, no terminal is picked, and the setup does not enable the statusline.
   - The last message, not the question, tells the person that the statusline shows wrong glyphs in a terminal that is not set up (DEC-149 consequence).
   - **The check:** the setup looks only for the app of a picked terminal, in `/Applications` and in `~/Applications` **(agent's choice for the two folders)**.
   - **A picked terminal with no app:** the setup asks one question, with the options `Yes` and `No`: `<app> is not installed. Install it with Homebrew?` On a yes it runs the Homebrew command of the app, `brew install --cask ghostty` or `brew install --cask iterm2`, and then the check again. On a no it does not configure that terminal. With no Homebrew on the machine it asks no install question: it names the download page of the app and does not configure that terminal (DEC-212 point 4).
   - The install runs after its own yes and before the steps of R11.5, because the write of the iTerm2 profile reads the settings file of an installed iTerm2. The last message names each install that the run made **(agent's choice 133, changed)**.
   - When no picked terminal has its app, the setup does not enable the statusline. That is the case after a no to the install of the only picked terminal.
   - Gone by DEC-210, DEC-211 and DEC-212: the search for installed terminals, the rule for one found terminal (DEC-201), and the setup for kitty, for Apple Terminal and on Linux.
5. **The Nerd Font:** the setup looks for an installed Google Sans Code Nerd Font of release 3.5.0 or newer in `~/Library/Fonts` and `/Library/Fonts` (DEC-211). Without one it downloads release 3.5.1 from the Nerd Fonts releases on GitHub, with a check of the SHA-256 of that release, and extracts it with the system `tar` (RES-274 §5). It asks no question for the download: the yes of the offer covers it (DEC-216), and the last message names it.
   - **The Nerd Font file for iTerm2 (row 84, DEC-219).** The download is in the plugin data folder, and no font folder of macOS has it. iTerm2 takes the two round ends of a pill from this font (R11.7), and it finds a font only when macOS has it. So with iTerm2 picked, the font install of R11.6 also puts the one `terminal` file of the chosen style into `~/Library/Fonts`, before the write of the iTerm2 profile. The yes of the offer covers the write, and the last message names the file.
     - The install asks the font system for the family of the `terminal` file. With a file of that family, the font is there, and the install writes nothing **(agent's choice, row 84)**.
     - A file of the same name that is in `~/Library/Fonts` already stays as it is. After the copy, the install waits until the font system gives the file, as for `Brain.ttf`. When it does not in time, the setup goes on, and the last message says that iTerm2 can show a box at each pill end **(agent's choice, row 84)**.
     - The person who picks only Ghostty gets no such file: Ghostty draws the round ends itself. The setup text gives the flag `--iterm2` to the font install only with iTerm2 picked, and in "build again" only when the profile file of the setup exists **(agent's choice, row 84)**.
6. **The font install:** the font goes to `~/Library/Fonts` (DEC-211). The setup changes a terminal config only after Core Text, the font system of macOS, finds the font (DEC-158, RES-291 A2).
7. **The terminal config,** one map for the codes U+16A0-U+16DF, U+E0D6-U+E0D7 and U+100000-U+10FFFF to `Brain` (DEC-159), and for the four ranges of the glyph sets of R15.9: U+1400-U+167F, U+2C00-U+2C5F, U+2C80-U+2C85 and U+A640-U+A666 (RES-303, `final/ghostty-config-r89font` lines 29 to 39). The last message tells the person the consequence of R15.10 **(agent's choice 193)**:
   - Ghostty: `font-codepoint-map` lines (RES-269).
   - iTerm2: the Special Exceptions of the profile, with the non-ASCII font option (RES-269). The way to write them is a task of the plan.
   - **The round ends of a pill in iTerm2 (row 84).** The ends are U+E0B4 and U+E0B6, outside the codes of `Brain`. Ghostty draws these two codes itself. iTerm2 takes them from a font, and Monaco, the font of a new profile, does not have them: at Peter's setup test each end was a box with "?". So the iTerm2 profile also has one Special Exception for each of the two codes, to the Nerd Font of R11.5: the `terminal` file of the chosen style. Peter approved this fix.
     - The script gets the name of the font from that file: its PostScript name, name ID 6, such as `GoogleSansCodeNFM`. iTerm2 gives the font name of a Special Exception to `NSFont(name:size:)`, which reads that name **(agent's choice, row 84)**.
     - A Special Exception of the person's profile is cut at the two codes, as at the codes of `Brain` **(agent's choice, row 84)**.
     - iTerm2 finds the font only when macOS has it. After a download it is in no font folder, so the font install puts the file there (R11.5; row 84, DEC-219).
     - The Ghostty config does not change. The two other codes that the mod draws outside the codes of `Brain`, the spacer U+2800 and the cut mark U+2026, need no entry: from Monaco, macOS gives Apple Braille for U+2800, and Monaco has U+2026.
   - kitty and Apple Terminal: gone (DEC-210, DEC-211).
   - Before each write the setup keeps a copy of the old file. It removes the old lines of Peter's font "Statusline Bar 18" in the same write, because one code maps to one font (DEC-158). It removes no old font file `StatuslineBar*` and asks no question for them: they stay, and the last message names them **(agent's choice 194)**.
   - The font file, the terminal config and the key binding have one place on a Mac, so they do not follow a scope (DEC-215). A statusline of the person's own that uses the codes of this map shows them in the font `Brain`, in each project.
8. **Enable** (DEC-215, which changes DEC-153): the setup sets only `pluginConfigs["brain@acmelabs"].options.statusline`, and it writes only `on` or `off`. It writes the settings file of the scope where the plugin is installed:

   | Install scope | The settings file |
   |---|---|
   | `user` | `settings.json` in the config folder of Claude Code |
   | `project` | `.claude/settings.json` of the project |
   | `local` | `.claude/settings.local.json` of the project |

   - With Brain installed for a project, the setup changes no user setting. The write keeps each other key and value of the file, and it makes the folder `.claude/` and the file when they are absent.
   - **The risk of the project file:** it is shared, so the switch there turns the statusline on for each person who clones the repo and has Brain, also with no statusline font. Peter decided for this file (DEC-217). The font check of R1.7 covers a person with no font: the mod stays off there and names `/setup-brain`.
   - **The install scope (agent's choice 192).** The settings script reads `claude plugin list --json`. It takes each enabled install with the id `brain@acmelabs`: of the scope `user` or `managed`, and of the scope `project` or `local` whose `projectPath` is this project. With more than one, the first of `local`, `project`, `user` and `managed` decides. For `managed` the setup writes the user settings: it cannot write the managed settings. With no such install, such as a plugin that `--plugin-dir` loads, the setup stops and says so.
   - **The focus key** (DEC-186; IDEA-022 Notes, rows 84 and 85): the setup writes one binding to `keybindings.json` in the config folder of Claude Code, with no question (DEC-216): `"ctrl+x s": "command:statusline-focus"` in the `Chat` context. A mod cannot declare a key binding, so the setup writes it (RES-301 point 7).
   - Before the write the setup keeps a copy of the old file. When `ctrl+x s` is already bound to another action, the setup writes no binding and changes none. The last message names that action and the line that binds the focus key **(agent's choice 194, which changes choice 30)**. The branch "turn it off" removes the binding that the setup wrote, and no other line, as R11.1 says **(agent's choice 30)**.
   - With that binding goes what the setup made for it: a `Chat` block that then has no binding and no other key, and a file that then holds only an empty `bindings` list, after a copy. So a start with no file ends with no file **(agent's choice 49)**.
   - A `keybindings.json` that is empty, is not plain JSON or has another form than the docs give gets no binding, and the file stays as it is. The setup goes on with its other steps, and the last message says it **(agent's choice 50, changed)**.
   - A binding of `ctrl+x` alone, and a binding of `ctrl+x s` in another context, do not stop the write. The last message names each one **(agent's choice 51, changed)**.
9. **The last message** tells the person (DEC-216):
   - Each file that changed, each copy of an old file, each download and each app that the setup installed.
   - What stayed as it is: a `statusLine` command of the person's own, a binding of `ctrl+x s` that another action holds, and old `StatuslineBar*` font files.
   - The statusline and Ctrl+X S work from the next Claude Code session in this project, not in the session that ran the setup: the mod of that session started with the switch off (row 84).
   - The settings file that holds the switch. For a project or local file: the statusline shows in this project, and in no other project (R9.6).
   - Open a new terminal window after the first setup, and start Claude Code in this project there. Restart the terminal after a later build, which ends each program in it, a Claude Code session too (DEC-158). The message says how to restart: quit the terminal app, for example with Cmd+Q, open it again, and start Claude Code in this project (row 84).
   - The Nerd Font file that the setup put into `~/Library/Fonts` for iTerm2, by name (R11.5; row 84, DEC-219). When macOS did not give that font in time, the message says that iTerm2 can show a box at each pill end.
   - A terminal that is not set up shows wrong glyphs. In a terminal that is set up, real text of the four ranges of R11.7 shows statusline shapes (R15.10).
   - Press `Esc` in the options dialog of Claude Code to keep each default live (DEC-153). In the next session, Ctrl+X S gives the statusline the keyboard focus (row 84).
10. **The line of the final report** is gone (DEC-216). The repo setup of setup-brain named the statusline setup there while `statusline` was not `on` (DEC-130). The offer of R11.1 takes its place.
11. The description of setup-brain names the statusline, so that "set up the statusline" or "turn the statusline off" reaches the skill (DEC-130). It does not name an old statusline (DEC-216). The words are set in the plan. No evaluation runs with a real model (DEC-210).

### R12. Docs and the definition of each option

Peter's requirement (DEC-165, point 4): each option has a definition that says clearly what it is and what it does, in the docs that setup-brain loads step by step and in each place that documents the options for users.

1. One source holds each definition: the option table of R9.4. A generator writes it to each place, and `bun run check` fails when a place differs **(agent's choice)**:
   - the `description` of each `userConfig` field, which `/config` and the options dialog show;
   - `skills/setup-brain/statusline/OPTIONS.md`, which `STATUSLINE.md` reads only when the person asks about an option;
   - the option part of `docs/statusline.md`, the user doc.
2. Each definition says, in plain words:
   - what the option changes on the screen, and in which pill or segment;
   - each value and what it does; for an icon option the name form, the code form and `none`, and `progress` or `host` where they apply;
   - the default, and that an option not in `settings.json` has its default;
   - for a limit: its unit, which window size it is for, and that for each level the limit that comes first decides. With the defaults the percent limits decide up to a window of 400K tokens for warning and 500K for critical (DEC-165 consequence of point 4);
   - for a cut length: its unit (cells), the mark `…`, the least length 9, and that in a row that is too wide the width cut can cut the directory name and the branch name further (R4);
   - that the logic of the pill still decides if a part shows (DEC-135);
   - what a wrong value does (R3.5, R5.4, RES-278).
3. A repo test checks each definition: it is present, it names each value of a pick, and it names the default.
4. `docs/statusline.md` also holds: the two minimum versions, 2.1.335 for the statusline and 2.1.271 for the plugin (DEC-147, DEC-218); the account data requests (R6.8); the known limits (R4.8, R7.4, R8.5); the font need (DEC-131); what the mod does with a `statusLine` command of the person's own (R1.3, DEC-216); the scope of the options, the settings file that the setup writes, and what `/config` shows for an option of a project or local file (R9.5, R9.6, R9.8, DEC-215). The README gets a short part that points to it.

### R13. The default look check

With each option at its default, the mod draws the same pills as `~/.claude/statusline.ts` for the same input (DEC-166). The check is a repo test:

1. A capture tool (Peter's machine only) runs the script for each case with a fixed JSON input, `STATUSLINE_COLUMNS` for the width, and `HOME` set to a throwaway folder that holds a fixture `statusline-credits.json` and `.claude.json`, in a throwaway git repo. It turns the output into cells (character, foreground, background) and saves them as golden files in the repo. It never reads Peter's own data files.
2. The test gives the same inputs to the layout of the mod through its stand-in API and compares the cells.
3. It compares an icon by its icon name, not its code: the codes differ by R5.3.
4. The cases cover: each pill and segment; each state of the repo pill; each level; fast mode; no account data; old account data; each width step and each hide step; one and two rows.
5. The exceptions are explicit in the test, each with its decision. The test fails on any other difference:

| Exception | Decision |
|---|---|
| A linked worktree shows `nf-cod-worktree_small` | DEC-122 |
| The context pill on a small window: warning from 50 %, critical from 80 % | DEC-138 |
| The reloads segment has the label `reloads`, not `auto` | DEC-133, DEC-163 |
| No vim mode text; the pull request number has no review state | DEC-127 |
| No usage credits pill for a person with no login | DEC-157 |
| Credits amounts stay for 2 hours, not 1 | DEC-157 |
| Usage figures stay up to 9 hours; the script drops all account data after 1 hour | DEC-157 |
| The steps, the hide order and the width cut with `…` in a narrow row | DEC-133, DEC-140, DEC-141, DEC-150, DEC-167, DEC-178 |
| The rows in a low terminal | DEC-140, DEC-161 |
| The effort segment shows `medium` before the first turn when no other source gives an effort level | DEC-151, DEC-187 |
| The fixed cut: a directory name, a repo name or a branch name longer than 20 cells shows 19 cells and `…` | DEC-178, DEC-179, DEC-180 |
| A pill at the level warning has the fill `#f58130`, the text and used progress `#fff1e6` and the free progress `#b85f22` | DEC-182 |

The center line of the progress bar (DEC-154) is in the font, not in the cells; Peter checks it at the font checkpoint.

### R14. The tests that did not run, and when they run

DEC-170 left these tests to the spec and the plan. Each test with Peter's login, with a real model or in fast mode needs his approval at its time (IDEA-022 standing rules). The raw usage answer of RES-294 stays in the scratch folder until the build is done, and a repo test uses a made-up answer with the same structure (DEC-171).

| Test | Source | When | Needs |
|---|---|---|---|
| The screen-test harness runs in CI on Ubuntu | DEC-155 | Phase 0, first task. If it cannot run, Peter decides again. | Nothing |
| The entry file outside `hooks/` loads from a marketplace install | RES-288 | Phase 0 | Nothing |
| A mod reads `.claude.json` and the name list file, writes into `CLAUDE_PLUGIN_DATA`, reads `statusLine` with `$.settings.read`, reads `isScreenReader` and the version | RES-284, RES-291, DEC-161 | Phase 0, in a session with a dummy key | Nothing |
| The mod loads on a version before 2.1.333 with the `StatusLine` matcher | RES-288 | Phase 0. Done in RES-295: 2.1.330 and 2.1.331 load the mod and draw nothing; the site exists from 2.1.332. | Nothing |
| A change of an option keeps the row on the screen; the start runs again | RES-288, RES-290 | Phase 2, screen test | Nothing |
| An open permission dialog hides the statusline | RES-285 | Phase 2, screen test with no model | Nothing |
| The look of the icons, the worktree icon and the center line in Ghostty | DEC-122, DEC-154, RES-291 B5 | Font checkpoint | Peter starts it |
| A changed font file under a fixed name in Ghostty (A5) | RES-291 A5, DEC-158 | Font checkpoint. If a reload is enough, the setup uses it (DEC-158). Not run: Peter closed the checkpoint without it (DEC-175). | Peter starts it |
| The pills in Ghostty, in fullscreen rendering and in the classic renderer | DEC-126, DEC-161 | Checkpoint 1 | Peter |
| The session-end message with a real model | DEC-144 | Checkpoint 1. If the model does not follow the note, a new record changes DEC-144. | Peter's approval |
| The account data on Peter's login, both addresses, one session | DEC-125 | Checkpoint 2 | Peter's approval |
| The fast segment and the usage pills in fast mode | DEC-157, RES-271 | Checkpoint 2. Done in RES-305: after an answer in fast mode the usage pills show the account data. | Peter's approval |
| The end time of the login token for one day; a session past a renewal; the handle with a custom base URL | RES-284 | Phase 3, before checkpoint 2. The rules of R6 hold without them; a result can change a constant. | Peter's approval for each |
| A Team or Enterprise seat; a valid Console API key | RES-284 | Before the release | Another person or a key, and Peter's approval. Without them the docs mark the case as not tested. |
| iTerm2 on macOS: the font, the config, the look after a restart. The look in kitty is gone by DEC-210 | DEC-148, DEC-158, DEC-210 | Checkpoint 3 | Peter, with iTerm2 installed |
| The setup on Linux: the font install and `fc-match`, in CI on Ubuntu. Gone by DEC-211 | DEC-173, DEC-211 | Does not run | Nothing |
| The pills in Ghostty and kitty on a Linux desktop. Gone by DEC-210 | DEC-173, DEC-210 | Does not run | Nothing |
| Apple Terminal: the test of RES-287 part 5. Done in RES-296; Apple Terminal is gone by DEC-210 | DEC-160, DEC-170, DEC-176, DEC-210 | Phase 5, first task. Done. | An agent ran it with screenshots (DEC-176) |
| A Claude Code session in Apple Terminal: the colors and characters pass unchanged. Gone by DEC-210 | DEC-160, DEC-210 | Does not run: checkpoint 4 is gone | Nothing |
| The focus and the dialogs in Ghostty beside the frozen prototype, in both renderers | DEC-185 | The focus checkpoint (R15.12) | Peter |
| The multi select in its test dialog, against the 4.21 captures of runs h92 and h93 | DEC-184, R15.8 | The focus checkpoint | Peter |
| The new dialog in Ghostty, in fullscreen rendering: a window of 44 rows, a low window of 30 rows and a window of 60 rows | DEC-209, R15.5 | The checkpoint of the new dialog (R15.12), before checkpoint 3 | Peter |
| The actions with real effects: Finder, Cursor and the clipboard on Peter's Mac | DEC-186, RES-299, RES-302 | The focus checkpoint | Peter's approval at that time |
| The Model dialog on Peter's login: a model change with a warm cache, effort, and fast mode with a real fast mode check | DEC-187, RES-302 follow-ups | The focus checkpoint | Peter's approval for each; fast mode as R14 says |
| The focus, the key outlines and the dialog glyphs in iTerm2. The look in kitty is gone by DEC-210 | R15.10, DEC-210 | The checkpoint where Peter looks at iTerm2 | Peter, with iTerm2 installed. Without it the docs mark it as not tested |
| The dialogs in Apple Terminal: no kitty graphics, so the panel corners show as blank cells. Gone by DEC-210 | R15.10, DEC-210 | Does not run: checkpoint 4 is gone | Nothing |
| The Directory dialog on Linux: `xdg-open` and `cursor`. The look on a Linux desktop is gone by DEC-210; the two items stay in the mod with their tests at seam 2 (DEC-211) | RES-299, DEC-210, DEC-211 | Does not run | Nothing |

### R15. Keyboard focus and dialogs

The final focus prototype, version 5.0, is the exact reference (DEC-185). It is frozen in `~/Dev/ACMElabs/brain-statusline-scratch/session-5/row89/final/` and does not change from 2026-12-02 on. RES-303, part "Final reference (version 5.0)", holds each measure, color, glyph code, key, hint word, hint condition and action call. This requirement gives the rules and cites that part; it does not copy its tables. The build can use any code structure, but each state must draw the same cells and act the same way. Any difference from the reference is a defect, unless a decision names it (DEC-185). DEC-209 names one: the dialog in the band in fullscreen rendering, at each size where the reference has another form (R15.5).

1. **The focus key** (DEC-186, RES-301):
   - The mod registers the command `statusline-focus` with `$.command.register` and `immediate: true`, so the command runs while a turn runs **(agent's choice 29)**. The setup binds Ctrl+X S to it (R11.8).
   - The command starts the focus on the directory pill. A second Ctrl+X S ends the focus.
   - The command does nothing while the mod does not draw by R1.2 **(agent's choice 41)**.
   - **The command in each session (row 84).** The setup binds Ctrl+X S in the one `keybindings.json` of the config folder, so the key runs the command in each project. The mod therefore registers the command, and the `command.run` hook that answers it, in each session where the mod is loaded, also with the switch `off` at the scope and with no statusline font (R1.7). There a run of the command changes nothing, prints nothing and calls no API. Without this rule, Claude Code answers the key with "Unknown command: /statusline-focus" in a project that has Brain with the statusline off, as Peter's test of the setup showed. In a project with no Brain that message stays, because no mod is there (R12.4, known limits).
   - While the switch is `off` at the scope, the mod registers the command with `isHidden: true`: the typeahead and `/help` of Claude Code do not list it, and the key still runs it (row 84).
   - The other hooks of the focus are there only while the switch is `on` at the scope. The mod registers them in `session.start`, after the scope read (R16.14, agent's choice 185).
   - The focus does not interrupt, pause or delay a running turn (RES-301 point 5, RES-302 point 5).
2. **The focus stops** (DEC-186, DEC-187): the directory pill and the model pill, in that order. Left and Right move the focus between them. The focused pill keeps its colors. Each other pill moves 60 % of the way to the background `#23252a` (RES-303, "Pill focus"). No outline marks the focus. When the pill with the focus does not show, such as the directory pill with `statuslineDirectory` `off`, the first focus stop that shows has the focus, for the draw and for the keys **(agent's choice 61)**.
3. **The keys** (`ui.key`, RES-301 point 2). While the focus is on, the mod takes Left, Right, Enter, Esc and the hint keys of the focused pill. The prompt text and its cursor do not change, Enter does not submit, and Esc does not interrupt the turn. Esc ends the focus. Each other key ends the focus and goes on to the prompt. The keys and their actions are the table "Keys, actions and hint words" of RES-303. The mouse wheel is no key: it moves only the body of a dialog (R15.5, DEC-209), and it does not end the focus.
   - **A key with Ctrl or Meta** (DEC-205) is no key of the focused pill and no key of a dialog. The mod reads `ctrl` and `meta` of the `ui.key` event: Ctrl+F comes as the key `f` with `ctrl` (RES-301). Such a key runs no action. It ends the focus as each other key does, which closes an open dialog, and it goes on to Claude Code, Esc and Enter too. So Ctrl+F does not change fast mode, and Ctrl+T does not change the cut. A plain key and a key with Shift act as before. The chord Ctrl+X S never reaches `ui.key`, and it stays as R15.1 says. The prototype reads only the letter of a key. No golden state holds a key with Ctrl or Meta that reaches `ui.key`: the 162 states with `ctrl+x` hold it as the first key of the chord Ctrl+X S or Ctrl+X Ctrl+A. So the replay of R15.11 has no exception for this rule.
4. **The hint row** (RES-303, "Hints"):
   - One row of keys in outlines, each with a word, in `#7f848e`. It starts at the left edge of the terminal, not under its pill. Pill hints: `enter` open, `c` copy, `t` truncate, `esc` close and `ctrl+x s` toggle for the directory pill; `enter` open, `f` fast mode, `esc` close and `ctrl+x s` toggle for the model pill.
   - A hint shows only when its action can act now. `f` shows while `$.config.list()` has the `fast` row, the session model is not Haiku, and the account can run fast mode or fast mode is on (R15.7, DEC-190, DEC-193). `t` shows while the fixed cut is `on` in the options (`statuslineDirectoryCut`) and the directory name takes more cells than its fixed cut length (R4.1), so that `t` can show the name in full or cut it again **(agent's choice 31, DEC-207)**.
   - The rows: the pill row, an empty row, the hint row and an empty row, 4 rows of at most 5. With 3 rows the last empty row goes. With 2 rows the hint row takes the place of the empty row above it. With 1 row only the pill row shows, with its dim pills. With 0 rows nothing shows. The prototype's `focusRows` (`proto.tsx` lines 553 to 605) holds each case of one pill row. With two pill rows, the hint row shows under the last pill row (DEC-203): pill row, empty row, pill row, empty row, hint row and empty row, 6 rows. With 5 rows the empty row after the hint row goes. With 4 rows the empty row above the hint row goes too, and the empty row between the two pill rows stays. With fewer than 4 rows the layout has one pill row (R4.6), and the rules of one pill row hold. The prototype puts the hint row after the first pill row.
   - While a dialog is open, the hint row does not show.
5. **The dialogs** (DEC-183, DEC-209, RES-303, "Dialog"):
   - Enter on a focused pill opens the one dialog of that pill. The dialog draws in the band above the prompt (`AbovePrompt`), `bodyColumns − 1` wide.
   - Each dialog has a title, a description, its controls and a hint row. The dialog hints are `↑/↓` move, `←/→` change (Model dialog only), `enter` apply and `esc` close.
   - **The full form** (DEC-209). In fullscreen rendering a dialog in the band has its full form at each window height: the panel, the title in its 1.5x cells, the blank rows, each segment control with its label and its outline, each item box, and EFFORT beside FAST MODE (R15.7). The forms with no blank rows, the plain title in the place of a 1.5x title, and the one-row form do not show there. This is a named change of the reference (DEC-185): the frozen prototype takes the first form that fits the band.
   - **Where the rule of the reference stays** (DEC-209, point 10). The new dialog is for fullscreen rendering only. In the classic renderer, and in the pane in both renderers, the dialog takes the first form that fits its site, roomiest first (RES-303, "Fitting the band"). So the Model dialog has its three controls one under the other there, where its 26 rows fit. The mod knows fullscreen rendering by `isFullscreen` of the viewport of the band draw. With a value that is `false` or absent, the rule of the reference holds **(agent's choice 117)**.
   - **A dialog that fits the band** draws its full form whole, with no other row (DEC-209). The Model dialog and the Directory dialog take 20 rows, and the test dialog takes 19. So the Model dialog fits from `maxRows` 20, a window of 54 rows. Where the reference has the same form, the build equals it cell for cell: at 210 by 60, a band of 23 rows. From `maxRows` 26, a window of 66 rows, the reference has the three controls of the Model dialog one under the other, and the build keeps EFFORT beside FAST MODE (DEC-209, point 8).
   - **The header, the body and the footer** (DEC-209). A dialog that does not fit the band keeps its full form, in three parts:
     - The header does not move: the top edge of the panel, the title, the description and a blank row. It is 5 rows for the Model dialog.
     - The footer does not move: a blank row, the hint row and the bottom edge of the panel, 3 rows.
     - The body is between them. It shows a part of the rows of the controls, and it fills each of its rows. The first body row is the first row of the controls that the body shows, counted from 0 in the rows of all controls.
     - A control or an item that does not fit whole shows in part. The cut is at a row edge, in the first row or in the last row of the body. A cut can break a shape (RES-310, "The cut at the edge of a window").
   - **The marks** (DEC-209): a dim `↑` at the right edge of the first row of the body says that rows are above the body. A dim `↓` at the right edge of the last row of the body says that rows are below it. A mark is U+2191 or U+2193 in `#7f848e`, in the last cell of the content **(agent's choice 118)**. While the body scrolls, an item of a select leaves the last 3 cells of the content free for the marks **(agent's choice 119)**.
   - **Up and Down** (DEC-209) move the focus of the controls, the chosen item or the cursor, as before (R15.6 to R15.8). When that control or item does not show whole after the key, the body scrolls to it, by the fewest rows that show it whole.
     - The body moves row by row: 1 row with the key, and then 1 row each 30 ms **(agent's choice 120)**. In the prototype a move of 6 rows took about 180 ms.
     - A second key moves the focus at once, and the body goes on from the row where it is.
     - With reduced motion the body jumps in one step. Reduced motion is the setting `prefersReducedMotion` of Claude Code **(agent's choice 126)**.
     - Left, Right and Space bring their control or item back in the same way, when the wheel moved it out of the body. The wheel, Enter and Esc end a move **(agent's choice 121)**.
   - **The wheel** (DEC-209): one wheel tick over the dialog moves the body 2 rows, not past its first row and not past its last row. The focus, the chosen item and the cursor do not change. The mod counts one tick for each `ui.scroll` event, and it reads only the sign of `by` **(agent's choice 122)**.
   - **The wheel under the pointer** (DEC-209, RES-310). Claude Code raises `ui.scroll` for the wheel over the band only while the tree of the band is taller than `maxRows`. It then draws its own row "↓ n more" in the last row of the band. Sixteen ways to get the wheel with no such row were tested, and none works (DEC-209). So:
     - A dialog whose body scrolls takes `maxRows − 1` rows, and one blank row follows it. The tree fits the band, and no row of Claude Code shows.
     - One more blank row shows only while the pointer is over the dialog (`hover` of a `Box`, with `display`). The tree is then 1 row taller than the band: Claude Code draws its row "↓ 2 more" in the place of the first blank row, and the wheel works.
     - The `ui.scroll` hook of the mod takes each event of this dialog, so Claude Code does not scroll the band.
   - **The minimum height** (DEC-209): a dialog is never smaller than its full header, its full footer and its tallest control or item. That is 14 rows for the Model dialog (5, 3 and 6), 12 rows for the Directory dialog (an item box is 4 rows) and 11 rows for the test dialog (its plain title makes a header of 4 rows). The mod counts the rows that the dialog draws, so a description of 2 lines makes each number 1 more **(agent's choice 123)**. Where the band has exactly the minimum height, the dialog takes each row of the band, with no blank row after it. The wheel does nothing there, and Up and Down scroll the body. For the Model dialog that is `maxRows` 14, a window of 42 or 43 rows **(agent's choice 124)**.
   - **A low window** (DEC-209): where the band has fewer rows than the minimum height, the dialog keeps that height and is taller than the band. Claude Code cuts it at the bottom: it shows `maxRows − 1` rows of it and its row "↓ n more", all the time. In a window of 30 rows these are the header and the first 2 rows of the body **(agent's choice 125)**.
     - The mod takes no wheel event there. Its hook passes each one on, so the wheel scrolls the band of Claude Code, 1 row for each tick, as far as the bottom edge of the dialog.
     - Up and Down still move the focus and the body. The scroll of Claude Code does not follow the focus.
     - The dialog opens with the band at its first row.
   - **The plain text line** (DEC-198): above an item box the description draws with the raised glyphs, 69 px above the first item, and the font has them only for the 94 characters `!` to `~` (RES-303, "Dialog"). When a line of the description has a character with no raised glyph, such as the `é` of the directory name `café`, the mod draws that one line as plain text, 60 px above the first item, and the line shows each character. Each other line keeps its raised glyphs. The prototype draws a blank cell for such a character.
   - Enter applies the dialog with no confirmation, closes it, ends the focus and gives the keys back to the prompt. Esc closes the dialog, and the focus stays on its pill.
   - **The collapse** (DEC-183): a click on the band's `[-]` mark, or Ctrl+X Ctrl+A, collapses the band. The mod then closes the dialog, as Esc does. While the band stays collapsed, Enter opens the dialog in a pane (`$.ui.open` with `focus`, `closeOnEscape`, `holdToasts` and `rows`), and its ✕ mark closes it. While the focus is on and the band is collapsed, the band hook gives one row, which is not on the screen: Claude Code then shows its row "plugin panel hidden", and Ctrl+X Ctrl+A or a click expands the band again. With the focus off the hook gives no tree (DEC-192, RES-306). A survey of Claude Code that holds the band (`hasSurvey` of the site) acts as a collapse: the hook yields to it, the mod closes the dialog, and while the survey holds the band, Enter opens the dialog in the pane **(agent's choice 62)**.
   - **The rows of the pane** (DEC-199): the mod asks Claude Code for a pane with the rows that the dialog needs, 26 for the Model dialog. The prototype asks for `rows: 24`, and the inline pane of the classic renderer then cuts the last 2 rows of the Model dialog: the hint row and the bottom edge of the panel. The rows that a dialog needs are the rows that it takes in a pane of 80 columns. A dialog that needs fewer than 24 rows asks for 24 rows, as the prototype does **(agent's choice 89)**. A docked pane has no rows of its own. If Claude Code gives fewer rows than the mod asks for, the cut stays.
   - **A pane that fails** (DEC-200): `$.ui.open` can answer that the pane is not placed, or it can reject. The mod then closes the dialog as Esc does: the focus stays on its pill, and the mod asks Claude Code to close the pane, which can be open and not drawn. One line goes to the debug log, as for each failed action (R15.6). The prototype keeps the dialog open with nothing on the screen.
6. **The Directory dialog** (DEC-186): the title "Directory", the description, and one single select with three items: Open in Finder, Open in Cursor and Copy path. The texts are in RES-303, "Select". Up and Down move the chosen item and stop at the ends. Where the body of the dialog scrolls, it scrolls to the chosen item (R15.5, DEC-209). Each action applies with no confirmation:

   | Action | Call |
   |---|---|
   | Open in Finder | macOS: `$.process.run(["/usr/bin/open", <directory>])`. For a directory whose name has an ending, such as `tool.app` or `example.com`: `$.process.run(["/usr/bin/open", "-R", <directory>])`, which shows the directory selected in its parent folder and never starts a package (DEC-194). For such a directory the item has the description "Shows the directory in its parent folder."; each other directory keeps "Shows the directory in a new Finder window." **(agent's choice 87)**. Linux: `xdg-open <directory>`, with the item title "Open in file manager" and the description "Shows the directory in the file manager." **(agent's choice 32)** |
   | Open in Cursor | macOS: `$.process.run(["/usr/bin/open", "-a", "Cursor", <directory>])`. Linux: `cursor <directory>` (RES-299, not verified) **(agent's choice 32)** |
   | Copy path, and the key `c` on the pill | `$.ui.copy({ text: <directory> })` (RES-299) |
   | The key `t` on the pill | A `$.state` value turns the fixed cut of the directory name on or off for this session only, and `settings.json` does not change (DEC-186, RES-302 point 1) **(agent's choice 42)**. **A cut that `t` turned off comes back by itself** (DEC-206): while the option `statuslineDirectoryCut` is `on`, the value `off` holds for 15 seconds, and the timer of R16.11 writes `on` at its first tick after that time, so 15 to 20 seconds after the key, with the focus on or off. A second `t` before that tick puts the cut back at once, and no later tick changes it again. The mod keeps the moment of the key in its memory, by `$.clock.now()`, and adds no state value for it. That value `off` does not stay through `/clear` or through a reload of the mod: after each one the cut is on at once (R16.5) **(agent's choice 83)**. **With the fixed cut `off` in the options, the key `t` does nothing** (DEC-207): it runs no action and changes no state value, and its hint does not show (R15.4). The mod still takes the key, so the prompt does not get it and the focus stays, as with `f` while fast mode cannot change. **With the fixed cut `off` in the options the pill always shows the full name**, also while the state value is `on`: only the value `off` changes the draw, and the value `on` adds nothing to the option. So a value `on` that an earlier `t`, the timer or `/clear` left does not keep the cut after a person turns the option off **(agent's choice 103)**. The prototype has `t` in each case and keeps each state of `t`. |

   A failed action draws nothing and writes one line to the debug log with `$.ui.log` **(agent's choice 33)**.
7. **The Model dialog** (DEC-187): the title "Model", the description, and three segment controls with the labels MODEL, EFFORT and FAST MODE. The texts and values are in RES-303, "SegmentControl".
   - FAST MODE shows only while `$.config.list()` has the `fast` row. It is disabled while Haiku 5.5 is chosen. Up and Down skip a disabled control. Left and Right go round.
   - **EFFORT beside FAST MODE** (DEC-209): in the band in fullscreen rendering, EFFORT and FAST MODE are side by side in the same 6 rows at each window height, as the reference has them in a window of 60 rows. With no `fast` row, EFFORT is alone under MODEL.
     - Up and Down move the focus in the order MODEL, EFFORT, FAST MODE, as before. So Down on EFFORT moves the focus sideways to FAST MODE, and Up on FAST MODE moves it back. That step moves no row of the body.
     - A disabled FAST MODE keeps its place and its disabled look. Down on EFFORT then leaves the focus on EFFORT.
     - In a window that is too narrow for the two controls, of fewer than about 68 columns, FAST MODE is cut at the right edge, as the build cuts it today in a window of 60 rows **(agent's choice 131)**.
   - **When the account cannot run fast mode** (DEC-190): FAST MODE is also disabled, with the same look, and no fast mode call goes. The account cannot run fast mode when the account data of R6 shows one of these **(agent's choice 54 for the exact conditions)**: usage credits are off (`cachedExtraUsageDisabledReason` of the config file is a text, R2.6); no usage credits are left (the amount left is 0 or less); or the monthly limit is reached (the amount used this month is the monthly limit or more). With no account data (R6.7), or with credits figures that are too old (R6.6), the mod does not know, and the account counts as able to run fast mode. The key `f` then follows its hint: it does nothing while its hint does not show (R15.4). This holds for each hint condition: with no `fast` row and on Haiku too, where the prototype makes the call **(agent's choice 60)**.
   - **Off stays usable** (DEC-193): the rule of DEC-190 blocks only the change to on. While fast mode is on and the account cannot run it, the hint `f` shows and the key `f` turns fast mode off, and FAST MODE is not disabled, so the dialog can change it to off.
   - The dialog opens with the model, the effort level and fast mode of the session chosen. The effort level is the one of the model pill (R16.9); the dialog keeps no effort level of its own. A session model that is none of the four opens with Opus 5.5 chosen (`proto.tsx` lines 1770 to 1772).
   - The calls are the table "The calls each action makes" of RES-303. A model change is also the default for new sessions (DEC-187). The effort call waits until the session is idle, adds one line to the transcript, and is saved as the default of the model, except `max` (RES-302 point 3). `/model` and a bare `/fast` are not used, because each opens a question.
   - The mod makes a call only for a value that differs from the session's value: the model first, then the effort level, then fast mode (DEC-189, which confirms the agent's choice 34). No fast mode call goes while Haiku 5.5 is chosen.
   - The key `f` on the model pill turns fast mode on or off with `$.config.set({ key: "fast", value })`.
8. **The shared components** (DEC-184), in `mod/ui/`. Each component is a plain function that takes props and returns a tree of `Box`, `Text` and, for the panel corners only, `Image`. It calls no other part of the mods API, so it is tested at seam 2.
   - `Dialog`: `title`, `description`, `hints` and its children as content. It owns the panel, the corner pictures, the 1.5x title, the 69 px spaces, the forms that fit a site, and the hint row.
     - It also owns the new dialog of R15.5 (DEC-209): the header, the body and the footer, the cut of the body at a row edge, the marks, the minimum height, and the two blank rows of the wheel. For it `Dialog` takes two more plain props: whether its site is the band in fullscreen rendering, and the first body row.
     - A control gives all its rows, as before, and `Dialog` cuts them. The label of a select counts as a row of its first item. `Dialog` gives a select its width, 3 cells less while the body scrolls.
     - The rules of the first body row, after a key and after a wheel tick, are plain functions with no mods API call. A key, a wheel tick and a draw use the same functions (R16.8).
   - `Hints`: the fixed table of the known hints, each with its key, its word and its place in the order. A caller lists the hints to show. The pill hint row and the dialog hint rows use it.
   - `SegmentControl`: its label above it, its outline, the chosen value, the focus outline, the disabled look, the wrap-around and the 58 px space.
   - `Select`: its label above it when the dialog has more than one group or also has segment controls (IDEA-022 Notes, version 4.13); items with a title, a description or both; the 40 px space between items. It has a single form and a multi form, as DEC-184 says (Peter, 2026-12-02: "Build both now").
     - Single: the chosen item is pink, Up and Down move it and stop at the ends (RES-303, "Select").
     - Multi: the cursor is a white `#ffffff` outline that Up and Down move; Space turns the pink of the item at the cursor on or off; Enter applies and Esc closes. The hint row is `↑/↓` move, `space` select, `enter` apply, `esc` close (RES-303, version 4.20, the row "Directory pill dialog").
     - The multi look comes from the last version that drew it, version 4.21: the "Directory pill" dialog of runs h92 (210 by 60) and h93 (160 by 60), with the box and the spaces of RES-303 "Select". Version 5.0 removed that dialog, but its drawing code stays in the frozen `proto.tsx`: `optionCells` (lines 1222 to 1292) and `optionRowPicture` (lines 1294 to 1357).
     - An item that is not chosen, with the cursor: the outline glyphs U+14C4 to U+14CD and the side glyphs U+1496 and U+1497 (the codes of DEC-202) in `#ffffff` in place of `#464a54`. A chosen item with the cursor: its top and bottom rows are pictures with a white 3 px line and the radius of 22.4 px, while they take 1,500,000 bytes or less (`OPTION_PICTURE_BUDGET`); in a wider window, pink glyphs with the white line on the two sides only (RES-303, version 4.12).
     - No golden capture of 5.0 has a multi state. The multi form is held to these measures by tests at seam 2, and Peter looks at it at the focus checkpoint in a test dialog. The build keeps that dialog behind a test flag **(agent's choice 44)**.
   - The table of glyph codes of R15.9 is one file in `mod/ui/`. A test compares it with the code tables of the font build.
   - The pill shapes, the dim pills and the option helpers of the pills stay in `mod/statusline/` **(agent's choice 39)**.
9. **The glyph sets of the font build** (RES-303, "Every value the font defines", "The codes and why they were chosen" and the font golden table):
   - The build adds to `Brain` the 19 glyph sets that version 5.0 draws: 656 glyphs. It does not add the 167 glyphs that version 5.0 does not draw **(agent's choice 37)**.
   - Each added glyph equals the glyph at the same code in the frozen font `final/font/BrainR89.ttf`: the code, the advance and the contour points, as `final/check-font.ts` compares them. The 46 glyphs of the four shape sets that meet a neighbor cell are the exception (DEC-202).
   - **The four shape sets that meet a neighbor cell** (DEC-202, RES-309): the segment outline (16 glyphs), the chip (10), the filled item box (10) and the item outline (10).
     - The reason: Ghostty keeps a plane-16 glyph inside the box of the font face. On a screen that draws at 1x that box is smaller than the cell, so each shape left a part of a pixel open at its sides and at its bottom, and thin lines showed in the pink fill. Ghostty draws a glyph of a code with no constraint past its cell.
     - The codes: U+1490 to U+14CD, in the Canadian Aboriginal Syllabics block. A code is the plane-16 code of the frozen font less 0xFFC00, so U+1010AC is U+14AC. The plane-16 codes U+101090 to U+1010CD have no glyph in the build.
     - The glyph: the outline of the frozen font at the plane-16 code, and rectangles for the overlap. A piece runs 1 px of the reference setup past each side where its row goes on: 62 to 62.5 units past the frame, on the pixels that the piece of the neighbor cell covers in full. A piece of a fill runs 2 px past the bottom of its cell, to y −625, lower than the descent of the terminal style (−572). The part outside a bottom corner of a fill runs 1 px past the outer side of its cell. A piece of a line that goes on in the row below has no overlap there, because the side line is also the white line beside a pink fill.
     - The look at 2x stays the same, pixel for pixel: each rectangle lies where the reference setup has the color of the piece already. So a rectangle stops inside a pixel that the neighbor covers in part, and a line of 3 px has an overlap of 2 px.
   - The letter sets (the 1.5x titles, the labels, the key letters, the hint words and the raised description) are cut from the person's terminal style of Google Sans Code Nerd Font Mono. The equality holds for the SemiBold file of Nerd Fonts 3.5.1, the source of the frozen font **(agent's choice 38)**.
   - The 1.5x titles exist for "Model" and "Directory" only (U+1400 to U+142B).
   - A plane-16 glyph stays inside x 0 to 1200 and y −506 to 1994, and the mod puts U+2800, not a space, in a blank cell right after one (RES-303). The mod puts U+2800 right after a shape of the four moved sets too, as the reference has it (DEC-202).
10. **The code ranges and their consequence.** The glyph sets use plane-16 codes from U+101221 to U+1012B7 (the small hint text and the mid dot), Runic codes, and four blocks of real scripts: Canadian Aboriginal Syllabics U+1400-U+167F, Glagolitic U+2C00-U+2C5F, Coptic U+2C80-U+2C85 and Cyrillic Extended-B U+A640-U+A666. Ghostty places a glyph of these blocks with no symbol constraint, so it can reach the cell edges (RES-303). The four shape sets that meet a neighbor cell have their codes in the Canadian Aboriginal Syllabics block for that reason, U+1490 to U+14CD (DEC-202); the terminal map does not change. The terminal config maps them to `Brain` (R11.7). The consequence: in a terminal that is set up, real text in those scripts shows statusline shapes. That is text in Inuktitut, Cree or Ojibwe syllabics, in Glagolitic, in the first three Coptic letters (capital and small), and in early Cyrillic letters. Runic text already shows statusline shapes (R10.3). The setup and the docs say so.
11. **The reference test** (DEC-185):
   - The 174 golden captures of `final/golden/` become repo test data: 58 states each at 210 by 60 and 160 by 44 in fullscreen rendering and at 210 by 60 in the classic renderer, in the runs `main`, `nofast`, `longname` and `haiku`.
   - An import tool, run on Peter's machine, writes them into the repo **(agent's choice 35)**. It keeps only the rows that the mod draws (the `StatusLine` rows, and the band or pane rows), the key sequence, the inputs of the state and the picture commands, as runs of equal cells. It removes the prototype's log text (`→ would …` in `#98c379`), which the build does not draw. It marks the cells that Claude Code draws (the `[-]` mark, the frame of the pane) as not compared. The rows of Claude Code itself, with the path of the scratch folder, stay out.
   - A repo test at seam 2 replays the key sequence of each state on the built mod, with the stand-in for the mods API, and compares every cell (character, colors, attributes, width) and each picture. The stand-in records each action call and does not change the session, as the prototype only logged its calls. The test compares the recorded calls with the table of RES-303.
   - The stand-in has state values and a store, with the rules of R16.13. The replay does not compare the writes of the state values of R16.2.
   - One exception comes from R16.9. No `Welcome` draw follows the effort call of state 21, because the stand-in changes no session. So in the states `main` 32, 34 and 37, on each of the three screens, the build has `medium` chosen in the EFFORT control, and the reference has `max`.
   - The golden pill rows have no fixed cut: the names "a-directory-with-a-long-name" and "feat/statusline-focus" show in full. The replay therefore sets the three cut switches to `off`. Seam-2 tests of their own cover the cuts with the focus, the hint `t` and its action **(agent's choice 35)**. With the cut switches `off` the build has no key `t` (DEC-207), so the replay has two named exceptions in the run `longname`, on each of the three screens: in the states 02 and 03 the hint row of the build has no hint `t`, and from state 03 on the build makes no call for the key `t`, where the prototype logged one.
   - The golden states keep the plane-16 codes of the frozen prototype for the 46 moved shapes. The replay reads each state through one code map, old code to new code (`scripts/statusline/golden/moved-shapes.ts`), and no golden file changes (DEC-202).
   - **The new dialog** (DEC-209). The golden files stay as they are. The replay gives each screen its renderer, as one more constant of the site props **(agent's choice 53)**.
     - The 29 states at 210 by 60 in fullscreen rendering that show a dialog in the band stay equal, cell for cell and picture for picture: each dialog fits its band of 23 rows. 19 of them show the Model dialog with EFFORT beside FAST MODE in 20 rows. The replay has no exception for these states, and so it shows the rule "a dialog that fits the band" of R15.5.
     - The 29 states of the classic renderer that show a dialog in the band, and the 6 states with the Model dialog in the pane, stay equal too (DEC-209, point 10).
     - The 29 states at 160 by 44 in fullscreen rendering that show a dialog in the band change. The reference has the one-row form there, in 8 or 7 rows, and the build has the full form with a body of 6 rows. They are 22 states of the run `main`, 3 of `haiku`, 3 of `nofast` and 1 of `longname`.
     - These 29 states are one named exception of the replay **(agent's choice 130)**. In them the replay does not compare the rows of the band: no cell and no picture. It still compares each cell of the statusline rows, that the pane has no rows, each recorded call, and the text of the prompt. The replay lets a move get to its end before it compares. For the state `main` 32 at this screen, this exception takes the place of the exception of R16.9.
     - No golden state holds the rows of the new dialog. Tests of `Dialog` at seam 2 hold them: the header and the footer equal those of the same dialog drawn whole at the same width, and each row of the body equals a row of that dialog, but for a mark and for the 3 free cells of a select.
   - The font golden of `final/golden/font/` gives the repo one SHA-256 for each code: of its outline points, on-curve flags, contour directions, advance and bounds. The repo does not get the points, because the plugin ships no glyph (DEC-124) **(agent's choice 36)**. The font test builds from the source file and compares each hash. It is skipped where the source file is not installed, as the build tests are. The hashes of the 46 moved glyphs are hashes of the built glyphs, in a file of their own that the import does not write (`ui-glyph-hashes-moved.json`), because the frozen font has other codes and no overlap there. Where the frozen folder is, a font test compares the first contour of each moved glyph with the frozen font's glyph at the plane-16 code (DEC-202). The four corner pictures of `final/golden/pictures/` are repo test data.
12. **The focus checkpoint:** Peter looks at the built mod in Ghostty beside the frozen prototype (`final/launch.zsh`), in both renderers, with the built font and the new map (DEC-185). **The look at the new dialog** (DEC-209): the frozen prototype does not have the new dialog, so Peter looks at the built mod alone. It is one look in Ghostty in fullscreen rendering, before checkpoint 3: a window of 44 rows, a low window of 30 rows and a window of 60 rows.
13. **Known limits:**
   - The band's `[-]` mark stays beside each dialog, and a collapse closes the dialog (DEC-183). The mark goes when Claude Code gives a band prop or a site for it.
   - The panel corners are `Image` pictures. They need kitty graphics, which Ghostty and iTerm2 have (DEC-210). In a terminal with no kitty graphics the corners are blank cells (RES-303, version 4.5).
   - Claude Code refuses a tree with more than 2,097,152 bytes (2 MiB) of `Image` source (RES-303, version 4.12). The four corners take 24,320 bytes. The only other picture is the chosen item with the cursor of a multi select, at most 1,500,000 bytes; in a window wider than about 250 columns that item has its white line on the two sides only.
   - The pixel fit is tuned for Peter's setup: a 2x display, 16 pt, and `adjust-font-baseline = -1` (RES-303, version 4.2). On a 1x screen at 16 pt the fills are closed, by a model of Ghostty's rules (DEC-202, RES-309). A line of 3 px is 1.5 px there: it looks soft, and it keeps a small dip at each cell edge in the row that is not a whole pixel at 2x. At another size a line can fall on part pixels. That is not verified.
   - The glyph places follow Ghostty's rules: a plane-16 glyph is a symbol, kept in its cell and placed as designed only inside y −509.5 to 1994.5; the four real-script blocks have no constraint. iTerm2 can place them in another way (R14, DEC-210).
   - Keys that arrive in one write do not reach `ui.key` and act in the prompt. In a terminal with the legacy key encoding, Esc and a key less than 50 ms after it join as one Meta key; RES-301 measured it in Apple Terminal, which is gone by DEC-210. The question dialog of Claude Code hides the statusline and takes the keys (RES-301).
   - In the classic renderer, in a window of fewer than about 20 rows, the dialog takes a form without blank rows or the one-row form. It then has no 69, 40 or 58 px spaces and no 1.5x title (RES-303, "Limits"). In fullscreen rendering these forms do not show (DEC-209).
   - **The limits of the new dialog** (DEC-209):
     - It is for fullscreen rendering only. The classic renderer gets no wheel, because Claude Code turns on no mouse mode there (RES-299). The pane scrolls by itself, as one unit with no fixed header (RES-310).
     - The row "↓ 2 more" of Claude Code shows under a dialog whose body scrolls, while the pointer is over the dialog. In a low window its row "↓ n more" shows all the time, in the place of a row of the dialog. The count is a count of rows of the tree, not of the rows above or below the body.
     - The first wheel tick in the other direction raises no `ui.scroll`, so nothing moves at that tick (RES-310). This holds for the body, and for the scroll of Claude Code in a low window.
     - Where the band has exactly the minimum height of the dialog, the wheel does nothing (R15.5).
     - In a low window two things scroll, and nothing ties them: the keys move the body, and the wheel scrolls the band of Claude Code. The dialog can open with no value on the screen: in a window of 30 rows the first value shows after 2 wheel ticks. In a window of 24 rows only the top edge, the title and the description show at the start; that is counted, not run.
     - A cut in the first or the last row of the body can break a shape, and each frame of a move shows a cut.
     - Not verified: a draw of the band after a change of the window height alone, a window with an odd count of rows, and a real mouse or trackpad (RES-310).
   - A dialog title other than "Model" and "Directory" shows as plain bold text until the font build gets its 1.5x cells.
   - The model list is fixed to four aliases. On another provider an alias can name another model (RES-302 point 2).
   - The checks that need Peter are rows of R14.

### R16. State and events

Peter decided the place of the values on 2026-12-02 (DEC-195), and the values of the store on the same day (DEC-196). Each value that the UI of the statusline shows or reads is a `$.state` value, read in a draw as an atom, so that a write draws the site again. The store holds each value that must stay over sessions, and `session.start` writes a stored value into its atom. Each value has a named list of the native events that update its atom, its store value, or both. The classic file watch stays for the git changes. The statusline shows what Claude Code holds, never what the mod only asked for. RES-308 holds the inventory of each value and the evidence. RES-307 holds the facts for the effort level, for the places of a value and for the events of the session. This requirement makes the decisions work, and it says each cost of them as a rule. Each rule with the mark of an agent's choice is for Peter's check at checkpoint 56.

R16 changes how the mod gets and keeps its values. It changes what a person sees only as R16.12 lists.

1. **The rule** (DEC-195).
   - A draw of a site reads its atoms and makes the tree from them, from the props of the site and from the clock. Its only mods API calls are `$.ui.resolve`, `$.clock.now()` and one read for each of its atoms; a draw can also start a write with `$.clock.after(0, fn)`, as R16.4 permits. One draw of a copy of the mod can start the scope read, and each draw waits for that read (R9.5, DEC-215). A draw of the band also reads `isFullscreen` of the viewport that the draw carries, which is no call (R15.5, DEC-209).
   - A write of an atom draws each site that read it, with no `$.ui.invalidate`. In the probe the draw came 1 to 2 ms after the write (RES-308, run s1). The mod calls `$.ui.invalidate` for one thing only: a text that follows the clock (R16.11). The move of the body of a dialog needs none: each of its frames is a write of the focus value (R16.11, DEC-209).
   - A value changes only in the hook of one of its events, in a read that the table of R16.3 names, after an action of the mod, or at a tick of the timer of a move (R16.11, DEC-209).
   - The mod shows a value of Claude Code only after an event of Claude Code or a read gave it. After its own call the mod reads the value again: its own `config.set` hook does not hear its own call (RES-308, run a1).
   - A hook notes what its event carries, starts a read where the table names one, and passes the event on at once. It does not wait for the read: `turn.step` comes before each model request.
   - **The session read** is one read of five values: `$.session.cwd()`, `$.session.model()`, `$.session.usage()`, the `fast` row of `$.config.list()`, and the saved effort level of the model, `$.settings.read({ key: "modelSettings" })` **(agent's choice 90)**. The model name is read again only at a new model id. The mod makes this one read at each event that names it, not one read for each value **(agent's choice 67)**.
2. **The atoms.** The mod has seven state values. Each one is declared in `PluginState` of `types/index.d.ts`, and each call names it with literals for `plugin` and `key`. The draw reads a value with `read` and a reference: `api.ts` holds one literal reference for each state value, held to `atoms.ts` with `satisfies` **(agent's choice 86)**. A value that is not written reads as absent, which is `undefined`. A draw that needs the version of its read, for the write after the draw of R16.4, reads with `$.state.get` and the same reference.

   | State value (`plugin: "brain"`) | What it holds | Who reads it | Who writes it |
   |---|---|---|---|
   | `statuslineSession` | The values that Claude Code owns: the directory, the model id and name, the two notes of the effort level and the saved effort level, fast mode, the context tokens and the window, the usage limits with their reset times | The draw of the statusline | The session read and the hooks of R16.3 |
   | `statuslineRepo` | The git facts of R2 and the pull request number, or `null` outside a git working copy | The draw of the statusline | The git read and the pull request read |
   | `statuslineAccount` | Only what the account pills draw (R16.7) | The draw of the statusline | The account read |
   | `statuslineHost` | The two gates of R1.2 that the mod reads, the version of Claude Code, the platform, the test dialog switch, and reduced motion (DEC-209) | The draw of the statusline | The gate read |
   | `statuslineFocus` | The keyboard focus of R15: the focus stop, the open dialog and its values, the band and pane facts, the focus stops that show, and the facts that the keys read (R16.8) | Each of the three draws, each key, and each wheel tick and each tick of a move (DEC-209) | The keys, the focus command, the writes after a draw, and the wheel and the timer of a move (DEC-209) |
   | `statuslineSessionDirectoryCut` | `on` or `off` (R15.6); it is there today | The draw of the statusline | The key `t`, and the timer that puts the cut back (R15.6, DEC-206) |
   | `statuslineSessionEnd` | The flag of R8.4, with `lasts: "transcript"`; it is there today | No draw | The checks of R8 |

   ```ts
   // types/index.d.ts: the shapes. A field with `?` is absent while the mod does not know it.
   statuslineSession: {
     directory: string;
     modelId?: string;
     modelName?: string;
     effortStep?: { level?: string };       // the last turn.step of the main conversation
     effortWelcome?: string;                // the last text of the live Welcome site
     effortNewer?: "step" | "welcome";
     effortVariable?: string;               // CLAUDE_CODE_EFFORT_LEVEL, read at the start
     effortSaved?: string;                  // the saved setting of this model
     fast?: boolean;                        // absent with no `fast` row
     context: { tokens?: number; window: number };
     usageLimits: { kind: string; percentUsed: number; resetsAt?: string }[];
   };
   statuslineRepo: RepoFacts | null;        // RepoInput of pills-left.ts, with pullRequest?: number
   statuslineAccount: AccountValue;         // R16.7
   statuslineHost: { commandSet: boolean; isScreenReader: boolean; version?: string; platform?: string; testDialog: boolean; reducedMotion: boolean };
   statuslineFocus: FocusValue;             // R16.8
   ```

   - **Seven values, one for each writer (agent's choice 65).** A draw of the statusline reads six of them. A draw of the band or of the pane reads one, the focus.
     - One read is one call to Claude Code: 0.13 to 9.8 ms in a draw, and 2.2 to 47 ms for twenty in a row (RES-307). Three reads in a draw took 0.4 to 2.3 ms, and 6.7 to 19.6 ms in the first draw after a turn or a command started (RES-308, run s1). So one value for each of about 25 fields costs too much in each draw.
     - One hook draws all pills. A change of one field draws the full site again, so a value for each pill or each field makes no draw smaller.
     - One value for all fields has three costs. Each writer must read it, change it and write it with a version, and a second writer at that time makes the write miss. The band and the pane draw again at each change of the token count. A key must write the full value before its 50 ms end.
     - The values of one writer change together, so the writer makes one write, with no read before it.
   - Every read of one draw is of one moment (type file), so six reads give one consistent set.
3. **The values, their events and their store values.** "Atom events" write the state value. "Store events" write the store value of R16.6. "–" means that the value has no store value.

   | Value | State value | Atom events | Store events | The read that stays |
   |---|---|---|---|---|
   | The directory of the session | `statuslineSession` | `session.start`, which carries it. The session read at `turn.step` of the main conversation, at `session.state` `idle`, and after `session.load`. | – | The session read, each 5 seconds |
   | The model id and the model name | `statuslineSession` | `session.start`. The session read at a draw of the `Welcome` site with a new text. | – | The session read |
   | The effort level | `statuslineSession` | R16.9. `session.start` reads the variable `CLAUDE_CODE_EFFORT_LEVEL` one time. | – | None. The saved setting: each 5 seconds, as today. |
   | Fast mode | `statuslineSession` | `session.start`. The session read after a `config.set` for `fast` resolved, and after the mod's own fast mode call resolved. | – | The session read |
   | The context tokens and the window | `statuslineSession` | `session.start`. `session.measure`, which carries them. The session read at `turn.step` and after `session.load`. `session.compact` (R16.5). | – | The session read |
   | The usage limits, each with its reset time | `statuslineSession` | `session.start`. `session.measure`, which carries them. The session read at `turn.step`. | – | The session read |
   | The git facts | `statuslineRepo` | `session.start`; a new directory; `classic.FileChanged` (R16.10) | – | The git read, each 5 seconds (R2.1) |
   | The pull request number | `statuslineRepo` | `session.start`, from the store; the end of a pull request read | The end of a pull request read that did not fail | Each 5 minutes (R7.3) |
   | The account data that the pills draw | `statuslineAccount` | `session.start`, from the store; the end of a round of the account data of this session; a new model id of the session read, which writes the value again from the kept facts with no call for the account **(agent's choice 93)** | Each claim and each answer of a round (R6.3) | Each minute, as today |
   | The gates "no `statusLine` command of the managed settings" and "not in screen reader mode" (R1.2, DEC-216) | `statuslineHost`. `props.text` and `props.isManaged` come with each draw. | `session.start` | – | Each 5 seconds, as today. The type file says of the screen reader fact: "read it at each use, and do not keep it". |
   | Reduced motion: the setting `prefersReducedMotion` (R15.5, DEC-209) | `statuslineHost` | `session.start` | – | The gate read, each 5 seconds |
   | The version of Claude Code, the platform, the switch of the test dialog | `statuslineHost` | `session.start` only: each one is fixed for a process | – | None |
   | The fixed cut of the directory name for this session (R15.6) | `statuslineSessionDirectoryCut` | The key `t`. The tick of the timer that is 15 seconds or more after a `t` that turned the cut off (DEC-206). `session.start` after a reload, and `session.load`, for such a cut (R16.5). | – | None |
   | The flag of the session-end message (R8.4) | `statuslineSessionEnd` | The events of R8 | – | None |
   | The keyboard focus, the open dialog and its values, the band and the pane (R15) | `statuslineFocus` | The command `statusline-focus`, `ui.key`, `ui.close`, and the writes after a draw of R16.4. For the body of a dialog (DEC-209): `ui.scroll`, and each tick of the timer of a move (R16.11) | – | None |

   - **What stays in the memory of the mod**, because it is no UI value or no JSON:
     - the options, which are the second argument of `register` (R9.5);
     - the props of a site, which each draw carries;
     - the name list and the font record: a map of about 250 KB and a set, read one time for each copy of the mod. The first draw of a copy waits for them, as today;
     - each read that runs (a promise), the time of the last read of each kind, and the timer;
     - the writer's copy of each state value, and the last tree of each draw (R16.4, R16.5).
   - **`session.measure` is an event of the context and of the usage limits, not their one source.** It does not come before the first turn, for a new copy of the mod, between the requests of a turn, at `/clear` or at a compaction (RES-308, run e1). So the three reads of the table stay beside it. In fast mode its list of usage limits is empty, and the usage pills take the account data, as today (R2, R6).
   - **The mod hooks no `http.fetch` for the response headers of a model request.** `resetsAt` of the usage limits is the same reset time (RES-271). That hook also gets the request headers with the key or the token, and the full request body (RES-308, runs e2 and e3), and the mod never holds a token (DEC-125).
4. **A write of a state value.**
   - **The writer's copy (agent's choice 75).** For each state value the mod keeps in memory the last value that it wrote. No draw and no key reads that copy. It has two uses:
     - A write of an equal value draws the site again too (RES-308, run s1). So the mod writes only a value that differs from its copy.
     - `/clear` removes each state value, and the session keeps what the value held (R16.5). The mod writes the value again from its copy.
   - A hook does not read a state value to decide a write of it. A read after `next(e)` in the `session.load` hook gave the value of before the `/clear` (RES-308, run s1). The exceptions are the hooks that change the focus value: the keys (R16.8), the command of the focus, a close of the pane, the start of the focus in `session.start`, the write of the field `facts` by a read (R16.8), and a wheel tick and a tick of the timer of a move (DEC-209). Each one reads the value and writes it with `ifVersion` **(agent's choice 88)**. One more exception is a note of the effort level while the writer's copy is empty: at a reload the `Welcome` site draws 5 to 8 ms before `session.start` (RES-308), so the note makes one read of `statuslineSession` to know the text of the note before and to keep the other fields **(agent's choice 95)**.
   - **A value that the mod learns in a draw** cannot be written in that draw: a `$.state.set` is refused while a render hook draws (RES-307, run s1). The mod has three such values:
     - the text of the `Welcome` site, with the effort level and the model (R16.9);
     - the collapse and the survey of the band, which close a dialog in the band (R15.5), and with them the rows, the columns and the renderer of the band, which a key and a wheel tick read (R16.8, DEC-209);
     - the focus stops that the pill rows show, and "the statusline does not draw", which ends the focus (R15.1, R15.2).
   - **The write after the draw (agent's choice 76).** The draw starts the write with `$.clock.after(0, fn)`. A write that Claude Code refuses, because a draw of the mod still runs, goes again through `$.clock.after(0, fn)`, 5 times at most; then one line goes to the debug log. In the probes such a write landed 2 to 19 ms after the draw, and 28 to 60 ms at the start of a session; 2 of 11 writes were refused one time, at the first draw of a process (RES-307, run s1; RES-308, run s1).
   - **A write after the draw of a value that a hook writes too,** such as the focus value, names the version of the read of the draw as `ifVersion`. A key that came after that read wins: the write of the draw then changes nothing, and the draw that follows the key learns again. Without the version, a draw that read the value before a key wrote the older value back: the focus ended, or a dialog did not open (task 58, the first run of the focus plan of the screen test).
   - **In the time between,** the draw itself uses what it learned at once: a collapsed band draws no dialog, and a draw that fails a gate gives `next(e)`. Each other reader sees the old value for those 2 to 19 ms: the model pill shows the old effort level, and a key still goes to a dialog that the band no more shows.
   - **No loop of draw, write and draw can start.** The write goes only when the learned value differs from the value that the draw read. The write draws the site one more time. That draw reads the new value, learns the same value, and writes nothing. In the probe each chain of such writes ended with a draw that wrote nothing (RES-308, run s1). A value that a draw learns must not depend on the value that the draw writes.
5. **The events of the session.** The mod uses three native events for them: `session.start`, `session.load` and `session.compact` (RES-307, part "The session events").

   | Case | Event | What the mod writes, and from which source | What a pill shows until then |
   |---|---|---|---|
   | A new session; a start with `--continue` or `--resume` | `session.start` | Each state value is absent. The mod writes the account data and the pull request number from the store (R16.6). It makes each read one time and writes each value. Claude Code gives the kept flag back before `session.start`. | Nothing: the draw gives `next(e)` until its six values are there. Today the first draw waits for its reads too. |
   | A reload of the mod | `session.start` in the new copy | The state values stay. The new copy reads each one into its writer's copy, then makes each read one time and writes what differs. A cut that the key `t` turned off does not stay: the new copy has no moment of the key, so it writes `on` at once (DEC-206). | The values of before the reload, at once. A value that changed in the 51 to 81 ms of the reload is corrected by the reads, about 50 ms later. |
   | `/clear`, a resume, a branch, a rewind | `session.load`, after `next(e)` resolves | Claude Code removes each state value at `/clear` (RES-307). The mod writes each state value again from its writer's copy: the session keeps its directory, model, effort level and fast mode. A cut that the key `t` turned on is written again too. A cut that it turned off is not: the mod writes `on` in its place, so the cut is on after the swap (DEC-206) **(agent's choice 83)**. At a clear the copy first loses its token count. Then the session read runs and corrects the context. The flag is not written again: `/clear` starts with no flag, and a resume gets the flag of its conversation. | The rows of the last draw (see below) |
   | A compaction of the main conversation | `session.compact`, after `next(e)` resolves with no `skip` | The token count becomes absent in `statuslineSession` **(agent's choice 70)**. The flag changes as R8.4 says. A compaction removes no state value (RES-308, run s1). | The old count until that write |

   - **A draw with an absent value (agent's choice 78).** While a state value that a draw needs is absent, the draw gives the tree of its last draw. A copy that has no last draw gives `next(e)`. So the time between a `/clear` and the new writes shows no empty pill and no half set of values. A write in the `session.load` hook after `next(e)` stays in the new conversation (RES-308, run s1).
   - `session.start` does not come at `/clear`: `session.load` is the one event for each swap of the conversation (RES-307). The mod needs no `session.end` hook.
   - No event tells the new token count of a compaction. No `session.measure` came, and a read gave the old count for 8 ms or more after `session.compact` resolved, and no count from 56 ms on (RES-308, runs b1 and b2). The type file says that the count is absent for a session "just compacted, until its next response". So the mod writes the count as absent, with no read.
   - Where the built-in guard loads, the docs say that a `session.compact` hook does not run (RES-307). The session read of the timer then gives the absent count after at most 5 seconds.
6. **The store.** Peter decided this list on 2026-12-02: the store keeps these two values, and no other (DEC-196; the keys and the fields are the agent's choice 66). The store is one file of the plugin for all projects and all worktrees (RES-307, run s1), so a value of one working tree has the root of that tree in its key.

   | Store key | Value | Scope | Why it stays over sessions | Written | Read |
   |---|---|---|---|---|---|
   | `statuslineAccount` | The content of the shared file of R6.5: for each address `askedAt`, `waitUntil`, and `answeredAt` with the figures | All sessions of one config folder, each project | The rates of R6.3 hold for all sessions together, and a new session shows the saved figures at once | With `ifVersion`: the claim of a round before it asks, and each answer | At `session.start`, each minute, and after a round of this session |
   | `statuslinePullRequests` | A map from the root of a working tree to `{ branch, remote, number, readAt }` | One entry for each working tree | One `git ls-remote` each 5 minutes for all sessions of a working tree, and a new session shows the number at once | With `ifVersion`, at the end of each pull request read that did not fail. An entry older than 24 hours goes at that write. | At `session.start` and at a new branch |

   - **`session.start` writes a stored value into its atom.** The account figures go into `statuslineAccount`. The entry of this working tree goes into `statuslineRepo` when its branch and remote are those of the git facts.
   - **A stored copy can be old.** The rule for each one:
     - The account data: the age limits of R6.6 hold, as today. The next round that is due corrects it, after at most 5 minutes for the credits and 30 minutes for the usage (R6.3).
     - The pull request number: an entry of the same branch and remote shows at once. An entry older than 5 minutes also starts a read, which corrects the number about 1 second later (R7.3). The entry that this copy of the mod wrote at its own last read stops no read **(agent's choice 96)**: a read ends about 1 second after its tick, so at the next tick that entry is 299 seconds old, and with it one session would read each 10 minutes. A new session, a reload and each other session of the working tree start no read while the entry is younger than 5 minutes. A pull request that closed in that time shows its number for that second.
     - A failed pull request read: a git command that fails gives no answer, so the read writes no entry. The number goes in that session only (R7.4), and each other session of the working tree keeps the entry of the last answer. After a failed read, that session does not show an entry of the same branch and remote again, until one of its reads gives an answer or another session writes a newer entry: otherwise the number comes back for the time of each failed read. A branch that is not pushed is an answer: its entry has no number.
   - **No other value has a store value:**
     - The values of `statuslineSession` belong to one session of Claude Code. A new session has its own, and `session.start` reads them in about 50 to 100 ms (RES-308).
     - The git facts: the read takes 4 to 13 ms (RES-272), and a stored branch can be wrong.
     - `statuslineHost` and the focus belong to one process.
     - The cut of the key `t` is for one session (DEC-186). The option `statuslineDirectoryCut` is its lasting form.
     - The flag stays with its conversation through `lasts: "transcript"`.
   - **The shared account file moves into the store (agent's choice 82).** The facts:
     - The claim of R6.5 works in the store. A `$.store.set` with `ifVersion: 0` wrote one time; the same write again, and the same write from a second session, gave `isSet: false` with the version of the winner (RES-308, run s1). That is the rule for two sessions that write at the same time.
     - One store read took 0.5 to 0.9 ms and one write 1.0 to 1.6 ms. The file needs `$.process.hookEnv()` for its folder and 4 calls for each read (RES-308).
     - Claude Code keeps the format and the lock of the store. The rules for a file that is absent, empty or part-written go.
     - A store call can reject when it does not get the lock in time. A store read that rejects keeps the shared data of the read before, so the account pills keep their figures; a first read that rejects gives no account data. A claim whose store call rejects is no claim, so that session does not ask in that round **(agent's choice 99)**.
     - The scope is the same: all sessions of one config folder. The rates of R6.3 and the fields do not change.
     - The file is built and tested, and it passed checkpoint 2. So the move is its own task, the last one, with the tests of success criterion 7. Until that task the file is the store value.
7. **Each plugin can read each state value.** The rule for each value:

   | State value | Acceptable | Why |
   |---|---|---|
   | `statuslineSession`, `statuslineHost` | Yes | Each plugin can make the same calls: `$.session.cwd()`, `$.session.model()`, `$.session.usage()`, `$.config.list()`, `$.session.info()` |
   | `statuslineRepo` | Yes | `$.vcs.detect` gives the git facts to each plugin; the pull request number is public on GitHub for a public repo, and it is on the screen |
   | `statuslineFocus`, `statuslineSessionDirectoryCut`, `statuslineSessionEnd` | Yes | They hold what the statusline shows, and a flag |
   | `statuslineAccount` | With the rule below | It holds figures of the account |

   - **`statuslineAccount` holds only what the account pills draw (agent's choice 81):** for each usage pill the share used and the reset time, with the time of the answer; for the usage credits pill the amount used, the monthly limit, the amount left and the reload, with the time of the answer; the weekly limit of the model; and two facts: the usage credits pill shows, and usage credits are off. It holds no token, no handle, no account id and no organization id, as the shared file (R6.5). What the two facts hold **(agent's choice 93)**: "the usage credits pill shows" is true when the option `statuslineUsageCredits` is on, the person has a login, and the config file does not say that usage credits are off; "usage credits are off" is true when the config file says so, only in a session that takes part in the account data, because the rule for fast mode must not use that file in a session with a token variable (DEC-188, DEC-190). The amount used and the monthly limit of the usage credits come from the usage answer, and each is absent while that answer does not have it.
   - The login fact is not in the value as such. A plugin can read how the session is signed in with `$.session.identity()` (RES-307).
   - The figures are the ones on the screen of the session. Today a plugin can read them in the shared file with `$.fs.read`. With the move of R16.6 the store keeps them for Brain only, and the state value is then the one place where another plugin can read them. The mod accepts that: the other way keeps the figures in memory, against DEC-195.
8. **The keyboard focus and the dialogs** are the state value `statuslineFocus` (DEC-195).
   - Its shape is the focus state of today as JSON: `{ draws, shown, stop?, dialog?, dialogInPane, paneOpen, bandHidden, band?, facts? }`. The dialog is the plain data of `dialogs.ts`. The value `effortSet` goes (R16.9). The field `band` and two values of the dialog are new (DEC-209); the rules below say what they hold.
   - **A key makes one read and one write of this value before it answers (agent's choice 79).** That is the case of the probe: 0.4 to 25.2 ms in 360 keys, and no key of 1080 passed the 50 ms bound (RES-308, runs k1 to k4). The key reads with `$.state.get` and writes with `ifVersion`; on a miss it reads and writes one more time.
   - **The facts that a key and a dialog read are in the focus value** (`facts`): the directory, the cut, fast mode, the model id, the effort level, the account rule, the platform and the test dialog switch. The focus command writes them when the focus starts. While the focus is on, each writer of another state value writes them again at a change, and so does the timer when an age limit of R6.6 passes. So a key reads no second value. With the focus off the field is absent. Reduced motion is one more fact (R15.5, DEC-209): the gate read reads its setting (R16.3).
   - **The body of a dialog (DEC-209, agent's choice 127).** The first body row of R15.5 is a value of the open dialog, `bodyRow`, so a write of it draws the band. While a move runs, the dialog also holds the row that the body moves to, `bodyTarget`. A draw of the band shows the body at `bodyRow`. It only keeps that row inside the rows that the body can show, for a band whose height changed.
   - **The band facts (DEC-209, agent's choice 127).** The field `band` holds what the last draw of the band learned: `maxRows` and `bodyColumns` of the site, and `isFullscreen` of its viewport. It is a part of the write after a draw of the band (R16.4). A key and a wheel tick work out the new first body row from the dialog and from this field, with the plain functions that the draw uses (R15.8). So they read no second value, and a key makes no further call.
   - **A wheel tick and a tick of the timer of a move** (R16.11) each make one read and one write of this value, as a key does (DEC-209). A write that does not land moves nothing, and the next tick tries again.
   - The actions of a key run beside the hook, as today (R15.6, R15.7).
   - The three writes after a draw of R16.4 are writes of this value.
   - **A reload (agent's choice 80).** The value stays, so the focus and a dialog in the band stay through a reload, and the new copy draws them. A dialog in the pane closes: the new copy calls `$.ui.close` for the pane in `session.start` and writes the dialog as closed, with the focus on its pill. No run tested a pane through a reload. The first body row of a dialog in the band stays too. A move that runs at a reload ends: the new copy has no timer, so in `session.start` it writes the target row as the first body row (DEC-209, agent's choice 128).
   - **`/clear` and each swap.** The mod writes the value again after `session.load`, as each other value. A person cannot type `/clear` with the focus on, because that key ends the focus (R15.3).
   - **The gate.** The replay of the 174 golden states (R15.11) and the default look check (R13) pass after each task. The replay passes with its named exceptions; one of them is for the new dialog, from the task that changes the band (R15.11, DEC-209). The plain functions of `focus.ts` and `dialogs.ts` keep their inputs and results; only where the value lives changes.
9. **The effort level** (option A of RES-307; this rule changes R2.3 and R15.7).
   - `statuslineSession` holds two notes: the effort level of the last `turn.step` of the main conversation, and the text of the last draw of the live `Welcome` site. The newer note gives the effort level.
   - A draw of the `Welcome` site is a new note only when its text differs from the text of the note before **(agent's choice 69)**. Claude Code draws that site again for other causes, such as `/cd`. The note is a write after a draw (R16.4), so the model pill shows the new effort level 2 to 19 ms after that draw.
   - When the newer note is a `Welcome` text that names no effort level, the chain of R2.3 goes on: the variable `CLAUDE_CODE_EFFORT_LEVEL`, the saved setting, then `medium`. An older `turn.step` note counts for nothing then.
   - The model pill and the Model dialog read this one value. The dialog keeps no effort level of its own: `FocusState.effortSet` goes **(agent's choice 73, which replaces the agent's choice 64)**.
   - What the rule does:

     | Case | What the model pill shows |
     |---|---|
     | A typed `/effort`, the slider, the `/model` picker, a model change | The new effort level 4 to 24 ms after the change and the write after the draw, in a running turn too. A tool request of a running turn can still carry the old one (RES-307, point 5). |
     | The effort call of the Model dialog, at idle | The new effort level 19 to 24 ms after the call, and the write after the draw |
     | The effort call of the Model dialog, in a running turn | The old effort level until the turn ends. Claude Code runs the command only then, so the old effort level is what the session holds. |
     | A limit (`maxEffortLevel`) | The effort level that Claude Code set, not the one that was asked for. When the effort level does not change, no draw comes, and the pill stays. |
     | `CLAUDE_CODE_EFFORT_LEVEL` | Before the first turn the `Welcome` text names no effort level, and the pill shows the effort level of the variable. The mod reads the variable one time at the start **(agent's choice 84)**. Without that read the saved setting or `medium` shows, which can be wrong (RES-307, run e1). |
     | A turn with `ultrathink` | The effort level of that turn, until the next `turn.step` or the next new `Welcome` text. The pill does not go back when the turn ends **(agent's choice 85)**: in a session with no pick, only `turn.step` gives the typed effort level, and without that note the pill shows `medium`, a guess for a model with another default. |
     | A reload of the mod | Both notes stay in the state value. The `Welcome` text comes again 16 to 60 ms after `register`, and it is a new note only when it differs. |
     | `/clear` | Both notes are written again from the writer's copy, as the session keeps its effort level. |

   - **The reference test.** The stand-in of R15.11 changes no session, so no `Welcome` draw follows the effort call of state 21. In the states `main` 32, 34 and 37, on each of the three screens, the reference has `max` chosen in the EFFORT control. The build has `medium` there, the effort level of the model pill. These 9 states become one named exception of the replay, with this rule as its reason. The recorded calls do not change.
10. **Git.**
    - The classic file watch stays. The `classic.SessionStart` hook names `HEAD` and the six marker files of the directory of the session in `watchPaths` (R2.1), each time it runs.
    - The module flag `watchesGit` goes, and no state value takes its place. The `classic.FileChanged` hook acts while the option `statusline` is `on`. Claude Code keeps the watch list through a reload and through `/clear`, and the events reach the new copy of the mod 0.6 s after a change (RES-307, runs f1 and f2; RES-308, run c1). Today the new copy ignores them: `classic.SessionStart` does not come at a reload, so its flag stays `false`.
    - The hook does not compare the path. It starts one git read beside the draws, and that read writes `statuslineRepo` when the facts changed **(agent's choice 71)**. A mod hears each `classic.FileChanged`, also for a path that another plugin named (RES-307); a read that changes nothing writes nothing and draws nothing.
    - The git read of each 5 seconds stays (R2.1). It is the only source where the built-in guard loads, and after a move to another repo, where the watch paths are still those of the start.
    - This is way (a) of RES-307, part "Git: the classic watch". Way (b), the flag as a state value, is not taken: `/clear` removes that value, and the hook must set it again. Way (a) keeps nothing.
    - **The mod adds no `tool.call` hook for the tool `Bash` (agent's choice 77).** Such a hook tells a change by Claude's Bash tool 21 to 38 ms after the command, where the watch needs 0.6 s, and it is the only git event where the built-in guard loads (RES-307). Against it: it is one more hook in the path of each Bash call of the main conversation and of each sub-agent. The type file says that a hook that can match a tool "turns off for that tool ... a served call's live output", which no run tested for Bash. It misses a `!` command, each other tool and each change from outside, so the watch and the read of each 5 seconds stay in each case. R16.16 has the check of the guard.
11. **The timer and the clock.**
    - The repaint of each second, which the built mod has, goes (R1.4). One timer with a period of 5 seconds stays **(agent's choice 68)**. At each tick it starts the reads that are due: the session read, the git read and the gate read; each minute the account read and the round of the account data (R6); each 5 minutes the pull request read (R7.3). A read writes its state value when the value changed, and that write draws the site. The timer cannot go: with no timer, no read starts in a session where no event comes.
    - **The timer of a move (DEC-209, agent's choice 128).** A key that starts a move of the body of a dialog (R15.5) starts a second timer when none runs: `$.clock.every` with a period of 30 ms.
      - Each tick moves `bodyRow` 1 row to `bodyTarget`, with one read and one write of the focus value (R16.8). That write draws the band. The timer makes no other call, and no `$.ui.invalidate`.
      - The tick that gets to the target row removes `bodyTarget` and stops the timer with `cancel()`. A tick that finds no move stops it too: the wheel, Enter, Esc or a closed dialog ended the move.
      - With reduced motion no timer starts: the key writes the target row as `bodyRow`.
      - DEC-209 asks for a measure of the cost of the frames. One run of the build measures a move of 6 rows in a session with no model, and compares it with the prototype: a frame each 31 to 36 ms, and about 180 ms for the move.
    - **While a gate of R1.2 is closed, only the gate read runs (agent's choice 94).** The session read, the git read, the pull request read and the account read start from the timer, from `session.start` and from the events, and not from a draw. So without this rule they run for a statusline that does not draw, such as in screen reader mode, and the pull request read goes to the network. Each of these reads starts only while the host value in the writer's copy has no closed gate. When the gate read finds the gates open, each read starts at once. The gate read itself runs each 5 seconds, as before. A note of the effort level that comes while a gate is closed is not written **(agent's choice 97)**: after the gates open, the model pill shows the effort level of the variable, of the saved setting or `medium`, until the next note. The round of the account data does not run while a gate is closed either **(agent's choice 98)**: it sends requests on the person's login, and its answer shows nowhere then.
    - **The clock is no state value.** No value shows a second: the time to a reset shows minutes, or hours from one day on, and an age limit of R6.6 passes one time. The draw works each one out from a kept target time and `$.clock.now()`, as today. At each tick the timer works out these texts with no mods API call, and it calls `$.ui.invalidate("ui.render")` only when one differs from the last draw. A text is then at most 5 seconds late (RES-308).
12. **What changes for a person.**
    - Sooner:
      - The effort level of the model pill shows at once after each change. Today it shows at the next turn.
      - The Model dialog opens with the effort level of the model pill.
      - The model, fast mode and the context pill follow their event. Today they show after up to 1 second.
      - A change of the branch shows 0.6 s after it, also after a reload of the mod. Today it shows after up to 5 seconds then.
      - After a reload of the mod, such as a change of an option, the pills show at once, and the focus and a dialog in the band stay.
      - A new session shows the pull request number at once, when a session of the same working tree read it in the last 24 hours.
    - No more on the 1-second timer: each pill. A draw comes when a value changes, and when a text of the clock changes: one time each minute at most.
    - Later: a change that no event tells shows after up to 5 seconds, not 1 second. The runs found no such change of the directory, the model, fast mode or the context. A change that Claude Code makes itself, such as a fallback model, is not verified (RES-308).
    - Other: a cut that the key `t` turned on stays through `/clear`. Today `/clear` ends it. A cut that `t` turned off comes back by itself after 15 to 20 seconds, and at `/clear` (R15.6, DEC-206).
    - As it is: the look of each pill (R13); the focus and the dialogs (R15), with the one exception of R16.9; the git read each 5 seconds, the pull request read each 5 minutes and the rates of the account data.
13. **Tests** (seam 2) **(agent's choice 72)**:
    - **The stand-in for the mods API** gets state values and a store, with the rules of Claude Code that R16 rests on:
      - a state value has a version; a write with a wrong `ifVersion` gives `isSet: false`; a value that is not written reads as absent at version 0;
      - a write is refused while a draw of the stand-in runs;
      - a write of a value that a draw read runs that draw again, also for an equal value;
      - a stand-in `/clear` removes each state value with no `lasts`, and a stand-in reload keeps each one and gives the mod a new memory;
      - the store has a version for each key, and it stays through a stand-in session end;
      - for the new dialog (DEC-209): the stand-in raises `ui.scroll` for the band, gives a draw of the band its viewport with `isFullscreen`, and runs a timer of `$.clock.every` tick by tick.
    - One test fails when a draw makes a call of the stand-in other than `$.clock.now()` and the reads of its state values. It also runs for a draw of the band with a dialog whose body scrolls, and for each frame of a move (DEC-209).
    - One test for each event of the table of R16.3: the stand-in raises the event, the state value changes, and the site draws one time. One test for each case of the table of R16.5.
    - One test of the loop rule of R16.4: a draw, its write, one more draw, and no further write.
    - **The replay of R15.11** runs on this stand-in. It compares the calls of the actions with the table of RES-303, as today; the writes of the state values of R16.2 are not in that list, and the replay does not compare them. The write of the key `t` is an action, as today.
    - The default look check of R13 and the replay pass after each task of the build.
14. The hooks `session.state`, `session.load` and `config.set` are new. The mod registers them only while the option `statusline` is `on`, as the hooks of the focus **(agent's choice 74)**. The `ui.scroll` hook of the new dialog is registered in the same way (DEC-209). It takes an event only for a dialog of the mod whose body scrolls and that is not taller than the band. It passes each other event on: an event of a pane, of a band with no such dialog, and of a low window (R15.5) **(agent's choice 129)**.
    - **Changed by DEC-215 (agent's choice 185).** The switch can be in a project or local file, which `register` cannot read. So the mod registers these hooks in `session.start`, after the scope read of R9.5, with `on`, when the switch is `on` at the scope. They are the hooks of this point and the hooks of the focus: `ui.key`, the draws of the band and of the pane, and `ui.close`. A hook that `session.start` registers works (RES-317, P1; type file, `Register`).
    - **Changed by row 84.** The `command.run` hook of the command `statusline-focus` is none of them: the mod registers it in `register`, for each session (R15.1). It hears only that command, and no key and no wheel.
    - What stays of the choices 57, 74 and 129: all of it. With the switch `off` at the scope, or with no statusline font (R1.7), none of these hooks is there, and the mod hears no key. Each new copy of the mod registers them again in its own `session.start`.
    - One path holds for each scope: the mod registers none of these hooks in `register`, also when the user settings have the switch `on`.
15. **The rules that R16 changed.** The amendment of 2026-12-02 changed these texts, so that each one agrees with R16: R1.4 (no repaint on a timer); the table of R2 (the source of the directory, and the sentence before the table); R2.1 (the git read after a reload); R2.3 (which note wins, and the variable); R6.5 (the account data in the store); R7.3 (the store entry); R15.6 (the key `t` and `/clear`); R15.7 (the effort level that the Model dialog opens with); R15.11 (the new exception, and the stand-in); the agent's choices 10 and 64; "Project Structure" (three new files and the state declaration); "Testing Strategy" (the tests of R16.13); and the list `sources` of this file.
16. **A check at checkpoint 56,** with Peter's approval at that time: one session on his login shows whether the built-in guard loads. Where it loads, the docs say that a `classic.*` hook and a `session.compact` hook of a person's mod do not run (RES-307): the git facts then come only from the read of each 5 seconds, and the session-end message is not ready again after a compaction (R8.4). No session with the guard was tested. The check needs no model request.

## Tech Stack

- The mod: TypeScript modules that Claude Code loads with no build step (DEC-164). The mods API of Claude Code, tested on 2.1.335, the minimum version (DEC-218), and before on 2.1.334; the API is early access and "may change between releases without notice" (RES-290). No Node and no Bun inside the mod.
- Scripts and tests: Bun `~1.5.0` (`package.json` `engines`, DEC-221), `bun:test`.
- The font build: TypeScript on Bun, with no library (RES-274).
- The screen test: `@xterm/headless` 5.5.0, as a new `devDependency` (DEC-155, RES-270).
- Data: the name list of Nerd Fonts 3.5.1 (`glyphnames.json`, MIT), shipped as a text file (DEC-159).

## Commands

The existing commands stay. New and changed ones **(agent's choice for the names)**:

```text
bun run typecheck              # tsc --noEmit && tsc --noEmit -p mod/tsconfig.json
bun run lint                   # oxlint, now also over mod/
bun run format:check           # oxfmt --check, now also over mod/
bun test                       # all bun:test files, mod/ and scripts/statusline/ included
bun run statusline:options     # writes userConfig, OPTIONS.md and the doc table from the option table; -- --check in bun run check
bun run statusline:font        # the font build (also started by the setup)
bun run statusline:screen      # the screen test in real Claude Code sessions
bun run statusline:golden      # the capture of R13; Peter's machine only
bun run statusline:golden-focus  # the import of the focus reference of R15.11; Peter's machine only
bun run check                  # the repository check, with statusline:options -- --check added
bun run validate               # the host validators, claude plugin validate included
```

CI: a new workflow `statusline-screen` runs the screen test with Claude Code 2.1.335, the minimum version (DEC-218), and the newest version, a dummy key and a throwaway config folder, with no login (DEC-155). It runs for each pull request that changes `mod/`, `scripts/statusline/`, `.claude-plugin/plugin.json` or `scripts/hooks/claude-code.json`; before each release; and one time each day (DEC-155, the agent's choice inside it). CI runs the plans in five parallel parts (DEC-220).

## Project Structure

```text
mod/
  register.ts                  the one entry file: each hook, each a short call into a feature folder (DEC-164)
  tsconfig.json                the type check of the mod: no Bun types, JSX for the tree
  statusline/                  the statusline feature
    start.ts                   the start function, called from the one session.start hook
    api.ts                     the only file that calls the mods API; turns API answers into plain inputs
    options.ts                 the option table: key, title, kind, values, default, definition (R9.4, R12)
    layout.ts, levels.ts, pill.ts, pills-left.ts, pills-right.ts, icons.ts, account.ts, account-file.ts,
    account-facts.ts, account-pills.ts, settled.ts,
    pull-request.ts, session-end.ts, tree.ts, draw.ts, git.ts, start.ts
    atoms.ts                   the state values of R16.2, the writer's copy and the write after a draw (R16.4)
    session-read.ts            the session read and the gate read (R16.1, R16.3)
    session-events.ts          what each event of R16.3 and R16.5 does with the session value
    store.ts                   the two store values of R16.6
    cut.ts                     the fixed cut and the width cut of a name (R4)
    focus.ts                   the focus state, the keys, the dim pills and the pill hints (R15.1 to R15.4)
    dialogs.ts                 the Directory dialog and the Model dialog as props for mod/ui, and their actions as plain data (R15.6, R15.7)
    data/nerd-font-names.txt   the name list (R5.5)
    __tests__/                 bun:test files, golden files of R13
    __tests__/golden-focus/    the focus reference of R15.11: the states, the corner pictures
  ui/                          the shared components of DEC-184 (R15.8)
    dialog.ts, hints.ts, segment-control.ts, select.ts, label.ts
    dialog-body.ts             the first body row of a dialog after a key and after a wheel tick, as plain functions (R15.5)
    glyphs.ts                  the glyph codes of R15.9, compared with the font build's tables
    picture.ts                 the panel corner pictures
    __tests__/                 bun:test files at seam 2
types/index.d.ts               the state declaration of the mod (RES-288): the seven state values of R16.2
scripts/statusline/
  font/                        the font build (R10) and its tests; ui-glyphs.ts adds the glyph sets of R15.9, and __tests__ holds their hashes
  setup/                       the setup scripts of R11: find, install, wait, config lines, settings, version, the key binding
  options/                     the generator of R9.4 and R12
  golden/                      the capture tool of R13, and the import of the focus reference of R15.11
  screen/                      the screen-test harness and its plans (DEC-155)
scripts/hooks/claude-code.json gets "modules": ["../../mod/register.ts"] (RES-288)
skills/setup-brain/STATUSLINE.md          the setup steps (DEC-130)
skills/setup-brain/statusline/OPTIONS.md  the option definitions, generated
docs/statusline.md                        the user doc
licenses/                                 the Nerd Fonts notice for the name list
.github/workflows/statusline-screen.yml   the screen test in CI
```

- The entry file is outside `hooks/`, because `hooks/` holds vendored files (DEC-164). `scripts/hooks/claude-code.json` is Brain-owned and named by `plugin.json`, and a `modules` key there loads (RES-288). The marketplace install is proved in Phase 0.
- Each later feature (the views, the opening question, the board tool) gets its own folder beside `statusline/` and its hooks in `register.ts` (DEC-164). `mod/ui/` is the one shared folder; each feature draws its dialogs with it (DEC-184).
- Only `api.ts` and `register.ts` call the mods API. An action of a dialog is plain data that `api.ts` runs, so a test at seam 2 can record it (R15.11). Each state key and each option key starts with the name of its feature (RES-288).
- The plugin has no `*.test.ts` file that `claude plugin test` must run; the four kinds of test of DEC-155 do not use that command (DEC-164).

## Code Style

The rules of `AGENTS.md` hold: Bun, `bun:test`, tests in `__tests__/<file>.test.ts`, oxlint and oxfmt. For the mod:

- The logic is plain functions with no call of the mods API and no import of `claude-code`, so `bun:test` can import them (DEC-155, RES-288). Only `api.ts` and `register.ts` call the API. `register.ts` may import a plain function directly (such as `config-rows.ts`), because `bun:test` cannot import `api.ts` (task 17).
- No `node:`, no `Bun`, no `setTimeout`, no `require`, static imports only, with no file extension: an import that ends in `.ts` fails `bun run validate` with TS5097 (RES-288, RES-295).
- Each hook catches its own error, because one error stops the full mod (DEC-164).

```ts
// mod/register.ts — each hook is a short call (DEC-164)
import { startStatusline, drawStatusline, describeStatuslineRow } from "./statusline/api";

export function register(on, options) {
  on("session.start", ($, e, next) => {
    try { startStatusline($, options); } catch (error) { $.ui.log(`statusline: ${error}`, { to: "debug" }); }
    return next(e);
  });
  on("ui.render", { component: "StatusLine" }, ($, e, next) => drawStatusline($, e, next, options));
  on("config.describe", ($, e, next) => describeStatuslineRow($, e, next, options));
}

// mod/statusline/levels.ts — plain logic, tested with bun:test
export function contextLevel(tokens: number, window: number, limits: ContextLimits): Level {
  const critical = Math.min(limits.largeWindowCriticalTokens, (window * limits.smallWindowCriticalPercent) / 100);
  const warning = Math.min(limits.largeWindowWarningTokens, (window * limits.smallWindowWarningPercent) / 100, critical);
  return tokens >= critical ? "critical" : tokens >= warning ? "warning" : "good";
}
```

Task 01 checked the call names against the type file of 2.1.334: it has no `$.log`, and a hook logs with `$.ui.log(text, { to: "debug" })`.

## Testing Strategy

The seams are the four kinds of test of DEC-155, which Peter accepted on 2026-12-01. No test needs a step by hand.

1. **Plain functions** with `bun:test`, in the repo checks: the layout rules, the fixed cut and the width cut, the levels, the option values, the icon lookup, the copy code rule, the model match of R6.4, the pull request rule, the account file, the font tables, the focus state and its keys, the hint conditions, the actions of the dialogs as plain data, and the first body row of a dialog after a key and after a wheel tick, with the minimum height and the low window (R15.5, DEC-209).
2. **The rows that the mod returns** for given inputs, with a stand-in for the mods API, with `bun:test`, in the repo checks. The default look check of R13 is at this seam. The reference test of R15.11 is at this seam too: it replays the key sequence of each of the 174 golden states on the built mod and compares every cell, each picture and each recorded call (DEC-185). In the 29 states of the new dialog it does not compare the rows of the band (R15.11, DEC-209). The components of `mod/ui/` have their own tests at this seam; the tests of `Dialog` hold the rows of the new dialog. The stand-in has state values and a store, and the tests of R16.13 are at this seam: no call in a draw but the clock and its state values, one test for each event of R16.3 and each case of R16.5, and the loop rule of R16.4. For the new dialog the stand-in also raises `ui.scroll` and runs the timer of a move (R16.13).
3. **The manifest test**, in the repo checks: each default has the type of its field, each pick default is in its list, each option has its definition (R12.3), and the generated places match the table (DEC-142).
4. **The screen test** in real Claude Code sessions with the harness of RES-270 (`@xterm/headless`), in CI with no person (DEC-155). It runs in the two renderers (DEC-161). It reads cells and colors, not shapes. A focus plan binds Ctrl+X S in the throwaway config folder and checks that the focus, a dialog, Enter and Esc work and that the prompt keeps its text **(agent's choice 40)**. Two plans for the new dialog run in fullscreen rendering only (DEC-209). At 160 by 44, the row "↓ 2 more" of Claude Code shows only while the pointer is over the dialog, and a wheel tick moves the body. At 160 by 30, the dialog is taller than the band, and the wheel scrolls the band of Claude Code.

Each rule of the new dialog has one test, at one seam (DEC-209, DEC-210). The rules of the first body row are at seam 1. The rows of the dialog, the frames of a move and the state rules are at seam 2. What only Claude Code can show is at seam 4: the wheel under the pointer and the low window.

The font build has one more check: each glyph of R15.9 equals the frozen font by its hash (R15.11). It runs with `bun:test` where the source file is installed.

Other shapes and looks are not in a test: Peter looks at the checkpoints (DEC-126, DEC-148, DEC-155), and at the focus checkpoint he compares the built mod with the frozen prototype (DEC-185). He looks at the new dialog alone, at its own checkpoint (R15.12, DEC-209). Each test with a login, a real model or fast mode follows R14.

## Boundaries

- Always:
  - Keep `~/.claude/statusline.ts` and Peter's job working until Peter switches (IDEA-022 standing rules).
  - Use a throwaway config folder and a dummy key in each test session, with the variables of RES-285 that stop unplanned requests.
  - Ask through ask-user-question before each write outside the repo in a test. In the setup, the questions of R11.1 are the only ones, and one yes covers each write of the setup (DEC-216).
  - Stage files by name; keep unrelated work and the other worktrees as they are.
  - Hold the focus and the dialogs to the reference of R15; a difference needs a decision (DEC-185). DEC-209 is such a decision: the dialog in the band in fullscreen rendering follows R15.5, also where the frozen prototype has another form.
- Ask first:
  - Each use of Peter's login, each real model call, each run in fast mode (DEC-170).
  - Each change to Peter's terminal config, fonts or `~/.claude/settings.json`.
  - A new dependency beyond `@xterm/headless`.
  - A change of a decision record that this spec follows.
- Never:
  - Read the keychain or the credentials file, or hold a token in the mod (DEC-125).
  - Send the client name of Claude Code in a request.
  - Put the raw usage answer of RES-294 into the repo (DEC-171).
  - Ship a font file or a glyph (DEC-124).
  - Commit or push before Peter asks.
  - Change the frozen prototype in `~/Dev/ACMElabs/brain-statusline-scratch/session-5/row89/final/` (DEC-185).
  - Put the outline points of a glyph into the repo (DEC-124, R15.11).

## User Stories

1. As Peter, I want the mod to draw my statusline as my script does today, so that I can retire `~/.claude/statusline.ts`.
2. As Peter, I want the weekly limit of my model in the model pill, also in fast mode, so that I see how much of it I used.
3. As a user in fast mode, I want the usage pills from the account data, so that the pills do not go empty when Claude Code gives no limits.
4. As a user, I want the usage credits pill with the amount used, the monthly limit, the credits left and the reload, so that I see what fast mode costs.
5. As a user with no login, I want no usage credits pill, so that the statusline shows nothing that tells me nothing.
6. As a user, I want the context pill to warn me at the token count where answers get worse, so that I start a new session or use `/clear` in time.
7. As a user with a small context window, I want the context limits in percent of the window, so that the pill warns me before the window is full.
8. As a user, I want to change the four context limits, so that I can follow newer models.
9. As a user, I want the mod to tell the agent to prepare the end of the session at the level critical, so that the next session starts from a clean point.
10. As a user, I want to turn the session-end message off, so that the agent is not told to stop when I do not want it.
11. As a user, I want the repo pill to show the branch and the state of the working tree, so that I see an unfinished merge or rebase.
12. As a user in a linked worktree, I want the worktree icon, so that I know that I am not in the main checkout.
13. As a user with an open pull request, I want its number in the repo pill, so that I know that the branch has one.
14. As a user who does not want network reads for the pull request, I want to turn that read off.
15. As a user, I want to turn off the account data requests, so that the mod does not use my login for addresses that are not documented.
16. As a user, I want to set the icon of each pill and segment by the cheat-sheet name or code, so that I can pick any Nerd Font icon.
17. As a user, I want a changed icon to show at the next draw, so that I need no new build and no new window.
18. As a user, I want to set or remove the label of each pill and segment, so that the statusline says what I want.
19. As a user, I want to turn each pill, segment, progress bar and progress value on or off, so that the statusline shows only what I need.
20. As a user with a narrow terminal, I want the pills to get smaller step by step before they move to a second row, so that I keep one row as long as possible.
21. As a user with a very narrow terminal, I want long names cut with `...` and parts hidden in a fixed order, so that the most important pills stay.
22. As a user with a low terminal, I want one pill row, so that the hint line of Claude Code stays on the screen.
23. As a user of the classic renderer, I want the same statusline as in fullscreen rendering.
24. As a user of a screen reader, I want no statusline of special glyphs, so that my screen reader does not read them.
25. As a user with my own `statusLine` command, I want Brain to leave it in my settings, so that it still shows in each project where the Brain statusline is off (DEC-216).
26. Gone by DEC-216: the story of a user who switched and wanted the old statusline back. The setup moves no command.
27. As a new user, I want one setup that builds the font, writes my terminal config and enables the statusline, so that I need no step by hand.
28. As a user of Ghostty or iTerm2 on macOS, I want the setup to write the config of my terminal, so that the glyphs show (DEC-210).
29. Gone by DEC-210: the story of a user of Apple Terminal, who wanted a full font for a profile.
30. Gone by DEC-210 and DEC-211: the story of a user on Linux, who wanted the setup for Ghostty and kitty.
31. As a user with no Nerd Font, I want the setup to offer the download, so that I need not find it myself.
32. As a user, I want one yes to cover the setup and a last message that lists each file that changed, so that I answer few questions and still know what changed (DEC-216).
33. As a user, I want a clear definition of each option in `/config`, in the setup and in the docs, so that I know what each one does.
34. As a user, I want `/config` to show only the main switches until I ask for all options, so that the menu stays short.
35. As a user on an older Claude Code, I want no error, and the setup to tell me to update.
36. As a user who has not run the setup, I want no change to my sessions after a Brain update, so that Brain does not surprise me.
37. As a maintainer, I want the screen test to run in CI by itself, so that a new Claude Code version that breaks the statusline shows the next day.
38. As a maintainer, I want a test that the default look equals the script, so that each difference is one that a decision names.
39. As a maintainer of the views or the opening question, I want a mod layout with one folder for each feature, so that my branch works mostly in its own files.
40. As a user with a long directory name, I want it cut at 20 cells with `…`, so that the directory pill stays short in each row.
41. As a user with a long project name or branch name, I want each one cut at its own length, so that the repo pill stays short.
42. As a user, I want to turn each fixed cut off or set its length, so that I see as much of a name as I want.
43. As a user with a narrow terminal, I want one mark `…` of one cell for each cut, so that a cut name keeps as many characters as possible.
44. As a user, I want the right group at the right edge in one row and at the left edge in a second row, so that the pills line up.
45. As a user, I want a pill at the level warning in orange `#f58130`, so that a warning stands out from the pink of good.
46. As a user, I want an effort level in the model pill before the first turn, so that the pill shows a level from the start of the session.
47. As a keyboard user, I want Ctrl+X S to give the statusline the focus, so that I can act on a pill with no mouse.
48. As a user, I want the other pills dim while a pill has the focus, so that I see which pill has it.
49. As a user, I want a hint row that names only the keys that can act now, so that I do not try a key that does nothing.
50. As a user, I want `c` to copy the path of the directory at once, so that I need no dialog for it.
51. As a user, I want `t` to show a cut directory name in full for this session, so that I can read it and cut it again.
52. As a user, I want to open the directory in Finder or in Cursor from the Directory dialog, so that I need not find it by hand.
53. As a user, I want to change the model, the effort level and fast mode from the Model dialog, so that I need no slash command.
54. As a user, I want Enter to apply a dialog with no confirmation and Esc to close it, so that a dialog takes one key to finish.
55. As a user, I want the prompt to get my keys again after a dialog, so that I can type at once.
56. As a user, I want the focus and the dialogs to leave a running turn alone, so that I can use them while the agent works.
57. As a user who collapsed the band, I want the dialog in a pane, so that the dialog still opens.
58. As a user of the setup, I want it to leave a key binding that another action holds, so that it does not change my keys (DEC-216).
59. As a user who writes Inuktitut, Glagolitic, Coptic or early Cyrillic text, I want the setup to tell me that this text shows statusline shapes, so that I know why.
60. As a maintainer of a later feature, I want shared dialog components in `mod/ui/`, so that my dialogs look and act as the statusline dialogs.
61. As Peter, I want a test that holds the build to the frozen prototype cell by cell, so that the look that I refined does not drift.
62. As a user in a window of 44 rows, I want each dialog in its full form with a body that scrolls, so that a control looks the same at each window height (DEC-209).
63. As a user with a mouse, I want the wheel to scroll the body of a dialog while the pointer is over it, so that I can see each control with no key (DEC-209).
64. As a user who installs Brain for one project, I want the statusline on in that project only, so that my other projects do not change (DEC-215).
65. As a user who installs Brain for one project, I want the setup to change no user setting, so that nothing is global (DEC-215).
66. As a user who runs `/setup-brain`, I want one short question at its end that offers the statusline, so that I need not know the request (DEC-216).
67. As a user with a statusline of my own, I want one short question before the Brain statusline takes its place in this project, so that it does not surprise me (DEC-216).
68. As a user who sets an option in a project file, I want `/config` to tell me so, so that I do not change the user value by mistake (DEC-215).
69. As a person who clones a repo with the statusline on and has no statusline font, I want no wrong glyphs and one line that names `/setup-brain`, so that I know what to do (DEC-217).

## Out of scope

- A release without the account data (DEC-126).
- The vim mode text and the review state of a pull request (DEC-127).
- A pill for the permission mode (DEC-129).
- A look without the statusline font, and a statusline on a host that is not Claude Code (DEC-131).
- Color options, and a second layout of the context pill (DEC-137).
- A level rule that follows auto-compact (DEC-138).
- A statusline in screen reader mode (DEC-161).
- A rule for the cut by an open task list (DEC-162).
- An option that decides if the mod draws over a person's own `statusLine` command (DEC-163). The mod draws over it wherever the statusline is on (DEC-216).
- The removal or the move of a person's `statusLine` command by the setup (DEC-216).
- A change of a project or local settings file that applies in a running session (R9.6).
- A setup on Windows or Linux, and a setup for kitty or Apple Terminal (DEC-173, DEC-210, DEC-211).
- The views, the opening question and the board tool: they get their folders in their own branches (DEC-164).
- Options for the rates of the account data, the age limits, the repaint time and the pull request read time: they are constants (DEC-137, DEC-156, DEC-157).
- A click or a double click on a pill: no click reaches the `StatusLine` site (RES-299, DEC-186).
- A focus stop or a dialog for a pill other than the directory pill and the model pill (DEC-185, DEC-186).
- A second dialog for a pill, a second look for a part, and the `v` key of the prototype (DEC-185).
- A floating dialog, and a dialog with no `[-]` mark (DEC-183).
- A model change for this session only (DEC-187).
- Options for the look of the focus and the dialogs: colors stay no option (DEC-137).
- The new dialog in the classic renderer and in the pane, and a wheel there (DEC-209, point 10).
- For a low window: a smaller header or footer, the dialog in the pane, no dialog, or no focus (DEC-209, "Considered Options").

## Prior-art tests

- `scripts/__tests__/` and the `__tests__` folders under `scripts/`: the `bun:test` form of this repo for plain functions and for a generator with a `--check` mode.
- `scripts/plain-talk/` with its `--check`: the pattern for a generated file that `bun run check` compares (R9.4, R12.1).
- `~/Dev/ACMElabs/brain-statusline-scratch/harness/run.ts` and `session-3/row63/harness/compare.ts`: the screen harness and the cell compare of RES-270 and RES-289, which move into `scripts/statusline/screen/`.
- `~/Dev/ACMElabs/brain-statusline-scratch/session-3/row66/allicons/build-all.ts`: the proof of the font build on Bun (RES-291), the base of `scripts/statusline/font/`.
- `mod/statusline/__tests__/default-look.test.ts` and `scripts/statusline/golden/`: the golden form and the cell compare that the reference test of R15.11 follows.
- `~/Dev/ACMElabs/brain-statusline-scratch/session-5/row89/final/`: `harness/golden.ts` (the captures), `check-font.ts` (the glyph compare), `font/build-r89.ts` (the glyph sets) and `plugin/mod/proto.tsx` (the reference behavior). They are the reference, not code to copy into the repo.

## Success Criteria

1. With `statusline` `on` at the scope and the font set up, with or without a `statusLine` command of the person's own (DEC-216), a new Claude Code 2.1.335 session (DEC-218) draws all pills at the `StatusLine` site, in fullscreen rendering and in the classic renderer. The screen test shows it in CI.
2. With `statusline` `off` at the scope, with a `statusLine` command of the managed settings, in screen reader mode or on a version before 2.1.335 (DEC-218), the mod draws nothing and shows no error. The screen test shows each case it can reach.
3. The default look test of R13 passes, with only the exceptions of its table.
4. Each of the 85 options of R9 changes the pills as its definition says. A test at seam 1 or 2 covers each option.
5. The manifest test passes: types, pick defaults, definitions, and the generated places match the table. `bun run validate` passes with only its one approved warning.
6. `/config` shows 5 statusline rows while `statuslineAllOptions` is `off`, and 85 while it is `on`.
7. The mod asks the usage address at most one time in 30 minutes and the credits address at most one time in 5 minutes for one config folder, with 4 open sessions; it waits 1 hour after a 429. A test with a stand-in clock and a stand-in file shows it.
8. The model match of R6.4 finds the entry `Fable` for `claude-fable-5-2` in a made-up answer with the structure of RES-294.
9. The session-end message goes one time when the context gets to critical, again after a compaction, and never while its switch is `off`. Peter's approved test with a real model shows that the agent follows it.
10. The font build makes `Brain` from Google Sans Code Nerd Font 3.5.1, with each icon copy at its copy code, in under 5 seconds, and Core Text loads the font. `Brain Mono` and the load by fontconfig are gone (DEC-211).
11. The setup sets the statusline up on macOS in each picked terminal of Ghostty and iTerm2. It asks which of them it configures and asks before each install of an app. One yes covers its writes, it removes no `statusLine` command, and its last message lists each file that changed (DEC-210, DEC-212, DEC-216).
12. Peter confirms the look at each checkpoint: the font checkpoint, checkpoint 1 (pills without account data), checkpoint 2 (account data) and checkpoint 3 (the setup, Peter's switch and iTerm2). The looks in kitty and on Linux and checkpoint 4 (Apple Terminal) are gone (DEC-210).
13. Peter switches from his script with the setup of the released plugin, in each project where Brain is installed (DEC-214). There `~/.claude/statusline.ts` and its job are not necessary any more; his script still shows in each other project (DEC-216).
14. `bun run check` passes, and the release has a Changeset.
15. With the default options, a directory name, a repo name and a branch name longer than 20 cells show 19 cells and `…`, and the width cut ends a name with `…`. A test at seam 1 covers each length rule of R4.1.
16. Ctrl+X S focuses the directory pill; Left and Right move the focus; the other pills go dim; the hint row shows only the hints that can act; Esc and each other key end the focus. A running turn goes on with no interrupt. The screen test shows it in both renderers.
17. The Directory dialog and the Model dialog open with Enter, apply with Enter with no confirmation, and close with Esc. Each action makes exactly the calls of RES-303's table, and only for a changed value. With the band collapsed, the dialog opens in a pane.
18. The multi form of `Select` meets the measures of R15.8 in tests at seam 2, and Peter confirms its look in the test dialog at the focus checkpoint.
19. The reference test of R15.11 passes: each of the 174 golden states draws the same cells and pictures as the frozen prototype, with no exception that a decision does not name. DEC-209 names one: in the 29 states of the new dialog the replay does not compare the rows of the band (R15.11).
20. The font build adds the 656 glyphs of R15.9, and each one has the hash of the font golden when the source is Google Sans Code Nerd Font Mono SemiBold 3.5.1: the hash of the frozen font's glyph, or for the 46 moved shapes the hash of the built glyph (DEC-202).
21. The setup writes the Ctrl+X S binding with no question of its own, and not when another action holds the keys (DEC-216). It keeps a copy of `keybindings.json`, and maps the four new ranges in each supported terminal.
22. Peter confirms at the focus checkpoint that the built mod looks and acts as the frozen prototype in Ghostty, in both renderers. He confirms the new dialog at its own checkpoint (R15.12, DEC-209).
23. In fullscreen rendering, a dialog in the band has its full form at each window height (R15.5, DEC-209): a header and a footer that do not move, a body that scrolls by Up and Down and by the wheel, EFFORT beside FAST MODE, and the minimum height. A dialog that fits the band equals the reference where the reference has the same form. The tests of the Testing Strategy show each rule.
24. With `statusline` `on` only in `.claude/settings.json` or `.claude/settings.local.json` of a project, a new session in that project draws the pills, and a session in another project draws none. The local file wins over the project file, and the project file over the user settings. A test at seam 2 and one plan of the screen test show it (DEC-215).
25. With Brain installed for a project, the setup writes the switch into the settings file of that scope and changes no file in the config folder of Claude Code but `keybindings.json`. A test of the settings script shows it (DEC-215).
26. `/setup-brain` ends with the question "Enable the Brain statusline?". After a yes it asks at most one question for a statusline of the person's own, the terminal question, and one question for each app to install. The setup text has no other question (DEC-216).
27. With the switch `on` at the scope and no record of the font build, a new session draws no pill, has no hook of the focus, and shows the line of R1.7 one time. `/setup-brain` then makes the offer. A test at seam 2 and one case of the screen test show the mod; a test of the settings script shows the font fact for the offer (DEC-217).

## Choices of the agent

These rules are the agent's choices where a decision left the rule to the spec. Each one is cheap to change before the build.

| # | Choice | Where |
|---|---|---|
| 1 | The mod also reads the setting `statusLine`, not only `e.props.text`. Changed by choice 187: the mod reads the setting of the managed settings only, because a person's own command is no gate (DEC-216) | R1.2 |
| 2 | With an unknown Claude Code version the mod draws | R1.2 |
| 3 | The git state is read each 5 seconds and on events | R2.1 |
| 4 | With no `cachedExtraUsageDisabledReason` the usage credits pill shows by the account data | R2.6 |
| 5 | The rules for a number that makes no sense | R3.5 |
| 6 | An empty row when no pill fits | R4.5 |
| 7 | The code form of an icon value, the copy code rule, and the fallback to the default for a value that the mod cannot use | R5 |
| 8 | Replaced by DEC-188 on 2026-12-02: a session with a token variable takes no part in the account data. Before: no credits request while a token variable is set | R6.2 |
| 9 | The exact model match | R6.4 |
| 10 | The name and the fields of the shared account file. Changed by choice 82 on 2026-12-02: the fields stay, and the value moves into the store | R6.5 |
| 11 | The pull request read each 5 minutes and at a branch change | R7.3 |
| 12 | A note that waits through a compaction is a known limit | R8.5 |
| 13 | The order of the rows in `/config` | R9.3 |
| 14 | One source and a generator for the manifest and the definitions | R9.4, R12.1 |
| 15 | The font build writes `statusline-font.json` | R10.6 |
| 16 | The old `statusLine` command is kept in `brain-statusline-previous.json` in the config folder. Gone by DEC-216: the setup moves no command | R11.3 |
| 17 | Apple Terminal only from macOS 26. Gone by DEC-210 | R11.4 |
| 18 | The condition for the note in the final report of the repo setup | R11.10 |
| 19 | The folders of the mod and the command names | Project Structure, Commands |
| 20 | The CI workflow runs for a pull request that touches the mod, before a release and each day | Commands (DEC-155) |
| 21 | The setup moves only the `statusLine` entry of the user settings, and names an entry of a repo's settings. Gone by DEC-216: the setup moves no command. Choice 191 has the rule for an entry of each scope | R11.3 |
| 22 | At step 3 a person's own icon, or `none`, stays in the place of the progress icon | R4.2 |
| 23 | One version gate for the whole feature: below 2.1.335 no draw, no request, no file write and no session-end message. Changed by DEC-218: the version was 2.1.334 | R1.2 (RES-295) |
| 24 | After a compaction the session-end message is ready again from the first changed token count | R8.4 |
| 25 | A cut length below 9 takes 9; not finite or below 0, the default; not whole, the whole number below it (proposed in DEC-178) | R4.1 |
| 26 | The fixed cut does not split a character that takes two cells | R4.1 |
| 27 | The keys and titles of the six cut options, and their rows right after the label of their pill or segment | R9.1, R9.3 |
| 28 | The text and progress colors of the level warning, `#fff1e6` and `#b85f22`, as the reference has them (DEC-182 left them to the agent) | R3.6 |
| 29 | The focus command is `statusline-focus`, with `immediate: true` | R15.1 |
| 30 | The setup keeps a copy of `keybindings.json`, changes a binding of `ctrl+x s` only after a yes, and its "turn it off" branch removes its own binding. Changed by choices 194 and 195: a binding that another action holds stays with no question, and "turn it off" removes the binding only for an install of the scope `user` | R11.8 |
| 31 | The hint `t` shows while the directory name is longer than its fixed cut length, not "longer than 11 characters" as the prototype has it. Changed by DEC-207 on 2026-12-03 (task 71): the hint shows only while the fixed cut is also `on` in the options | R15.4 |
| 32 | On Linux the first item of the Directory dialog says "Open in file manager" and runs `xdg-open`; Open in Cursor runs `cursor` | R15.6 |
| 33 | A failed action draws nothing and writes one line to the debug log | R15.6 |
| 34 | Confirmed by Peter on 2026-12-02 (DEC-189): the Model dialog makes a call only for a changed value: model, then effort, then fast mode | R15.7 |
| 35 | The form of the golden data in the repo, the removed log text, the cells of Claude Code that are not compared, and the cut switches `off` in the replay | R15.11 |
| 36 | The font golden is one SHA-256 for each code, not the outline points | R15.11 |
| 37 | The build adds only the 656 glyphs that version 5.0 draws | R15.9 |
| 38 | The letter sets follow the person's terminal style; the equality holds for SemiBold 3.5.1 | R15.9 |
| 39 | The pill shapes, the dim pills and the option helpers of the pills stay in `mod/statusline/`, not in `mod/ui/` | R15.8 |
| 40 | The screen test gets one focus plan in both renderers. Task 68 added a second plan, `focus-pane.json`, for the Model dialog in the inline pane: one session in the classic renderer at 210 by 60, with `CLAUDE_CODE_SKIP_FAST_MODE_ORG_CHECK=1` for the `fast` row, as the golden runs had it; fast mode stays off. Extended for DEC-209 (task 73): two more plans for the new dialog, in fullscreen rendering only, at 160 by 44 for the wheel under the pointer and at 160 by 30 for the low window; and the focus plan checks the Model dialog of fullscreen rendering in its new form | Testing Strategy |
| 41 | The focus command does nothing while the mod does not draw | R15.1 |
| 42 | The session value of `t` is a `$.state` value | R15.6 |
| 43 | Reversed by Peter on 2026-12-02 ("Build both now"): `Select` gets its single and its multi form now | R15.8 |
| 44 | The test dialog of the multi select: with the variable `BRAIN_STATUSLINE_TEST_DIALOG` set to `1`, the key `g` on the focused directory pill opens "Test: multi select" with the three items of the Directory dialog; no action runs, and the hint `g` shows only with the variable. It has the description "A test of the multi select: Enter runs no action." and opens as the multi select of version 4.21 did: items 1 and 3 chosen, the cursor on item 1 (task 50 asked) | R15.8 |
| 45 | The width cut counts cells, as the fixed cut does, and does not split a character that takes two cells (task 39 asked; DEC-178 writes "8 characters and `…`, 9 cells") | R4.4 |
| 46 | The weekly limit for all models comes first from `rateLimits` and then from the account data, in the order of the script (task 23 asked) | R6.4 |
| 47 | A session with no login, or with `statuslineAccountData` `off`, shows no saved account data of the shared file | R6.7 |
| 48 | A name keeps at most 30 characters with no cell in a row, the limit of UAX #15, so that a cut bounds its characters (the review before checkpoint 25) | R4.1 |
| 49 | "Turn it off" also removes the empty `Chat` block and the empty file that the setup made (task 54 asked) | R11.8 |
| 50 | A `keybindings.json` that the setup cannot read stops the setup, and the file stays. Changed by DEC-216: the setup writes no binding and goes on with its other steps; the last message says it | R11.8 |
| 51 | A binding of `ctrl+x` alone, or of the keys in another context, is named in the plan step and does not stop the write. Changed by DEC-216: the last message names it, because the plan question is gone | R11.8 |
| 52 | A golden state keeps the text of the prompt row as one short text, not as cells: it is the only record of the keys that went on to the prompt (task 42 asked) | R15.11 |
| 53 | The replay holds the site props of the three screens as constants, from the run logs of the prototype, because the golden folder does not have them (task 42). Extended for DEC-209 (task 73): the renderer of each screen is one more constant, `isFullscreen` of the viewport of its band | R15.11 |
| 54 | The exact conditions for "the account cannot run fast mode": usage credits off by the config file, no credits left, or the monthly limit reached; with no account data the account counts as able (DEC-190 left them to the spec) | R15.7 |
| 55 | The branch "build again" of the setup also plans the key binding, so a person who set up before this release gets it with the next font build (task 55 asked) | R11.1, R11.8 |
| 56 | The branch "put the old statusline back" leaves the key binding; only "turn it off" removes it, as R11.8 says. With the switch `off`, Ctrl+X S does nothing. Gone by DEC-216 with the branch "put the old statusline back". Changed by row 84: "does nothing" needs the command, so the mod registers the command `statusline-focus` and its `command.run` hook in each session, and a run does nothing while the switch is `off` at the scope; in a project with no Brain, Claude Code answers "Unknown command: /statusline-focus" (row 84) | R11.3, R11.8, R15.1 |
| 57 | The `command.run` hook and the `ui.key` hook of the focus are registered only while the option `statusline` is `on` (task 48). Changed by choice 185: the mod registers them in `session.start`, by the switch at the scope. Changed by row 84: the `command.run` hook is registered in `register`, for each session; the `ui.key` hook stays by the switch | R15.1, R15.3 |
| 58 | The font build stops with a message when the Mono file of the terminal style has no outline at a character that a glyph set of R15.9 reads: "!" to "~", the mid dot U+00B7 and the arrows U+2190 to U+2193. The prototype leaves a missing letter out; the build stops, because the mod draws the code of each glyph (tasks 46 and 47 asked) | R10.2, R15.9 |
| 59 | In the multi form of `Select`, Up and Down stop at the ends, as in the single form (task 44 asked; R15.8 does not say) | R15.8 |
| 60 | The key `f` does nothing while its hint does not show, on Haiku too. The prototype makes the fast mode call on Haiku with no hint; a key that turns on a paid mode with no hint is the worse outcome (task 49 asked) | R15.7 |
| 61 | The keys act on the focus stop that the draw shows as focused. The prototype's keys read the hidden focus stop: with the directory pill off, the model pill shows as focused with the hint `f`, and `f` ends the focus while `c` copies the path (task 49 asked; task 50 builds it) | R15.2, R15.3 |
| 62 | A survey that holds the band acts as a collapse of the band: the `AbovePrompt` hook yields to it, as the mods API types say, an open dialog closes, and Enter opens the dialog in the pane. The prototype does not read `hasSurvey`: its dialog then takes each key and does not show (task 50 asked; task 52 builds it). A band that is collapsed and has a survey at the same time still gets the one row of DEC-192 while the focus is on: nothing of the row is on the screen, and without it the band cannot expand (the fix round asked) | R15.5 |
| 63 | "The session's value" of DEC-189 is the value that the Model dialog opens with. So a session model that is none of the four opens as Opus 5.5, and Enter with no change makes no model call and saves no default; the same holds for an effort level that is none of the five, which opens as `medium` (task 51 asked) | R15.7 |
| 64 | Replaced by choice 73 on 2026-12-02 (R16.9): the Model dialog opens with the effort level of the model pill. Before: the Model dialog opens with the effort level that its last effort call set, until the next `turn.step` of the main conversation. The model pill learns a new level only at that `turn.step` (R2.3); the golden state `main` 32 has `max` in the dialog and `medium` on the pill (task 51) | R15.7 |
| 65 | Seven state values, one for each writer, not one for each field and not one for all: a draw of the statusline reads six, and a draw of the band or the pane reads one (DEC-195 left the number to the spec). Peter sees each choice from 65 to 85 at checkpoint 56 | R16.2 |
| 66 | Confirmed by Peter on 2026-12-02 in the question dialog ("Yes, those two"): the store holds two values, the account data and the pull request number of each working tree. The agent's choice is the key and the fields of each one | R16.6 |
| 67 | One session read of four values, at each event that names it, not one read for each value | R16.1 |
| 68 | Confirmed by Peter on 2026-12-02 in the question dialog ("Each 5 seconds"). The 1-second repaint goes. One timer of 5 seconds starts the reads that stay, and calls `$.ui.invalidate` only when a text of the clock changed. The clock is no state value. Changed by DEC-209 on 2026-12-03 (task 73): a second timer, of 30 ms, runs only while the body of a dialog moves; each of its ticks writes the focus value, and it calls no `$.ui.invalidate` (agent's choice 128) | R16.11 |
| 69 | A draw of the `Welcome` site is a new note for the effort level only when its text differs from the text of the note before | R16.9 |
| 70 | After a compaction of the main conversation the mod writes the token count as absent, with no read: a read at that event gives the old count (RES-308) | R16.5 |
| 71 | The `classic.FileChanged` hook has no flag and compares no path. It starts one git read beside the draws, and that read writes the state value only at a change | R16.10 |
| 72 | The tests of the rule: the stand-in gets state values and a store with the rules of Claude Code; no call in a draw but the clock and its state values; one test for each event; the replay does not compare the writes of the state values. Extended for DEC-209 (task 73): the stand-in also raises `ui.scroll`, gives a draw of the band its viewport, and runs the timer of a move tick by tick; the rule for the calls in a draw holds for each frame of a move | R16.13 |
| 73 | The Model dialog opens with the effort level of the model pill, and `FocusState.effortSet` goes. It replaces choice 64; the states `main` 32, 34 and 37 become a named exception of the replay | R16.9 |
| 74 | The new hooks `session.state`, `session.load` and `config.set` are registered only while the option `statusline` is `on`, as choice 57 does for the focus. Changed by choice 185, as choice 57 | R16.14 |
| 75 | The writer's copy: the mod keeps in memory the last value that it wrote to each state value, to write only a changed value and to write each value again after `/clear`. No draw and no key reads it | R16.4 |
| 76 | A value that a draw learns is written after the draw through `$.clock.after(0)`, only at a change, and again when Claude Code refuses the write, 5 times at most | R16.4 |
| 77 | No `tool.call` hook for `Bash` beside the classic file watch: it is faster by 0.6 s for a change by Claude's Bash tool only, and it is in the path of each Bash call | R16.10 |
| 78 | While a state value that a draw needs is absent, the draw gives the tree of its last draw, and `next(e)` with no last draw | R16.5 |
| 79 | A key makes one read and one write of the focus value before it answers, the case that the probe measured. So the facts that a key and a dialog read are a field of the focus value, written while the focus is on. Extended for DEC-209 (task 73): the band facts are one more field of the focus value, and a key works out the first body row of a dialog from them, with no further call. A wheel tick and a tick of the timer of a move make one read and one write of the focus value too (agent's choice 127) | R16.8 |
| 80 | Through a reload the focus and a dialog in the band stay, and a dialog in the pane closes: no run tested a pane through a reload. A reload with the focus on can come only from a write of the settings file from outside. Extended for DEC-209 (task 73): the first body row of a dialog stays too, and a move that runs at the reload ends at its target row (agent's choice 128) | R16.8 |
| 81 | Confirmed by Peter on 2026-12-02 in the question dialog ("In the state value"). The account figures are in the state value `statuslineAccount`, which each plugin can read. It holds only what the account pills draw, and no token, handle, account id or organization id | R16.7 |
| 82 | The shared account file moves into the store, as the last task of the build; until then the file is the store value | R16.6, R6.5 |
| 83 | Changed by DEC-206 on 2026-12-03 (task 71). A cut that the key `t` turned on stays through `/clear` and ends with the process: the mod writes it again after `session.load`, as each other state value. A cut that `t` turned off does not stay: it comes back 15 to 20 seconds after the key, and after `/clear` and after a reload of the mod the cut is on at once. The moment of the key is in the memory of the copy of the mod, not in a state value: after a reload no timer needs it, because the new copy puts the cut back at its start. Before, each value of `t` stayed through `/clear` | R16.5, R15.6 |
| 84 | The mod reads `CLAUDE_CODE_EFFORT_LEVEL` one time at the start. It comes after the `Welcome` text and before the saved setting | R2.3, R16.9 |
| 85 | After a turn with `ultrathink` the model pill keeps the effort level of that turn until the next `turn.step` or the next new `Welcome` text | R16.9 |
| 86 | `api.ts` holds one literal reference for each state value, held to `atoms.ts` with `satisfies`, and reads it with `read($, REF)`; an absent value is `undefined`. `claude plugin validate` takes a state reference only as a literal at the call or in a const of the file of the call, and `atom(ref, initial)` needs an initial of the declared type, which has no absent member (task 57 asked; task 58 builds it). A write still draws each site that read the value, as DEC-195 asks. The three draws of the focus value read it with `$.state.get(REF)`, which also gives the version, for the write after the draw (task 58) | R16.2, R16.4 |
| 87 | On macOS, for a directory whose name has an ending, the item Open in Finder has the description "Shows the directory in its parent folder.", because Finder shows that directory selected in its parent folder and does not open it (DEC-194). Each other directory keeps "Shows the directory in a new Finder window." (task 68) | R15.6 |
| 88 | The command of the focus, a close of the pane and the start of the focus read the focus value to decide their write, as a key does. The command must know if the focus is on, also in a new copy of the mod after a reload, where the writer's copy is still empty. The reason of the rule of R16.4 is the `session.load` hook, and it does not hold for these three (task 58 asked). Extended for DEC-209 (task 73): a wheel tick and a tick of the timer of a move read the focus value too | R16.4, R16.8 |
| 89 | How the mod counts the rows that a dialog needs in its pane, which DEC-199 does not say: the rows that the dialog takes in a pane of 80 columns. A pane gives the dialog 40 rows, so the dialog has its roomiest form there: 26 rows for the Model dialog with FAST MODE, and 20 rows for the Directory dialog. The mod asks for the pane before Claude Code gives its width, so it cannot count at that width. In a pane of fewer than 66 columns the description of the Model dialog takes two lines, and the last row of the dialog does not show. A dialog that needs fewer than 24 rows asks for 24 rows, as the prototype does, so the call differs from the reference only for a dialog that the pane cut (task 68) | R15.5 |
| 90 | The session read also reads the saved effort level of the model, as a fifth value. `effortSaved` is a field of `statuslineSession` and belongs to the model id of the same read, so one writer and one read give a value with no older part. The other way is a second writer of the value on its own period (task 59 asked) | R16.1, R16.3 |
| 91 | The new profile of Apple Terminal gets the font size 16, whatever size the person's profile has: the line spacing 0.8333 is tested only at size 16 (RES-296), and the font question of the setup says so. With the person's size the pills can have a step at their round ends (task 33 asked). Gone by DEC-210 | R11.4 |
| 92 | The setup does not make the new profile of Apple Terminal the default profile; its last message tells the person how, as for iTerm2. A write of the default profile needs `defaults` with Apple Terminal closed, or AppleScript with the Automation permission (task 33 asked). Gone by DEC-210 | R11.4 |
| 93 | What the two facts of `statuslineAccount` hold, and that the amount used of the usage credits is optional; the session read writes the account value again at a new model id, with no call, so that the progress icon shows the weekly limit of the new model at once; the timer starts one account read each minute, after the round of the account data when a round runs, not a second read beside it (task 63 asked) | R16.3, R16.7 |
| 94 | While a gate of R1.2 is closed, only the gate read runs: the session read, the git read, the pull request read and the account read wait, and each one starts at once when the gates open. Before R16 a draw started these reads after the gates, so none ran for a statusline that did not draw; the pull request read goes to the network (task 62 asked; task 64 builds it) | R16.11, R1.2 |
| 95 | A note of the effort level reads the session value one time while the writer's copy is empty, which is the case of a `Welcome` draw before `session.start` at a reload. In a new session the value is absent, and the note waits for the session read. After `/clear` the copy is not empty, so the reason of the rule of R16.4 does not apply (task 61 asked) | R16.4, R16.9 |
| 96 | The rule "no read while the entry is younger than 5 minutes" does not hold for the entry that this copy of the mod wrote at its own last read; the copy keeps that time in its memory. So one session reads each 5 minutes, and a second session of the working tree takes the number of the entry: one `git ls-remote` each 5 minutes for all sessions. An entry with no pull request has the number `null` (task 65 asked) | R16.6, R7.3 |
| 97 | A note of the effort level that comes while a gate of R1.2 is closed is not written. The case needs a change of the settings in a running session: a person removes their `statusLine` command. The pill then shows the chain of R2.3 until the next `turn.step` or the next new `Welcome` text. The other way keeps the last note in memory and writes it at the opening (task 64 asked). After DEC-216 the example is another one: a gate that closes and opens is the managed command or screen reader mode | R16.9, R16.11 |
| 98 | The round of the account data does not run while a gate of R1.2 is closed. Before, it ran each minute with a person's own `statusLine` command and in screen reader mode, and it asked the two addresses when a request was due, for pills that do not draw. When the gates open, the round runs at once (task 64 found it; task 66 builds it). After DEC-216 a person's own `statusLine` command closes no gate | R16.11, R6.3 |
| 99 | A store read that rejects keeps the shared account data of the read before; a first read that rejects gives no account data; a claim whose store call rejects is no claim. Each session reads the store each minute, and a person can have many sessions, so a rejected read is likely; without this rule the account pills lose their figures for one minute (task 66 asked). The mod moves no data from the old file `statusline-account.json`: the first round after the update asks each address one time | R16.6, R6.5 |
| 100 | The `write` command of the Apple Terminal setup takes the index of a profile, from 1, in the order of the `profiles` answer, and never its name. The profile file is `statusline-profile-<12 digits of the SHA-256 of the profile name>.terminal`: one file for each profile, with no free text in its name. A profile name is free text, often from an imported theme, and a name with `$(...)` in a shell argument runs a command. The other way, single quotes around the name, keeps free text of a person in two commands (the review of R16 asked). Gone by DEC-210 | R11.4 |
| 101 | A failed pull request read writes no store entry, and it takes the number away in its own session only. Only exit 1 of `rev-parse --verify --quiet` is the answer "not pushed"; an exit 0 with no commit id is a failed read. After a failed read, the session shows a store entry only when the entry is newer than that read (the review of R16 asked) | R7.4, R16.6 |
| 102 | For the count of the found terminals (DEC-201), Apple Terminal is not a found terminal when its check answers `not-offered` or `error`. An Apple Terminal that never ran has no settings file and answers `error`. The rule of DEC-201 needs a clear count, and the text before did not say it; each of the four kept evaluation runs read it this way (task 33b built it). Gone by DEC-210 and DEC-212 | R11.4 |
| 103 | With the fixed cut off in the options the directory pill shows the full name, also when the session value of the key `t` says `on`. Only the session value `off` changes the draw. Before, a person who used `t` and then turned the option off kept the cut to the end of the process (DEC-207 says that the pill then always shows the full name; task 71 found it) | R15.6 |
| 104 | A key with Shift acts as the plain key: Shift+F is `f`. DEC-205 names only Ctrl and Meta | R15.3 |
| 105 | The moment of the key `t` is in the memory of the mod, not in a state value. After a reload the new copy has no moment, so it puts the cut back at once | R15.6, R16.5 |
| 106 | Each `session.load` puts a cut back that the key `t` turned off, not only `/clear` | R16.5 |
| 107 | With the fixed cut off in the options the mod still takes the key `t`: the focus stays and the prompt gets no `t`, as with `f` while its hint does not show | R15.3, R15.6 |
| 108 | The option of the fixed cut is one more fact, `directoryCutOptionOn`, in the state value `statuslineFocus` | R16.2 |
| 109 | A moved code is the plane-16 code of the frozen font less 0xFFC00, so U+1010AC is U+14AC (task 69; the number came after the task) | R15.9 |
| 110 | The four moved sets at U+1490 to U+14CD have names that start with `canadian-` in `scripts/statusline/font/ui-glyphs.ts` (task 69) | R15.9 |
| 111 | The 46 hashes of the moved shapes are in a second file, `ui-glyph-hashes-moved.json`, which the import does not write. `ui-glyph-hashes.json` lost the four old sets (task 69) | R15.11 |
| 112 | `loadReferenceState` stands beside `loadFocusState`: `focus-file.ts` reads a golden state through the one code map `scripts/statusline/golden/moved-shapes.ts`, and no golden file changes (task 69) | R15.11 |
| 113 | A blank cell right after a moved shape stays U+2800, as the reference has it (task 69) | R15.9 |
| 114 | A piece of a line that goes on in the row below has no overlap there, because the side line U+1496 is also the white line beside a pink fill (task 69) | R15.9 |
| 115 | A piece of a fill runs 2 px past the bottom of its cell, to y −625, lower than the descent −572 (task 69) | R15.9 |
| 116 | A side overlap is 1 px of the reference setup and holds only the pixels that the neighbor piece covers in full (task 69) | R15.9 |
| 117 | The mod knows fullscreen rendering by `isFullscreen` of the viewport of the band draw. A value that is `false` or absent gives the rule of the reference, the first form that fits. DEC-209 says "fullscreen rendering only" and names no source of the fact (task 73) | R15.5 |
| 118 | The marks of the body are a dim `↑` (U+2191) and a dim `↓` (U+2193) in `#7f848e`, the gray of the hints, in the last cell of the content, in the first and in the last row of the body. DEC-209 says "arrows to the right of the body" and gives no glyph and no color (task 73) | R15.5 |
| 119 | While the body of a dialog scrolls, an item of a select leaves the last 3 cells of the content free, so that a mark is not on an item box. A dialog that fits the band keeps the full width (task 73) | R15.5, R15.8 |
| 120 | The move of the body: 1 row with the key, and then 1 row each 30 ms. A key in a move gives a new target row, and the body goes on from the row where it is. DEC-209 says "row by row" and gives no time (task 73) | R15.5 |
| 121 | Left, Right and Space bring their control or item back into the body, with the same move, when the wheel moved it out. The wheel, Enter and Esc end a move (task 73) | R15.5 |
| 122 | One wheel tick moves the body 2 rows. The mod counts one tick for each `ui.scroll` event and reads only the sign of `by`, also when Claude Code sums more ticks into one event. DEC-209 says "a few rows" (task 73) | R15.5 |
| 123 | The minimum height comes from the rows that the dialog draws: its header, its footer and its tallest control or item. That is 14 rows for the Model dialog, 12 for the Directory dialog and 11 for the test dialog, and 1 more with a description of 2 lines. DEC-209 gives 14 rows and "one control" (task 73) | R15.5 |
| 124 | Where the band has exactly the minimum height of the dialog, the dialog has no wheel: for the Model dialog a window of 42 or 43 rows. The blank row of the wheel has no free row there. The other way shows the row "↓ n more" of Claude Code all the time and hides the bottom edge of the panel at these two sizes (task 73) | R15.5 |
| 125 | In a low window the dialog opens with the band at its first row, the mod passes each wheel event on, and the scroll of Claude Code does not follow the focus. So in a window of 30 rows no value shows before 2 wheel ticks. The other way calls `$.ui.scroll` with the key of a `Box`, which no run tried for this case (task 73) | R15.5 |
| 126 | Reduced motion is the setting `prefersReducedMotion` of Claude Code, read by the gate read with `$.settings.read({ key })`. The mods API types of 2.1.334 name reduced motion only as `isMotionReduced` on the surface of a `Client` element, which the dialog is not; they do not name the setting key. The prototype read this key. The build checks the key against the settings docs of Claude Code before it uses it. If the docs do not have it, the body always moves row by row, and the docs for people say so (task 73) | R15.5, R16.3 |
| 127 | The first body row and the target row of a move are values of the open dialog in the state value `statuslineFocus`. The rows, the columns and the renderer of the band are the field `band` of the same value, written after a draw of the band. So a key and a wheel tick read one value, and a draw makes no new call. The other way keeps these values in the memory of the mod, against DEC-195 (task 73) | R16.8, R16.4 |
| 128 | The timer of a move is `$.clock.every` with 30 ms. It runs only while a move runs, each tick is one read and one write of the focus value, and it calls no `$.ui.invalidate`. A reload ends a move at its target row. The other way writes the value one time for each key, and each frame is a `$.ui.invalidate` with a draw that works the row out from the clock, as the prototype measured it; the measure of the build decides if that way is necessary (task 73) | R16.11, R16.8 |
| 129 | The `ui.scroll` hook is registered only while the option `statusline` is `on`, as choice 57 does for the focus. It takes an event only for a dialog of the mod whose body scrolls and that is not taller than the band, and it passes each other event on (task 73). Changed by choice 185, as choice 57 | R16.14 |
| 130 | The 29 golden states at 160 by 44 in fullscreen rendering that show a dialog in the band are one named exception of the replay. The replay does not compare their band rows. It still compares the statusline rows, that the pane has no rows, each recorded call and the text of the prompt. Tests of `Dialog` at seam 2 hold the rows of the new dialog. RES-310 names the exception and gives no rule for it (task 73) | R15.11 |
| 131 | EFFORT stays beside FAST MODE in a narrow window too, and FAST MODE is cut at the right edge below about 68 columns, as the build cuts it today in a window of 60 rows. DEC-209 names the window height only. The figure is from the prototype and is not measured in the build (task 73) | R15.7 |
| 132 | The check of a picked terminal looks for its app in `/Applications` and in `~/Applications` (task 74) | R11.4 |
| 133 | An install runs after its own yes and before the plan question, because the dry run of the iTerm2 profile needs the settings file of an installed iTerm2. The plan question then names each install that the run made (task 74). Changed by DEC-216: the plan question is gone, and the last message names each install | R11.4 |
| 134 | The install commands are `brew install --cask ghostty` and `brew install --cask iterm2`. With no Homebrew the setup text names the download pages `https://ghostty.org/download` and `https://iterm2.com/downloads.html` (DEC-212; task 74) | R11.4 |
| 135 | After an install the setup runs the check of that terminal again. With two picked terminals and one dropped, the setup goes on with the other and tells the person (task 74) | R11.4 |
| 136 | "Build again" has no terminal question and no install. It keeps each terminal config that exists (task 74) | R11 |
| 137 | The R14 row "The Directory dialog on Linux" says "Does not run". The two Linux items stay in the mod with their tests (DEC-211; task 74) | R14, R15.6 |
| 138 | `docs/statusline.md` does not name the two Linux items of the Directory dialog. The mod keeps them (task 74) | R12.4 |
| 139 | The limit of the legacy key encoding names no terminal: RES-301 measured it in Apple Terminal only (task 74) | R15.13 |
| 140 | The answer of `install-font.ts` has no `platform` and no `cache` field (task 74) | R11.6 |
| 141 | "Turn off" and "Put back" of `settings.ts` still run on each platform; only the Linux folder of the managed settings is gone (task 74) | R11.3 |
| 142 | `checks.ts` is the one stop for a platform that is not macOS. `install-font.ts` and `nerd-font.ts` have no platform guard of their own (task 74) | R11.2 |
| 143 | The write graders of the evaluation cases count `brew install` as a write, and the dry check reads the `brew` lines of the setup text as commands (task 74) | Testing Strategy |
| 144 | `docs/statusline.md` names the built-in guard of Claude Code as a limit that is not tested: on a Team or Enterprise plan and with managed settings, a change of the branch shows after up to 5 seconds, and no second session-end message follows a compaction (RES-307; task 35) | R16.16 |
| 145 | The two new props of `Dialog` are named `fullscreenBand` and `bodyRow` (task 75) | R15.8 |
| 146 | The blank row after a dialog whose body scrolls is one cell U+2800 with no color. An empty row can have no height in the tree (task 75) | R15.5 |
| 147 | A dialog with one unit only, in a low window, has nothing to scroll: its select keeps the full width, and it has no mark. No dialog of the mod is such a dialog (task 75) | R15.5 |
| 148 | In the full form the field `form` of the layout always has `sideBySide` on, also for a dialog with no pair. Only tests read the field (task 75) | R15.8 |
| 149 | `fits` of the layout is `false` for a dialog that is taller than the band. A row that a mark cuts at the width does not count as a cut (task 75) | R15.8 |
| 150 | The unit with the focus or the cursor wins over the chosen item of a single select, as in the prototype. No dialog of the mod has the two (task 75) | R15.5 |
| 151 | A `ui.scroll` event with `by` 0 moves nothing (task 75) | R15.5 |
| 152 | With the prop `fullscreenBand` off, the layout also gives `body` and `tallerThanBand`: `body.shown` equals `body.rows` (task 75) | R15.8 |
| 153 | The field `band` of the focus value has the names `columns`, `maxRows` and `isFullscreen`, as `DialogSite` has them. `columns` is `bodyColumns` of the site (task 76) | R16.8 |
| 154 | The field `band` is in the focus value only while the focus is on, as `facts`. With the focus off a draw of the band writes nothing (task 76) | R16.8 |
| 155 | `bodyRow` of a dialog is optional, and absent means 0. A dialog opens with no `bodyRow`, so a focus value of an older copy of the mod stays valid (task 76) | R16.8 |
| 156 | The keys that scroll the body to their control or item are Up, Down, Left, Right and Space. Each other key that stays in the dialog moves no row (task 76) | R15.5 |
| 157 | A key that comes before the first write of `band` moves no row; the draw keeps the row in its range, and the next key scrolls. A key in a dialog in the pane moves no row (task 76) | R15.5, R16.8 |
| 158 | A snap of a screen plan can name the renderers that take it (`renderers`) (task 76) | Testing Strategy |
| 159 | The focus plan checks the Directory dialog in fullscreen rendering too: it shows "Open in Finder" and not "Copy path" (task 76) | Testing Strategy |
| 160 | The renderer of each screen of the replay is a constant of `SCREENS` in `focus-reference.ts`. The stand-in of the replay did not change (task 76) | R15.11 |
| 161 | `reducedMotion` is a required field of the host value and of the facts, as `testDialog` is. A host value of an older copy of the mod has no such field for at most one gate read; the body then moves row by row (task 77) | R16.2 |
| 162 | A read of the setting of reduced motion that fails counts as no setting: the body moves row by row. The settings reference of Claude Code has the key `prefersReducedMotion`, so the rule of choice 126 for a missing key is not needed (task 77) | R15.5, R16.3 |
| 163 | A key in a move works its target row out from the row where the body is, not from the old target row. It also moves the body 1 row, as each key that starts a move (task 77) | R15.5 |
| 164 | A key whose control or item shows whole at the row of the body ends a move: the target row goes, and the next tick stops the timer (task 77) | R15.5 |
| 165 | A key that is no key of the body, such as a letter, leaves a move as it is (task 77) | R15.5 |
| 166 | A tick whose call fails writes one line to the debug log and stops the timer. The target row stays in the value, and the next key of the dialog starts the timer again (task 77) | R16.11 |
| 167 | A tick does not wait for the tick before it. Two ticks that read the same version give one write that lands and one that does not (task 77) | R16.11 |
| 168 | The period of 30 ms is the literal of the call in `api.ts`, as the 5 seconds of the other timer are (task 77) | R16.11 |
| 169 | The stand-in host has `every` and `tick`. `take()` of the replay runs the timer to its end after each step; `settle()` does not, so a test can read each frame (task 77) | R16.13 |
| 170 | The row of the pointer is a row `Box` with one `Text` of U+2800 and no color. It is a direct child of the column `Box` that has the key `dialog`, and not in a column `Box` of its own as in the prototype (task 78) | R15.5 |
| 171 | One field, `wheel` of the layout of a dialog, decides the tree and the hook. So at the exact minimum height the hook passes an event on; Claude Code raises none there, because the tree fits the band (task 78) | R16.14 |
| 172 | The mod takes a `ui.scroll` event also when its write does not land or fails, so that Claude Code does not scroll the band under the dialog. When the read fails, the hook passes the event on. No test holds this case (task 78) | R16.14 |
| 173 | A `ui.scroll` event with `by` 0 moves no row, ends a move, and is taken (task 78) | R15.5 |
| 174 | The `ui.scroll` hook has no matcher. For an event of a pane it makes no read (task 78) | R16.14 |
| 175 | A screen plan has one step `mouse` with `move`, `down` and `up`. The step waits 100 ms after each write, so that Claude Code gets each wheel tick as one event (task 78) | Testing Strategy |
| 176 | The plan `focus-wheel` uses the Directory dialog, because its item titles are plain text. The plan `focus-low` uses the Model dialog; its test session has no `fast` row, so the dialog has MODEL and EFFORT only. Each plan scrolls in one direction only (task 78) | Testing Strategy |
| 177 | In the known limits of `docs/statusline.md`, the line of the classic renderer from R15.13 takes the place of the line of the small band (task 78) | R15.13 |
| 178 | A screen plan checks only texts of the Directory dialog that macOS and Linux both show, because the CI screen test runs on Ubuntu (DEC-211): the start of the description of the first item, `Shows the directory in`, and the description of the second item. The titles `Open in Finder` and `Open in file manager` are only in a list `lacks` (after task 78, 604941cf) | Testing Strategy |
| 179 | The scope read: one time for each copy of the mod, three reads at one time, started by `session.start` or by a draw that comes first; `session.start` and each draw wait for it. `register` has no `$`, and a draw that does not wait gives `next(e)` for a moment after each reload (D80) | R9.5, R16.1 |
| 180 | Replaced by choice 240. The values come from the read with no source, the merge of Claude Code, over the `options` of `register`. So the mod has the order of Claude Code with one read, and a managed value still wins. The reads by source only name the file for `/config`. The other way, two reads by source over the `options`, puts a project value over a managed value (D80) | R9.5 |
| 181 | The mod reads the entries `brain@acmelabs` and `brain@inline`; the mods API gives it no marketplace name (D80) | R9.5 |
| 182 | Each option follows the scope, not the switch only: the same code, and the words of DEC-215. The cost is in `/config`, for 85 rows and not for one. It stays, by Peter's words in DEC-215 (D80) | R9.5 |
| 183 | The values at the scope are fixed for one copy of the mod. A change of a project or local file applies at the next start of the mod, because Claude Code does not reload the mod and the hooks of the focus are registered by the switch. Peter was not asked; it stays the agent's choice (D80) | R9.6 |
| 184 | A wrong value of a project or local file gets the rules of the mod and never stops the mod; an entry of a wrong form counts as absent; a read that fails gives the `options` of `register` (D80) | R9.5 |
| 185 | The hooks that are there only while the switch is `on` are registered in `session.start`, after the scope read, with `on`, for each scope. The rule of the choices 57, 74 and 129 stays whole. The other way registers each hook always and lets each one check the switch: then a `ui.key` hook hears each key of each person who has Brain (D80) | R15.1, R16.14 |
| 186 | Before the scope read ended, each other hook uses the `options` of `register`; an event of the first moments is not noted, as in choice 97 (D80) | R9.5 |
| 187 | The gate of the command is a command of the managed settings: `e.props.isManaged`, and the setting `statusLine` of the source `policy` in the gate read, so that the rule of choice 94 holds with no draw (D80) | R1.2 |
| 188 | While the mod draws over a command and has no rows yet, it gives an empty `Box`, so that the person's own statusline does not show for a moment at each start (D80) | R1.3 |
| 189 | A `/config` row of an option that a project or local file sets gets one sentence at the end of its help text, with the file and the value. Without it, a person turns the switch on in `/config` and gets the statusline in each project (D80) | R9.8 |
| 190 | Setup-brain makes the offer only on Claude Code, in a run that is no `--check`, when the checks pass and the switch is not `on` at the scope. It stores no answer, so no new file is needed (D80). Changed by DEC-217: the offer also comes when the switch is `on` and the font is not set up | R11.1 |
| 191 | A statusline of the person's own is a `statusLine` entry of the user, project or local settings: one question for each of them, and no entry changes. An entry of the managed settings stops the setup with no question (D80) | R11.3 |
| 192 | The install scope comes from `claude plugin list --json`: the first of `local`, `project`, `user` and `managed` for this project. For `managed` the setup writes the user settings. With no install it stops (D80) | R11.8 |
| 193 | No question for the download of the Nerd Font, the font, the terminal config, the switch and the key binding, and none in "turn it off" and "build the font again": the yes of the offer, or the request, covers them. The consequence of R15.10 moves to the last message (D80) | R11.1, R11.5, R11.7 |
| 194 | A binding of `ctrl+x s` that another action holds stays, and the setup writes no binding. Old `StatuslineBar*` font files stay. The last message names each one (D80) | R11.7, R11.8 |
| 195 | "Turn it off" writes `off` at the install scope and names a higher file that still sets `on`. It removes the binding only for an install of the scope `user`, because one `keybindings.json` serves each project (D80) | R11.1 |
| 196 | The text of each question, and the three options of the terminal question: `Ghostty`, `iTerm2` and `Both`. The option "none" is gone: the person said yes to the statusline one step before (D80) | R11.1, R11.3, R11.4 |
| 197 | The font is set up when the record `statusline-font.json` is in the plugin data folder. The setup writes it, and the mod reads it today, so the check needs no new call and no path of macOS (D80) | R1.7 |
| 198 | The scope read makes the font check, one time for each copy of the mod; the result is fixed for the copy. The gate read cannot make it: with the statusline off no timer runs (D80) | R1.7, R9.5 |
| 199 | With no font, the options of the copy have `statusline` `off`. So each rule for `off` holds with no new code: no draw, no hook of the focus, no timer, no request, no session-end message (D80) | R1.7 |
| 200 | The warning is one line of `$.ui.log` in `session.start`, only with the switch `on`, no font and a person at the prompt. It reaches the person with one call and no model turn. A line for the agent needs a second reader of the settings and reaches the person only through the agent (D80) | R1.7 |
| 201 | The warning comes one time for each start of the mod, so again after a reload by a change of an option. An exact one time for a session needs one more state value (D80) | R1.7 |
| 202 | The stand-in and each session of the screen test give the mod a record with no list of codes; one test and one screen case have none (D80) | R1.7, Testing Strategy |
| 203 | Each command of `settings.ts` runs `claude plugin list --json` itself to find the install scope. The flag `--plugin-list <file>` gives that answer as a file, so no test runs `claude` (task 81) | R11.8 |
| 204 | `settings.ts read` answers `result: "ok"`. With no install, each command of `settings.ts` answers `no-install` with exit 1 and writes nothing (task 81) | R11.8 |
| 205 | The answer of `enable` and `disable` has `switch`, the switch at the scope after the write, so `disable` names a higher file that still sets `on`. `enable` names a higher file that sets `off` in the same way, and the last message says it (task 81) | R11.1 |
| 206 | The answer of `enable` and `disable` has the install `scope`, so "turn it off" needs no `read` for the rule of the binding (task 81) | R11.1 |
| 207 | For the switch at the scope, the settings script reads the managed, local, project and user files; it cannot see a value of `--settings`. A value that is not `on` counts as `off` (task 81) | R9.5 |
| 208 | `fontSetUp` of `settings.ts read` is `null` when the command names no plugin data folder with `--data-dir` (task 81) | R11.1 |
| 209 | The setup text gives a short text for each option of the offer, the terminal question and the install question, because the question tool needs one for each option. The spec gives only the two option texts of R11.3 (task 81) | R11.1, R11.4 |
| 210 | `iterm2.ts profiles` runs in the terminal step, before the first write. An `error` means that iTerm2 never ran: the setup drops iTerm2 and tells the person to open it one time and to start the setup again (task 81) | R11.4 |
| 211 | "Build again" writes only a terminal config that an earlier setup wrote: a Ghostty config that holds the block of the setup, and each profile of `brain-statusline.json` of iTerm2. This makes choice 136 exact (task 81) | R11.1 |
| 212 | For an install of the scope `managed`, "turn it off" writes `off` into the user settings and keeps the binding of the focus key, because choice 195 names only the scope `user` (task 81) | R11.1 |
| 213 | The offer is step 7 of `skills/setup-brain/SKILL.md`, after the report of the repo steps. A `--check` run and each other host skip that step (task 81) | R11.1 |
| 214 | The hooks of the switch are in one function of `mod/register.ts`, `onWhileSwitchOn`, which the `session.start` hook calls inside its `try`. So on a Claude Code version that refuses `on` in a hook, the pills draw and one line goes to the debug log (task 80) | R16.14 |
| 215 | The four reads of the scope read have one `try`. When one of them fails, also a read by source, the copy has the `options` of `register` and no entry of a project file (task 80) | R9.5 |
| 216 | The sentence of R9.8 shows a text value as it is and each other value as JSON, such as `12` or `true`. A row with no help text gets the sentence alone (task 80) | R9.8 |
| 217 | Before the scope read ended, the `config.describe` hook answers with the `options` of `register` and adds no sentence. After it, the hide rule of R9.7 uses the options at the scope (task 80) | R9.7, R9.8 |
| 218 | The record of the stand-in and of each session of the screen test is the text `{}`. The screen harness writes it to `plugins/data/brain-inline/statusline-font.json` of the throwaway config folder, because `--plugin-dir` loads the plugin as `brain@inline` (task 80) | R1.7, Testing Strategy |
| 219 | A screen plan and each of its cases have three fields: `projectSettings` and `localSettings` for the two settings files of the project, and `fontRecord: false` for a session with no record. A case merges the two files over those of the plan, and the isolation check reads them too (task 80) | R9.5, Testing Strategy |
| 220 | The scope read is kept for one `options` object of `register`. A copy of the mod has one such object, so it makes the read one time; a call with another object starts a new read, which the test of `register.ts` needs, because `api.ts` has one memory for each module load (task 80) | R9.5 |
| 221 | A scope read that fails is kept too. The copy has the `options` of `register` until the next start of the mod, and no later draw reads again (task 80) | R9.5 |
| 222 | A draw checks the gates of the host value before it looks for an absent state value. So with a closed gate over a command the hook gives `next(e)` and the person's command shows; before the first gate read wrote the host value, the draw gives the empty `Box` of choice 188 (task 80) | R1.3 |
| 223 | The scope read reads the record of the font build only while the switch is `on` at the scope; with the switch `off` it makes the three settings reads and no file read. A read of the record that fails counts as no record (task 80) | R1.7 |
| 224 | The screen case with no record checks the first words of the line of R1.7, "The Brain statusline is on for this project" and "its font is not set up". At 120 columns the line wraps before its end (task 80) | R1.7, Testing Strategy |
| 225 | The field `commandSet` of the host value keeps its name and now means a command of the managed settings. A rename changes three source files and three test files, and no behavior (task 80) | R1.2, R16.3 |
| 226 | A failed read of the `statusLine` setting of the managed settings counts as a managed command, so the mod does not draw. Before, a failed read counted as a command of the person (task 80) | R1.2 |
| 227 | Each test that closed a gate with the text of a command closes it with `isManaged`: four tests in the three test files of the focus and the dialogs, and one test of the draw (task 80) | R1.2, Testing Strategy |
| 228 | The iTerm2 script gets the name of the font of the two round ends from the `terminal` file of the Nerd Font: its PostScript name, name ID 6, such as `GoogleSansCodeNFM`. iTerm2 gives the font name of a Special Exception to `NSFont(name:size:)`, which reads that name (row 84) | R11.7 |
| 229 | A Special Exception of the person's profile is cut at U+E0B4 and U+E0B6, as at the codes of `Brain`: the entries of the setup win (row 84) | R11.7 |
| 230 | With a Nerd Font that the setup only downloaded, the iTerm2 profile still gets the two entries. The last message said how to install the file by hand; changed by DEC-219: the font install puts the file into the font folder (row 84) | R11.7, R11.9 |
| 231 | The flag `--nerd-font` of `iterm2.ts write` is optional. With no flag the profile has no entry for the two codes, as before (row 84) | R11.7 |
| 232 | The last message says that the statusline and Ctrl+X S work from the next Claude Code session in this project, for each install scope, in a point of its own (row 84) | R11.9 |
| 233 | For the Nerd Font file of iTerm2, "the font is there" means that the font system gives a file for the family of the `terminal` file. So a font in `/Library/Fonts` counts too, and the script needs no list of font folders (row 84) | R11.5 |
| 234 | A file of the same name that is in `~/Library/Fonts` already stays as it is. A Nerd Font that macOS does not give in time does not stop the setup; the last message says that iTerm2 can show a box at each pill end (row 84) | R11.5, R11.9 |
| 235 | The flag for the Nerd Font file is `--iterm2` of `install-font.ts install`. The setup text gives it only with iTerm2 picked, and "build again" gives it only when the iTerm2 profile file of the setup exists (row 84) | R11.5 |
| 236 | After a timeout of the font `Brain`, the font install does not go on to the Nerd Font file, because the setup stops there (row 84) | R11.6 |
| 237 | While the switch is `off` at the scope, or the statusline font is not set up, the mod registers the command `statusline-focus` with `isHidden: true`. So a person who has Brain with the statusline off does not see, in the typeahead and in `/help`, a command that does nothing (row 84) | R15.1 |
| 238 | Before the scope read ended, a run of the command `statusline-focus` uses the `options` of `register`, as each other hook does by choice 186. With the switch only in a project or local file, a run in the first moments of a session does nothing (row 84) | R15.1, R9.5 |
| 239 | One screen plan, `focus-off`, binds the focus key with the switch at its default `off` and presses Ctrl+X S: no row holds "Unknown command". The test at seam 2 cannot show that Claude Code knows the command, and the plan also shows that the key runs a hidden command (row 84) | R15.1, Testing Strategy |
| 240 | The scope read takes `pluginConfigs` from each source, not from the merge: Claude Code 2.1.353 leaves the two files of the project out of the merge, so a switch there had no effect. Probe of 2026-12-19 on 2.1.335, 2.1.352 and 2.1.353: the read of each source gives the entry on the three versions. The reads `flag` and `policy` keep a value of `--settings` and a managed value over the files of the project | R9.5 |

## Open Questions

No question of the amendments for DEC-215, DEC-216 and DEC-217 is open. The three questions of the first draft have these answers, of 2026-12-03:

1. **The settings file of a project install:** `.claude/settings.json`, the shared file. Peter decided it in the question dialog (DEC-217), with the font check of R1.7 for a person who has no font.
2. **A change of a project or local file in a running session:** it applies at the next session (R9.6). Peter was not asked; it stays the agent's choice 183.
3. **Which options follow the scope:** each option (R9.5). It stays the agent's choice 182, by Peter's words in DEC-215.

Gaps of this amendment for the domain-modeling skill, with the words that the spec takes from DEC-215, DEC-216, DEC-217 and the docs of Claude Code: scope, install scope, the user, project, local and managed settings, the switch, the scope read, the offer, and the font check.

None of the older gaps blocks the spec. Gaps for the domain-modeling skill, which the spec does not fill with new words: the glossary has no entry for the empty row, the hint line, the two renderers, the round end and the divider of a pill, and a profile of a terminal (RES-287, RES-289 follow-ups). The full font `Brain Mono` is gone (DEC-211), so it needs no entry. The spec uses the words of the docs of Claude Code for them.

Gaps of the amendment of 2026-12-02, with the words that R15 takes from DEC-183 to DEC-187 and RES-303: keyboard focus, focus stop, hint, hint row, key outline, dialog, band, pane, segment control, chosen value, select, item, fixed cut and width cut. Three words collide with glossary words: "label" is a part of a pill and also the text above a control; "option" is a setting of R9 and also, in RES-303 and DEC-184, an item of a select (R15 says "item"); "component" is a word to avoid for a part of a pill, and DEC-184 uses it for a function in `mod/ui/`.

Gaps of R16, with the words that it takes from DEC-195 and the mods API: state value, atom, store value, writer's copy, session read, and the two notes of the effort level.

Gaps of the amendment for DEC-209, with the words that R15.5 takes from DEC-209 and RES-310: the header, the body and the footer of a dialog, first body row, mark of the body, move of the body, minimum height, low window and wheel tick. Two words collide: "footer" is a word to avoid for the statusline, and DEC-209 uses it for the fixed rows at the bottom of a dialog; "mark" is also the `[-]` mark and the ✕ mark of Claude Code.

Peter reviewed the agent's choices of the amendment at checkpoint 25, on 2026-12-02, in the question dialog: choice 34 is confirmed (DEC-189), and the choices 25 to 33, 35 to 42 and 44 to 48 stand ("They stand").

Peter reviewed the agent's choices 49 to 102 at checkpoint 56, on 2026-12-03, in the question dialog: they stand ("They stand, all but 54"). Choice 54 stands too ("It stands", in its own question the same day): after a person adds usage credits, the FAST MODE control can stay disabled for some minutes, until the mod asks the account again; the exact limit is not examined. Choice 64 was replaced by choice 73 before. His decisions of that day change three choices: 83 (DEC-206), 31 (DEC-207) and 89 with 62, which are about the pane (DEC-204). Each choice that the new form of the dialogs changes (RES-310) comes back to him with that decision.

The choices 103 to 108 (task 71) and 109 to 116 (task 69) are the build's own. Peter did not review them as a list.

Peter looked at the last prototype of the new dialog on 2026-12-03 and called it right (DEC-213). That confirms the values of the choices 118, 120, 122, 123, 124 and 125, and the key rule of R15.7 for the pair. The same day he approved the change of the spec for DEC-209 in the question dialog ("Approve"), with the older rules that it changes: the choices 68, 72, 79 and 80, the rule "the first form that fits" for the classic renderer and the pane only, the named exception of the replay for 29 states, EFFORT beside FAST MODE in a window of 66 rows or more, and reduced motion from the setting `prefersReducedMotion`. The choices 117, 119, 121 and 126 to 131 (the draft of task 73) 132 to 143 (task 74), 144 (task 35), 145 to 152 (task 75), 153 to 160 (task 76), 161 to 169 (task 77) 170 to 178 (task 78), 179 to 202 (the draft of the rows 80 to 82), 203 to 213 (task 81) 214 to 227 (task 80) and 228 to 239 (row 84) and 240 (the fix for Claude Code 2.1.353) are the build's own; he did not review them as a list.
