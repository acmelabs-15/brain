---
spec: SPEC-010
sources: [IDEA-022, DEC-122, DEC-123, DEC-124, DEC-125, DEC-126, DEC-127, DEC-128, DEC-129, DEC-130, DEC-131, DEC-132, DEC-133, DEC-134, DEC-135, DEC-136, DEC-137, DEC-138, DEC-139, DEC-140, DEC-141, DEC-142, DEC-143, DEC-144, DEC-145, DEC-146, DEC-147, DEC-148, DEC-149, DEC-150, DEC-151, DEC-152, DEC-153, DEC-154, DEC-155, DEC-156, DEC-157, DEC-158, DEC-159, DEC-160, DEC-161, DEC-162, DEC-163, DEC-164, DEC-165, DEC-166, DEC-167, DEC-168, DEC-169, DEC-170, DEC-171, DEC-172, DEC-173, DEC-177, RES-267, RES-268, RES-269, RES-270, RES-271, RES-272, RES-273, RES-274, RES-275, RES-276, RES-278, RES-279, RES-280, RES-281, RES-282, RES-283, RES-284, RES-285, RES-286, RES-287, RES-288, RES-289, RES-290, RES-291, RES-292, RES-293, RES-294] # the IDEA, DEC and RES files this spec comes from
---
# SPEC-010: The statusline feature of the Brain mod

Status: approved by Peter on 2026-12-01.

This spec carries IDEA-022 on, whose intent Peter confirmed on 2026-12-01. Each rule names its decision record. The decision record holds the reason and the rejected options; this spec holds the rule that the build must meet. Where a decision said "the spec decides", the rule is a choice of the agent and is marked **(agent's choice)**. The part "Choices of the agent" lists them for Peter's check.

The words are the words of `GLOSSARY.md`, part "The mod and its statusline". DEC-168 gives the word **feature** for one thing that the mod does; the older records say "part" for it.

## Objective

Brain ships Peter's Claude Code statusline as one feature of its one mod (DEC-164, DEC-168). The mod draws the directory pill, the repo pill, the model pill, the context pill, the usage pills `5h`, `7d` and `spend`, and the usage credits pill at the `StatusLine` site of Claude Code, with no script and no `statusLine` entry (DEC-123). It draws in the two renderers of Claude Code (DEC-161). It gets the account data itself (DEC-125). It sends the session-end message at the level critical of the context pill (DEC-143). A setup inside setup-brain builds the statusline font, writes the terminal config and enables the statusline (DEC-130).

- User: Peter first. Then each person on Claude Code 2.1.334 or newer (DEC-147), on macOS or Linux (DEC-173), in Ghostty, kitty, iTerm2 or Apple Terminal (DEC-148, DEC-160), with the built statusline font (DEC-131).
- Why now: the statusline is a script outside the plugin, and Claude Code holds data back from that script (RES-271). The views (IDEA-015), the opening question (IDEA-013) and the board tool are features of the same mod, so the statusline sets the layout of the mod (DEC-164).
- Done: the part "Success Criteria" lists the conditions. In short: all pills in one release (DEC-126); with each option at its default the statusline looks as `~/.claude/statusline.ts` does today, with the exceptions of R13 (DEC-166); the 79 options of DEC-165 work and each one has a clear definition (DEC-165); after the switch, `~/.claude/statusline.ts` is not necessary.

## Requirements

### R1. When the mod draws

1. The mod draws at the `StatusLine` site with `on('ui.render', { component: 'StatusLine' }, …)` (RES-270). It returns its own tree of `Box` and `Text`, with hex colors and the glyphs as code points in the text.
2. The mod draws only when all of these hold:
   - The option `statusline` is `on`. Its default is `off` (DEC-131).
   - No `statusLine` command is set (DEC-128). The mod reads the setting `statusLine` with `$.settings.read`, and also takes `e.props.text !== null` or `e.props.isManaged` as a command **(agent's choice)**: a command that prints nothing gives `text: null`, so the prop alone is not enough.
   - The session is not in screen reader mode (`$.session.info().isScreenReader`, DEC-161).
   - The Claude Code version is 2.1.334 or newer, when the mod can read the version (DEC-147). The mod reads it with `$.session.version()` (RES-295). With an unknown version it draws, because the site exists only from 2.1.332 (RES-295) **(agent's choice)**. This one version gate holds for the whole feature: below 2.1.334 the mod also asks no address (R6), writes no file (R6.5) and sends no session-end message (R8), because on 2.1.332 and older `$.fs.write` ignores `ifVersion` (RES-295) **(agent's choice 23)**.
3. Otherwise the hook returns `next(e)`, so a person's own command shows unchanged. On an older version, in the Desktop app and in VS Code nothing shows and no error shows (DEC-131, DEC-147).
4. The mod repaints with its own 1-second timer (`$.clock.every` and `$.ui.invalidate('ui.render')`), because the hook does not run on a clock (RES-285). The timer starts in the start function of the feature and stops at a reload.
5. The mod does not react to `isWorking`. It is true for about 10 ms at each slash command, and a pill that follows it blinks (RES-285).
6. The mod has no pill for the permission mode and does not read the hint line (DEC-129). It shows no vim mode (DEC-127).

### R2. The pills and their data

The pills, their parts and their segments are the ones of today's script (DEC-135). The logic of a pill decides if and how a part shows; an option only permits a part (DEC-135).

| Pill | Data | Source in the mod |
|---|---|---|
| Directory pill | The directory of the session | `$.session.cwd()`, read at each tick (less than 1 ms, RES-272). |
| Repo pill | The project on its host, the branch, the state of the working tree, the pull request number | `$.vcs.detect()` for the remote (task 15), the branch, a linked worktree and a detached HEAD; `$.fs.exists` of `MERGE_HEAD`, `rebase-merge`, `rebase-apply`, `CHERRY_PICK_HEAD`, `REVERT_HEAD` and `BISECT_LOG` for an unfinished operation (RES-272). Pull request: R7. |
| Model pill | The model name, the effort segment, the fast segment, the progress icon of the weekly limit of the model | Name: `modelLabel` of `$.session.usage({breakdown: "summary"})`. Effort: R2.3. Fast mode: the `fast` row of `$.config.list()`. Progress icon: R6.4. |
| Context pill | The tokens of the context and the context window | `$.session.usage().context` (`tokens`, `window`); `tokens` is absent before the first answer (RES-272). |
| Usage pills `5h`, `7d`, `spend` | The share used and the reset time of each limit | `rateLimits` of `$.session.usage()`, kinds `five_hour`, `seven_day` and `spend_limit`. In fast mode the list is empty, so the mod takes the account data (R6). |
| Usage credits pill | The credits used this month, the monthly limit, the total segment and the reloads segment | The account data (R6). |

1. **When the mod reads git.** It reads the git state at the session start, when the directory changes, at each `classic.FileChanged` of a watched path, and each 5 seconds **(agent's choice)**. `classic.*` hooks do not run where the built-in guard of a Team or Enterprise login loads (RES-272), so the 5-second read is necessary. `$.vcs.detect` costs 4 to 13 ms.
2. **The repo pill icon.** The icon shows the state of the working tree: main branch, branch, linked worktree, detached HEAD, merge, rebase, bisect, cherry-pick or revert (DEC-136, DEC-165). `statuslineRepoIconMain` has the value `host`: the GitHub logo for a project on GitHub, the git logo for a project on another host (DEC-165, point 3). The worktree icon is `nf-cod-worktree_small` (DEC-122).
3. **The effort level** (DEC-151). From the first `turn.step` the typed value `e.effort` wins. Before it, the mod uses this chain:
   1. The text of the `Welcome` site, `props.model`, when it matches the strict pattern `^(.+) with (low|medium|high|xhigh|max) effort$` (RES-272; tested on 2.1.334).
   2. Else the saved setting: `$.settings.read({ key: "modelSettings" })[<model id>].effortLevel`.
   3. Else no effort segment until the first turn.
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

### R4. Layout

The layout rules are DEC-133 with the changes of DEC-140, DEC-141, DEC-150 and DEC-167. In short:

1. The mod measures at each draw from `e.props.columns` and `e.props.maxRows` (RES-279).
2. One row while possible. Before the right group moves to a second row, these steps apply, each to all pills with a progress bar at one time (DEC-133):
   1. The pull request number goes.
   2. Step 1: each progress value goes.
   3. Step 2: the total segment shows only the amount; the reloads segment shows only its label.
   4. Step 3: each progress bar goes; the pill shows its progress icon and its label. The segments stay. A pill whose icon option holds a person's own icon or `none` keeps that icon, because the person chose it in place of the progress icon **(agent's choice)**.
3. Then the right group moves to a second row. Each row is measured alone, and its steps start again (DEC-133 rule 3).
4. A row that is still too wide hides parts in a fixed order (DEC-133 rule 4, DEC-150, DEC-167):
   - Right row: the segments `reloads` and `total`; the usage credits pill; the reset segment of the spend pill; the spend pill; the reset segment of the usage pill `7d`; the usage pill `7d`.
   - Left row: the branch name is cut to at least 8 characters and `...`; the branch segment goes; the directory name is cut to at least 8 characters and `...`; the effort segment goes.
   - A name of 11 characters or fewer is not cut (DEC-150).
5. A pill that still does not fit is hidden whole, from the right end of its row, in each row at each height (DEC-141 reading 2). When no pill fits, the row is empty **(agent's choice)**.
6. Rows (DEC-140, DEC-161): an empty row follows each pill row. With `maxRows` of 4 or 5 the layout uses the rows that the width needs (2 or 4). With 2 or 3 one pill row and its empty row. With 1 one pill row. With 0 nothing. In the one shared row the right list goes first, then the left list (DEC-141 reading 9).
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
   - The build stops with an error when two copies get the same code, or a copy gets a code of a shape of R10.2.
4. **A value that the mod cannot use** (DEC-136, DEC-159 consequences) **(agent's choice)**:
   - an empty text: the default of the option;
   - a name or code that the list does not hold: the default of the option;
   - `progress` or `host` on an option that does not take it: the default of the option;
   - a code that the person's built font does not hold: the default of the option. The font build writes the list of the codes that it copied (R10.6); with no such file the mod takes each code as present.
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
   - When `ANTHROPIC_AUTH_TOKEN` or `CLAUDE_CODE_OAUTH_TOKEN` is set, the token can belong to another account than `.claude.json`. The mod then does not ask the credits address **(agent's choice)**.
3. **Rates** (DEC-156): the usage address one time each 30 minutes; the credits address one time each 5 minutes; after a status 429, a wait of 1 hour for that address. All sessions of one config folder share one file (R6.5). The rates are constants.
4. **The weekly limit of the model** (RES-294) **(agent's choice for the exact match)**:
   1. An entry of `limits` with `scope.model.id` as a text that equals `$.session.model()`: that entry.
   2. Else an entry with `group` `weekly` and a text `scope.model.display_name` whose lower-case form is one of the words of the model id split at `-` (`Fable` matches `claude-fable-5-2`).
   3. Else no model entry: the progress icon shows the weekly limit for all models, as the script does (RES-294 part 4).
   4. An entry of a `kind` that the mod does not know, and an entry whose `scope` has no `model`, are ignored.
   With no account data the progress icon shows the `seven_day` limit of `rateLimits`; with no limit at all, the robot icon (DEC-157, DEC-141 reading 8).
5. **The shared file** (DEC-156) **(agent's choice for name and fields)**: `statusline-account.json` in the data folder of the plugin (`CLAUDE_PLUGIN_DATA`), written with `$.fs.write` and `ifVersion`.
   - Fields: for each address, `askedAt`, `waitUntil` and the parts of the answer that the pills use (`answeredAt` with the figures). No token, no handle and no account id beyond what the pills need. The organization id is not stored.
   - Absent, empty, part-written or not readable: the mod takes it as empty and writes a new file. The first write is the claim of a session before it asks, not the answer: without the claim, the sessions cannot share one rate (task 21).
   - Two sessions that write at one time: the write with the older version fails, and that session reads the file again before it asks.
6. **Old data** (DEC-157): saved credits amounts show for 2 hours, saved usage figures for 9 hours. After that, the pills act as with no account data. No pill shows a mark for missing or old data.
7. **No account data** (DEC-157): the pills act as the script does today; table in DEC-157.
8. The README and the docs say which addresses the mod asks, how often, with which login, and how to turn it off (DEC-125).

### R7. Pull request number

1. While `statuslinePullRequest` is `on`, the mod runs `git ls-remote origin 'refs/pull/*/head' 'refs/pull/*/merge'` with `$.process.run` (DEC-127, RES-276).
2. The number is the N whose `head` commit is the commit of the remote branch (`refs/remotes/origin/<branch>`). It shows only when N also has a `merge` ref (an open pull request).
3. The mod reads at the session start, at a change of the branch, and each 5 minutes **(agent's choice)**. One read takes about 1 second, almost all of it network (RES-276).
4. A project that is not on GitHub, a failed read, or no match shows no number. Known limits: an open pull request with a conflict can have no `merge` ref; a merged one reads as not open (RES-276).

### R8. Session-end message

1. The mod sends the message only while `statusline` and `statuslineSessionEndMessage` are `on` (DEC-145), also in screen reader mode (DEC-161).
2. The mod checks the context tokens in a `turn.step` hook and in a `session.measure` hook (DEC-144, RES-283). When the tokens get to the critical limit of R3.2 and the flag is not set, it calls `$.session.append({ message: { type: "user", content: [{ type: "text", text }] } })` with no `name`, so nothing shows on the screen (RES-283).
3. The text is the text of DEC-177, with `{used}`, `{window}` and `{limit}` filled. `{limit}` is the critical limit of R3.2 at that moment. The text is fixed and no option.
4. The flag is a `$.state` value with `lasts: "transcript"` (DEC-144). The mod clears it at `session.compact`. `/clear` clears it by itself. After a compaction the message is ready again only from the first token count that differs from the count before the compaction, so that an old count cannot send it again at once **(agent's choice 24)**.
5. Known limit **(agent's choice to accept it)**: no call removes a note that waits. A note that waits when a compaction comes can reach the agent after the compaction with old figures (DEC-144). The note says the figures of the moment it was made, so the agent can see that.

### R9. Options

1. The option list is the table of DEC-165: 79 options. The key, the title, the kind, the values and the default of each option are as in that table. DEC-172 adds the code form to each icon option.
2. Each option is one declared flat key in `userConfig` of `.claude-plugin/plugin.json` (DEC-142). A pick is `type: "string"` with `options`; a free text is `type: "string"`; a number is `type: "number"` with no `min` and no `max` (DEC-134, RES-278).
3. The rows are in the order of the table of DEC-165 **(agent's choice)**: the 5 main switches first, then the pills in the order of the screen, and in each pill its switch, icon, label, progress bar, progress value, segments and limits.
4. One source file holds the table, with a definition for each option (R12). A generator writes the `userConfig` block from it; `bun run check` fails when the block differs **(agent's choice)**.
5. The mod reads the options from the second argument of `register(on, options)`. It never reads `pluginConfigs` with `$.settings.read` (RES-267).
6. A change of an option reloads the mod, and `session.start` runs again (RES-278, RES-290). The start function of the feature must be safe to run again: it starts one timer, and it reads the shared file again.
7. `/config` hides each row except the 5 rows that DEC-165 marks as visible, while `statuslineAllOptions` is `off`. A `config.describe` hook answers `isHidden: true` for the other rows (DEC-152, RES-290).

### R10. Font build

1. A Bun script of the plugin builds the font on the person's machine (DEC-124). It reads and writes the font tables itself, with no library (RES-274 option b). It writes the tables `OS/2`, `cmap` (formats 4 and 12), `glyf`, `head`, `hhea`, `hmtx`, `loca`, `maxp`, `name` and `post`, each on a 4-byte boundary.
2. **Input:** Google Sans Code Nerd Font of Nerd Fonts 3.5.0 or newer (DEC-122, DEC-124). Metrics from the Mono file of the person's terminal style; icons from the non-Mono file (RES-274). A source with no U+EC7D or with a composite glyph stops the build with a message.
3. **The statusline font `Brain`** (DEC-158) holds:
   - the dividers at U+E0D6 and U+E0D7 and the progress bar pieces at U+16D8 to U+16DB, as `build-font.py` draws them today;
   - the progress icon steps at U+16A1 to U+16B4 (fill) and U+16C0 to U+16D3 (track);
   - a copy of each icon of the Nerd Font at its copy code (R5.3, DEC-159).
4. **Size and place** (DEC-124, DEC-136, DEC-154): each icon is scaled by `min(cap height / icon height, 1700 / icon width)` and centered on x 600 and on the middle of a capital letter. The text, the icons, the progress icon and the progress bar sit on that one center line (DEC-154; the bar moves from 680 to 716 units). The build copies the x-height of the person's terminal style, so Ghostty scales the mapped font by exactly 1 (RES-274).
5. **The full font `Brain Mono`** for Apple Terminal (DEC-160, DEC-169): the letters of Google Sans Code Nerd Font Mono with each shape and copy of the statusline font, and the pill caps U+E0B4 and U+E0B6 and the spacer U+2800, which Ghostty draws itself but Apple Terminal does not (RES-287).
6. **Output:** the build writes each font to a temporary name and renames it (RES-291 A4). It removes each older file with the same family name. It writes `statusline-font.json` into the data folder of the plugin with the Nerd Fonts release of the source and the list of copied codes (R5.4) **(agent's choice)**.
7. The plugin ships no font file and no glyph (DEC-124).

### R11. Setup

The setup is a reference file of setup-brain, `skills/setup-brain/STATUSLINE.md`, which the skill reads in full only for a statusline request on Claude Code (DEC-130). The steps with a fixed result are Bun scripts that the skill starts. The skill asks through ask-user-question before each write outside the repo (DEC-130, DEC-149).

1. **Branches** of the reference file: set the statusline up; turn it off; put the old statusline back; build the font again after a Brain update or a new Nerd Fonts release.
2. **Checks first:** the host is Claude Code (DEC-131); `claude --version` is 2.1.334 or newer, else the setup tells the person to update and stops (DEC-147); the platform is macOS or Linux, else the setup says so and stops (DEC-173).
3. **A person's own `statusLine` command** (DEC-128, DEC-163 point 10): the setup tells the person that they have a statusline and that Brain gives one, and asks if they want the Brain statusline in its place, with the note that theirs is kept. On a yes, the setup moves the entry to `brain-statusline-previous.json` in the config folder of Claude Code **(agent's choice: outside the plugin data folder, so that an uninstall does not delete it)**. The branch "put the old statusline back" moves it back and sets `statusline` to `off`. Only the entry of the user settings moves; a `statusLine` entry in the project or local settings of a repo stays, and the setup names it to the person **(agent's choice: a repo's settings can be shared with other people)**. A command from managed settings cannot be moved; the setup says so and stops.
4. **Terminals** (DEC-148, DEC-149, DEC-160, DEC-173): the setup finds which supported terminals the person has (macOS: Ghostty, kitty, iTerm2, Apple Terminal; Linux: Ghostty, kitty) and asks in which of them the person wants the statusline. For Apple Terminal it tells the person that `Brain Mono` becomes the font of all text in that profile, and asks first (RES-287 follow-up). Apple Terminal needs macOS 26 or newer for 24-bit colors; on an older macOS the setup does not offer it **(agent's choice)**. It tells the person that the statusline shows wrong glyphs in a terminal that is not set up (DEC-149 consequence).
5. **The Nerd Font:** the setup looks for an installed Google Sans Code Nerd Font of release 3.5.0 or newer (macOS: `~/Library/Fonts`, `/Library/Fonts`; Linux: `fc-list`, `~/.local/share/fonts`). Without one it offers a download of release 3.5.1 from the Nerd Fonts releases on GitHub, with a check of the SHA-256 of that release, and extracts it with the system `tar` (RES-274 §5). It asks before the download.
6. **The font install:** macOS `~/Library/Fonts`; Linux `~/.local/share/fonts` and then `fc-cache` (DEC-173). The setup changes a terminal config only after the system finds the font: Core Text on macOS, `fc-match` on Linux (DEC-158, RES-291 A2).
7. **The terminal config,** one map for the codes U+16A0-U+16DF, U+E0D6-U+E0D7 and U+100000-U+10FFFF to `Brain` (DEC-159):
   - Ghostty: `font-codepoint-map` lines (RES-269).
   - kitty: `symbol_map` lines (RES-269).
   - iTerm2: the Special Exceptions of the profile, with the non-ASCII font option (RES-269). The way to write them is a task of the plan.
   - Apple Terminal: the font of a profile; the way (a new profile or the person's profile, `defaults` or AppleScript) is decided after Peter's test (DEC-160).
   - Before each write the setup keeps a copy of the old file. It removes the old lines of Peter's font "Statusline Bar 18" in the same write, and asks before it removes the old font files `StatuslineBar*` (DEC-158).
8. **Enable:** the setup sets only `pluginConfigs["brain@acmelabs"].options.statusline = "on"` in the user settings (DEC-153). It writes only `on` or `off`.
9. **The last message** tells the person: open a new terminal window after the first setup; restart the terminal after a later build, which ends each program in it, a Claude Code session too (DEC-158); press `Esc` in the options dialog of Claude Code to keep each default live (DEC-153).
10. **The repo setup** of setup-brain names the statusline setup in its final report when the host is Claude Code and `statusline` is not `on` (DEC-130) **(agent's choice for the condition)**.
11. The description of setup-brain names the statusline, so that "set up the statusline" or "turn my old statusline on again" reaches the skill (DEC-130). The words are set in the plan, with the evaluation of `docs/maintainers/changes.md`.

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
   - that the logic of the pill still decides if a part shows (DEC-135);
   - what a wrong value does (R3.5, R5.4, RES-278).
3. A repo test checks each definition: it is present, it names each value of a pick, and it names the default.
4. `docs/statusline.md` also holds: the two minimum versions, 2.1.334 for the statusline and 2.1.271 for the plugin (DEC-147); the account data requests (R6.8); the known limits (R4.8, R7.4, R8.5); the font need (DEC-131); the move from a `statusLine` command (DEC-128). The README gets a short part that points to it.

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
| The steps and the hide order in a narrow row | DEC-133, DEC-140, DEC-141, DEC-150, DEC-167 |
| The rows in a low terminal | DEC-140, DEC-161 |
| No effort segment before the first turn when no source gives one | DEC-151 |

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
| The fast segment and the usage pills in fast mode | DEC-157, RES-271 | Checkpoint 2 | Peter's approval |
| The end time of the login token for one day; a session past a renewal; the handle with a custom base URL | RES-284 | Phase 3, before checkpoint 2. The rules of R6 hold without them; a result can change a constant. | Peter's approval for each |
| A Team or Enterprise seat; a valid Console API key | RES-284 | Before the release | Another person or a key, and Peter's approval. Without them the docs mark the case as not tested. |
| kitty and iTerm2 on macOS: the font, the config, the look after a restart | DEC-148, DEC-158 | Checkpoint 3 | Peter, with the two terminals installed |
| The setup on Linux: the font install and `fc-match`, in CI on Ubuntu | DEC-173 | Phase 4 | Nothing |
| The pills in Ghostty and kitty on a Linux desktop | DEC-173 | Checkpoint 3 | A Linux desktop, and Peter's approval |
| Apple Terminal: the test of RES-287 part 5 | DEC-160, DEC-170, DEC-176 | Phase 5, first task. If it fails, Peter decides again. | An agent runs it with screenshots (DEC-176) |
| A Claude Code session in Apple Terminal: the colors and characters pass unchanged | DEC-160 | Checkpoint 4 | Peter starts it |

## Tech Stack

- The mod: TypeScript modules that Claude Code loads with no build step (DEC-164). The mods API of Claude Code, tested on 2.1.334; the API is early access and "may change between releases without notice" (RES-290). No Node and no Bun inside the mod.
- Scripts and tests: Bun `~1.4.0` (`package.json` `engines`), `bun:test`.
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
bun run check                  # the repository check, with statusline:options -- --check added
bun run validate               # the host validators, claude plugin validate included
```

CI: a new workflow `statusline-screen` runs the screen test with Claude Code 2.1.334 and the newest version, a dummy key and a throwaway config folder, with no login (DEC-155). It runs for each pull request that changes `mod/`, `scripts/statusline/`, `.claude-plugin/plugin.json` or `scripts/hooks/claude-code.json`; before each release; and one time each day (DEC-155, the agent's choice inside it).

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
    pull-request.ts, session-end.ts, tree.ts, draw.ts, git.ts, start.ts
    data/nerd-font-names.txt   the name list (R5.5)
    __tests__/                 bun:test files, golden files of R13
types/index.d.ts               the state declaration of the mod (RES-288)
scripts/statusline/
  font/                        the font build (R10) and its tests
  setup/                       the setup scripts of R11: find, install, wait, config lines, settings, version
  options/                     the generator of R9.4 and R12
  golden/                      the capture tool of R13
  screen/                      the screen-test harness and its plans (DEC-155)
scripts/hooks/claude-code.json gets "modules": ["../../mod/register.ts"] (RES-288)
skills/setup-brain/STATUSLINE.md          the setup steps (DEC-130)
skills/setup-brain/statusline/OPTIONS.md  the option definitions, generated
docs/statusline.md                        the user doc
licenses/                                 the Nerd Fonts notice for the name list
.github/workflows/statusline-screen.yml   the screen test in CI
.github/workflows/statusline-setup.yml    the Linux path of the setup in CI (task 26)
```

- The entry file is outside `hooks/`, because `hooks/` holds vendored files (DEC-164). `scripts/hooks/claude-code.json` is Brain-owned and named by `plugin.json`, and a `modules` key there loads (RES-288). The marketplace install is proved in Phase 0.
- Each later feature (the views, the opening question, the board tool) gets its own folder beside `statusline/` and its hooks in `register.ts` (DEC-164). Each state key and each option key starts with the name of its feature (RES-288).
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

1. **Plain functions** with `bun:test`, in the repo checks: the layout rules, the levels, the option values, the icon lookup, the copy code rule, the model match of R6.4, the pull request rule, the account file, the font tables.
2. **The rows that the mod returns** for given inputs, with a stand-in for the mods API, with `bun:test`, in the repo checks. The default look check of R13 is at this seam.
3. **The manifest test**, in the repo checks: each default has the type of its field, each pick default is in its list, each option has its definition (R12.3), and the generated places match the table (DEC-142).
4. **The screen test** in real Claude Code sessions with the harness of RES-270 (`@xterm/headless`), in CI with no person (DEC-155). It runs in the two renderers (DEC-161). It reads cells and colors, not shapes.

Shapes and looks are not in a test: Peter looks at the checkpoints (DEC-126, DEC-148, DEC-155). Each test with a login, a real model or fast mode follows R14.

## Boundaries

- Always:
  - Keep `~/.claude/statusline.ts` and Peter's job working until Peter switches (IDEA-022 standing rules).
  - Use a throwaway config folder and a dummy key in each test session, with the variables of RES-285 that stop unplanned requests.
  - Ask through ask-user-question before each write outside the repo, in the setup and in a test.
  - Stage files by name; keep unrelated work and the other worktrees as they are.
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
25. As a user with my own `statusLine` command, I want Brain to leave it in place until I agree, so that an update does not remove my statusline.
26. As a user who switched, I want to put my old statusline back, so that the switch is not final.
27. As a new user, I want one setup that builds the font, writes my terminal config and enables the statusline, so that I need no step by hand.
28. As a user of Ghostty, kitty or iTerm2, I want the setup to write the config of my terminal, so that the glyphs show.
29. As a user of Apple Terminal, I want a full font for my profile, so that the statusline works in the standard terminal of macOS.
30. As a user on Linux, I want the setup for Ghostty and kitty, so that I get the statusline there too.
31. As a user with no Nerd Font, I want the setup to offer the download, so that I need not find it myself.
32. As a user, I want the setup to ask before each change outside my repo, so that nothing changes without my yes.
33. As a user, I want a clear definition of each option in `/config`, in the setup and in the docs, so that I know what each one does.
34. As a user, I want `/config` to show only the main switches until I ask for all options, so that the menu stays short.
35. As a user on an older Claude Code, I want no error, and the setup to tell me to update.
36. As a user who has not run the setup, I want no change to my sessions after a Brain update, so that Brain does not surprise me.
37. As a maintainer, I want the screen test to run in CI by itself, so that a new Claude Code version that breaks the statusline shows the next day.
38. As a maintainer, I want a test that the default look equals the script, so that each difference is one that a decision names.
39. As a maintainer of the views or the opening question, I want a mod layout with one folder for each feature, so that my branch works mostly in its own files.

## Out of scope

- A release without the account data (DEC-126).
- The vim mode text and the review state of a pull request (DEC-127).
- A pill for the permission mode (DEC-129).
- A look without the statusline font, and a statusline on a host that is not Claude Code (DEC-131).
- Color options, and a second layout of the context pill (DEC-137).
- A level rule that follows auto-compact (DEC-138).
- A statusline in screen reader mode (DEC-161).
- A rule for the cut by an open task list (DEC-162).
- An option that makes the mod draw over a person's own `statusLine` command (DEC-163).
- A setup on Windows (DEC-173).
- The views, the opening question and the board tool: they get their folders in their own branches (DEC-164).
- Options for the rates of the account data, the age limits, the repaint time and the pull request read time: they are constants (DEC-137, DEC-156, DEC-157).

## Prior-art tests

- `scripts/__tests__/` and the `__tests__` folders under `scripts/`: the `bun:test` form of this repo for plain functions and for a generator with a `--check` mode.
- `scripts/plain-talk/` with its `--check`: the pattern for a generated file that `bun run check` compares (R9.4, R12.1).
- `~/Dev/ACMElabs/brain-statusline-scratch/harness/run.ts` and `session-3/row63/harness/compare.ts`: the screen harness and the cell compare of RES-270 and RES-289, which move into `scripts/statusline/screen/`.
- `~/Dev/ACMElabs/brain-statusline-scratch/session-3/row66/allicons/build-all.ts`: the proof of the font build on Bun (RES-291), the base of `scripts/statusline/font/`.

## Success Criteria

1. With `statusline` `on`, no `statusLine` command and the font set up, a new Claude Code 2.1.334 session draws all pills at the `StatusLine` site, in fullscreen rendering and in the classic renderer. The screen test shows it in CI.
2. With `statusline` `off`, with a `statusLine` command, in screen reader mode or on a version before 2.1.334, the mod draws nothing and shows no error. The screen test shows each case it can reach.
3. The default look test of R13 passes, with only the exceptions of its table.
4. Each of the 79 options of DEC-165 changes the pills as its definition says. A test at seam 1 or 2 covers each option.
5. The manifest test passes: types, pick defaults, definitions, and the generated places match the table. `bun run validate` passes with only its one approved warning.
6. `/config` shows 5 statusline rows while `statuslineAllOptions` is `off`, and 79 while it is `on`.
7. The mod asks the usage address at most one time in 30 minutes and the credits address at most one time in 5 minutes for one config folder, with 4 open sessions; it waits 1 hour after a 429. A test with a stand-in clock and a stand-in file shows it.
8. The model match of R6.4 finds the entry `Fable` for `claude-fable-5-2` in a made-up answer with the structure of RES-294.
9. The session-end message goes one time when the context gets to critical, again after a compaction, and never while its switch is `off`. Peter's approved test with a real model shows that the agent follows it.
10. The font build makes `Brain` and `Brain Mono` from Google Sans Code Nerd Font 3.5.1, with each icon copy at its copy code, in under 5 seconds, and Core Text and fontconfig load each font.
11. The setup sets the statusline up in each supported terminal on macOS and Linux, asks before each write, keeps a person's `statusLine` command, and puts it back on request.
12. Peter confirms the look at each checkpoint: the font checkpoint, checkpoint 1 (pills without account data), checkpoint 2 (account data), checkpoint 3 (kitty, iTerm2, Linux) and checkpoint 4 (Apple Terminal).
13. Peter switches from his script with the setup, and `~/.claude/statusline.ts` and its job are not necessary any more.
14. `bun run check` passes, and the release has a Changeset.

## Choices of the agent

These rules are the agent's choices where a decision left the rule to the spec. Each one is cheap to change before the build.

| # | Choice | Where |
|---|---|---|
| 1 | The mod also reads the setting `statusLine`, not only `e.props.text` | R1.2 |
| 2 | With an unknown Claude Code version the mod draws | R1.2 |
| 3 | The git state is read each 5 seconds and on events | R2.1 |
| 4 | With no `cachedExtraUsageDisabledReason` the usage credits pill shows by the account data | R2.6 |
| 5 | The rules for a number that makes no sense | R3.5 |
| 6 | An empty row when no pill fits | R4.5 |
| 7 | The code form of an icon value, the copy code rule, and the fallback to the default for a value that the mod cannot use | R5 |
| 8 | No credits request while a token variable is set | R6.2 |
| 9 | The exact model match | R6.4 |
| 10 | The name and the fields of the shared account file | R6.5 |
| 11 | The pull request read each 5 minutes and at a branch change | R7.3 |
| 12 | A note that waits through a compaction is a known limit | R8.5 |
| 13 | The order of the rows in `/config` | R9.3 |
| 14 | One source and a generator for the manifest and the definitions | R9.4, R12.1 |
| 15 | The font build writes `statusline-font.json` | R10.6 |
| 16 | The old `statusLine` command is kept in `brain-statusline-previous.json` in the config folder | R11.3 |
| 17 | Apple Terminal only from macOS 26 | R11.4 |
| 18 | The condition for the note in the final report of the repo setup | R11.10 |
| 19 | The folders of the mod and the command names | Project Structure, Commands |
| 20 | The CI workflow runs for a pull request that touches the mod, before a release and each day | Commands (DEC-155) |
| 21 | The setup moves only the `statusLine` entry of the user settings, and names an entry of a repo's settings | R11.3 |
| 22 | At step 3 a person's own icon, or `none`, stays in the place of the progress icon | R4.2 |
| 23 | One version gate for the whole feature: below 2.1.334 no draw, no request, no file write and no session-end message | R1.2 (RES-295) |
| 24 | After a compaction the session-end message is ready again from the first changed token count | R8.4 |

## Open Questions

None that blocks the spec. Gaps for the domain-modeling skill, which the spec does not fill with new words: the glossary has no entry for the empty row, the hint line, the two renderers, the round end and the divider of a pill, a profile of a terminal, and the full font `Brain Mono` (RES-287, RES-289 follow-ups). The spec uses the words of the docs of Claude Code for them.
