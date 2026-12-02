---
id: IDEA-022
status: define # define | specced | done | parked
result: # with status: done, the DEC-NNN or the commit SHA this idea produced
---
# IDEA-022: Statusline as a Brain mod

## Intent
- Outcome: the Brain plugin ships Peter's Claude Code statusline as one feature of its one mod (DEC-164, DEC-168): the directory pill, the repo pill, the model pill, the context pill, the usage pills `5h`, `7d` and `spend`, and the usage credits pill. The mod also sends the session-end message at the last level of the context pill (DEC-143). The mod draws all pills at the `StatusLine` site of Claude Code, with no script and no `statusLine` entry (DEC-123), in the two renderers of Claude Code (DEC-161).
- User: Peter first. Each other person builds the statusline font with the plugin's build script (DEC-124), in the setup inside setup-brain (DEC-130). Each person with a login gets the account data (DEC-125). The statusline is only for a person on Claude Code 2.1.334 or newer (DEC-147), in Ghostty, kitty, iTerm2 or Apple Terminal (DEC-148, DEC-160), with the built font (DEC-131).
- Why now: the statusline is a script outside the plugin, and Claude Code holds data back from that script (no usage limits for a session in fast mode, RES-271). A mod can read that data inside Claude Code. The views (IDEA-015), the opening question (IDEA-013) and the board tool are features of the same mod, so the statusline must fit that mod from the start (DEC-164).
- Success: the first version holds all pills, the account data included (DEC-126). With each option at its default, the statusline looks exactly as Peter's script does today, with the exceptions that a decision names (DEC-166). The 79 options of DEC-165 in `settings.json` change the pills, and each option has a clear definition in the docs. A person's own `statusLine` command wins, and a setup flow offers the switch and keeps the old statusline (DEC-128). The statusline is off until the setup enables it, and the built font is a condition for that (DEC-131). After the switch, `~/.claude/statusline.ts` is not necessary any more.
- Constraint: a plugin has one mod, with no Node and no Bun inside it (RES-072 in the worktree `brain-views-mod`). The mod has one entry file with each hook and no build step (DEC-164). A mod runs on Claude Code only. The mod gets the account data itself through `$.session.authorize()`, on for each person, with an option to turn it off; it reads no keychain and holds no token (DEC-125). It asks the usage address one time each 30 minutes and the credits address one time each 5 minutes (DEC-156). No request sends the client name of Claude Code.
- Out of scope: a release without the account data (DEC-126). The vim mode text and the review state of a pull request (DEC-127). A pill for the permission mode (DEC-129). A look without the font, and a statusline on a host that is not Claude Code (DEC-131). Color options and a second layout of the context pill (DEC-137). A level rule that follows auto-compact (DEC-138). A statusline in screen reader mode (DEC-161). A rule for the cut by an open task list (DEC-162). An option that makes the mod draw over a person's own `statusLine` command (DEC-163).

Confirmed by Peter on 2026-12-01.

<!-- After the user's explicit yes to this intent, add the line: Confirmed by <name> on <YYYY-MM-DD>. -->

## Destination
A spec for the statusline part of the Brain mod: where it draws, where its data comes from, the font, the options in `settings.json`, the account data, and what the first version holds.

## Notes
Every session loads ask-user-question, domain-modeling and context-engineering.

Work happens in the worktree `~/Dev/ACMElabs/brain-statusline-mod` on branch `feat/statusline-mod`, from `main` at `dfcab49b`.

### Standing rules, from Peter's handoff of 2026-12-01
- Research first, then a spec, and no build work before the spec. His words: "this should also be looked up as research and a spec should be created before any work is started".
- No commit and no push before Peter asks. Stage files by name.
- 2026-12-01, for the build of SPEC-010: Peter approved one local commit for each verified slice on `feat/statusline-mod`, after a first commit of the records, the spec and the plan. No push before he asks.
- 2026-12-01: a push of a branch for a CI run of SPEC-010 needs no separate ask (Peter, about the CI run of task 02). This does not cover a push to `main` or a pull request.
- 2026-12-02: Peter does not run a test himself. After his approval of a test, the agent runs it (DEC-176, and the evaluation of task 29). Each use of his login, each real model call and each run in fast mode still needs his approval at its time.
- 2026-12-02: the build session stays in its worktree. A `/cd` into another worktree stops the session's commands; the agent then calls ExitWorktree (keep) and EnterWorktree with the build worktree's path. Peter reads a sub-agent's worktree with `/add-dir` or an editor.
- Peter cannot see the agent's screen. For a visual change, open a test window or say what to open. Say when he must load the Ghostty config again and open a new window.
- `~/.claude/statusline.ts` must keep working until the mod replaces it. Peter uses it each day.
- Other worktrees of this repo hold work that is not committed. Leave them as they are.
- This worktree has no `node_modules`. The main checkout `~/Dev/ACMElabs/brain` has one.
- Decisions go to Peter one at a time, with evidence and a recommendation, through ask-user-question.
- Each new use of Peter's login, and each test run in fast mode, needs his approval first.
- A decision lives only in its decision record, and a research fact only in its research record. This file points to a record and does not repeat it. A complete decision gets its record, its own row and its link at once, and its note goes.
- Each question goes through the question dialog, one topic at a time. A note in a dialog, or a reply in the chat after a closed dialog, is an answer.
- Research and tests go to agents, with the test rules of the `README.md` in the scratch folder.
- A record names only docs of the codebase. It has no link to an artifact page.
- When the glossary already has a word for a different thing, the word is not refused at once. The agent compares the two things, gives the word to the one that it fits best, and proposes a new word for the other (DEC-168).
- A choice is made because it is the correct choice, not because it is less work. The count of keys or records that a change touches is no reason (DEC-168).

### The reference for behavior and look
- `~/.claude/statusline.ts`: the Bun version, in use (`settings.json`: `statusLine`, `refreshInterval` 1). Its comments explain each design choice.
- `~/.claude/statusline.mts`: the Node version, same output.
- `~/.claude/statusline-credits.mjs` and `~/.claude/statusline-credits.json`: the account job and what it writes.
- `~/.claude/statusline-font/build-font.py` and `~/Library/Fonts/StatuslineBar18.ttf`: the font "Statusline Bar 18" and its build script.
- `~/.config/ghostty/config`: font size 16, SemiBold, `adjust-font-baseline = -1`, and the `font-codepoint-map` lines.
- `~/claude-statusline/GLOSSARY.md`: the older glossary with the statusline words. The scripts in that folder are stale.
- Mod research in the worktree `~/Dev/ACMElabs/brain-views-mod/docs`: RES-072, RES-074, DEC-108, DEC-117, DEC-118, IDEA-015.
- Flightdeck, a mod that reads usage limits: `~/.claude/plugins/cache/claude-flightdeck/flightdeck/0.6.1/hooks/register.tsx`.

### The test tools
- The throwaway mods, the test harness, the proof of the Bun font build and the type files of the mods API (2.1.333 and 2.1.334) are copied to `~/Dev/ACMElabs/brain-statusline-scratch/`, outside the repo. Its `README.md` says what each folder is. RES-270 describes the test method. The test tools of session 3, with the two tests that Peter starts himself (RES-287 and RES-291), are in its folder `session-3/`. The commands in those two records name the temporary scratchpad of session 3; use the same files below `session-3/` (`row59/test`, `row66/a5`, `row66/out`).

### For the spec
- The main session read the Follow-ups parts of RES-284 to RES-293 against the map on 2026-12-01. The rows 72 to 76 are the follow-ups that need Peter. Each other follow-up is a detail rule or a test for the spec and its plan: the spec reads these Follow-ups parts, the Follow-ups part of RES-294 and the Consequences of DEC-122 to DEC-170 for them.

<!-- Save partial answers and pending questions here as they arrive, under Row NN: Settled, Source, Conditions, Open and Next. Link in-progress RES records and record waits with their retry condition. Replace settled notes with the resulting DEC/RES link. -->

### Row 85 — input
- Peter, 2026-12-02 (chat): "if double click doesn't work i'd also be okay with/maybe even prefer a right click/control btn held w/ click that displays an overlay asking where to open the directory - file explorer, cursor ide". Then, the same day: the menu has a third choice, "copy directory path to clipboard". The row 83 research also checks a right click, a click with a modifier key, a menu in a mod, how to open a folder in Cursor, and how to copy a text to the clipboard.
- Peter, 2026-12-02 (chat), for rows 84 and 85: "would be nice if those click behaviors could happen without interrupting anything that might be running on teh main agent". The row 83 research also checks this.

### Rows 84 and 85 — the keyboard focus (superseded by rows 89 to 92)
- Settled: RES-299 shows that the mod gets no click at the `StatusLine` site.
- Source: Peter's answer in the question dialog on 2026-12-02, in place of a choice: "what about key command (key combination) for focusing the statusline and being able to use the left and right arrows to move the focus from one pill or pill segment to another and then pressing enter to select it?"
- Settled by RES-301: a mod can take a keyboard focus through `ui.key`, with limits.
- Settled: the focus key is the chord Ctrl+X S. The setup asks, then writes one line to `keybindings.json` that binds it to the mod's command (Peter's answer in the question dialog on 2026-12-02, "Ctrl+X S, by the setup", after he asked which keys Flightdeck uses: Ctrl+X Tab, Claude Code's own focus key for the band). Before that he named Ctrl+/, Ctrl+I or Ctrl+Tab; RES-301 shows that Ctrl+I is Tab and Ctrl+Tab is taken by Ghostty and kitty.
- Peter's design, in the question dialog on 2026-12-02, in place of a choice (his words): "After ctrl+x s, the first focusable pill in the status line should be focused - white outline around the pill - should be a pixel of space between the pill and the outline. The right and left arrows move the focus to the next focusable pill/pill segment. The focusable pills should be: the directory pill, the model pill (focuses the pill and all of it's segments in a single outline) - lets leave it at those 2 for now - when a pill is focused display second row of key board short cuts in dimmed gray - rounded box outline around a key letter followed by a incredibly terse description of what it does (ex. copy path, toggle truncate) - enter key opens overlay dialog right above the prompt input that looks something along the lines of the attached images - can have a title, can have a description - selectable text options similar to image #3 - if single select up and down arrows simply move pink selected state, if multiselect up and down arrows move white outline, space bar toggles select state - for segment controls like image #2 - up and down arrows select the segment control, selected segment control has solid white outline, left and right arrows move teh selected value - for both hitting enter/return submits - esc closes it without submitting anything - at the bottom of the dialog should be key board short cuts in dimmed gray - rounded box outline around a key letter followed by a incredibly terse description of what it does (ex. copy path, toggle truncate)"
- His two images (mockups over a Claude Code screen, 2026-12-02): a dark rounded panel right above the prompt, the full width of the prompt. A bold "Title" and a one-line description ("Terse description here - not more then 2 lines long"). Image A: a list of options, each a rounded box with a bold option title and a two-line-max description; one option has a white outline (the focus), one has a solid pink fill (the selected one). Image B: two segment controls, each a rounded row of the values "Haiku 5.5", "Sonnet 5.5", "Opus 5.5", "Fable 5.2", with the selected value as a pink rounded chip.
- Rows 89 to 92 carry this design; rows 84 and 85 are superseded by row 91.
- Rows 89 and 90 started on 2026-12-02: a general-purpose agent builds the prototype in `session-5/row89/` (record: the RES with `from: IDEA-022#89`); row 90 is resolved by RES-302.
- Peter's feedback on the prototype, in the chat on 2026-12-02 (his words): "the outline around the pill looks bad - a better pill selected state is probably dim all of teh pills that aren't the selected pill - the key hints should be displayed as the key in an outlined box with rounded corners - the outline around the key should be a full square outline with rounded corners - for key combinations it should be the key in the box outline then a plus "+" then the next key in the box outline. The segment control should be in a container with a very dim outline and background color and the selected option shouldn't have circular pill ends, it should be a rectangle with rounded corners. The dialog overlay box should also have a solid background color, rounded corners and dim outline." His two images: a segment control in a dim rounded container with the selected value as a pink rectangle with rounded corners; a dialog with a solid dark background, rounded corners and a dim outline. The prototype agent builds it in.
- Peter's feedback on prototype version 3, in the chat on 2026-12-02 (his words, with four screenshots in `/Users/peterkloss/Screenshots/`, "CleanShot 2026-12-02 at 3.32.25 AM.png" to "3.38.46 AM.png"): "these outlined keys - the outline above adn below the key should be the same distance as the outline is from the left and right side - this is probably where the pill segments with the rounded corners would be a good reference for creating the outline rounded corner" / "the containers with a solid background, outline and rounded corners, the background color should go all teh way to edge of the container - all teh way up to the outline - not sure how effortless is doing it here, but we need to probably look at it's source code as well as the claude-code mods docs possibly here https://code.claude.com/docs/en/plugins/mods/interface#put-a-backdrop-behind-the-conversation or here https://code.claude.com/docs/en/plugins/mods/interface#animate-a-backdrop-with-a-shader or somewhere else in the docs or if neither are helpful search teh web for guides, blogs, etc on how to do this." / "for the segment controls the selected value - there should be the same amount of pink space above and below the text as there is on the right and left sides."
- Peter's feedback on version 4, in the chat on 2026-12-02: "can we use lower case letters in the outlined box keys and possibly add just a tiny bit more padding between the key letter and the outline and make the outline a little bit thicker and the corner border radius a little more." / "can the border radius of the container corners be a little bit larger" / "for the segment control selected value the pink spacing around the text should be the same as the right and left pink space in this screenshot" ("CleanShot 2026-12-02 at 3.54.29 AM.png"). Research first, no guessing; web searches only for doing this inside a Claude Code mod (his words in the chat).
- Peter on version 4.1, in the chat on 2026-12-02: "this is better"; the selected value of the segment control is "perfect"; the space between the values and the edge of the segment control container ("CleanShot 2026-12-02 at 4.01.35 AM.png") should be the space in "CleanShot 2026-12-02 at 4.02.30 AM.png", the same on top, bottom, left and right. Rows 84 and 85 then ask what Enter does on each pill.

## Map
<!-- Write one row per question right under the table's header, numbered from 01: | 01 | <question> | <interview, prototype, ideate, research or task> | open | — | — | -->

| # | Question | Type | Status | Blocked by | Result |
|---|---|---|---|---|---|
| 01 | Test with a throwaway mod, for row 06: can a mod draw the pill row where the statusline is now (`$.ui.status`, `PromptHint`, `AbovePrompt`), does styled text or ANSI pass, do the special glyphs and 24-bit background colors come through unchanged, and what does a repaint each second cost? | task | resolved | — | RES-270 |
| 02 | Test with a throwaway mod, for rows 06 and 08: does `rateLimits` hold a weekly limit for each model, and is the list empty in fast mode? | task | resolved | — | RES-271 |
| 03 | How does Claude Code let a user set options for a plugin's mod in `settings.json`, how does the mod read them, and when does a change apply? | research | resolved | — | RES-267 |
| 04 | For the font: under which licenses can Brain ship the font or its build script, what does a terminal without the font show, which terminals can map code ranges to a font, and at which code does a Nerd Font hold `nf-cod-worktree_small`? | research | resolved | — | RES-269 |
| 05 | For the account data: what can a mod get about credits and the limit of each model without the login token, and what do Anthropic's terms and docs say about a plugin that reads the Claude Code login token? | research | resolved | — | RES-268 |
| 06 | Where does the mod draw: all of the statusline, or does the script stay as the statusline and the mod only gives it the data that Claude Code holds back? | interview | resolved | 01, 02, 14 | DEC-123 |
| 07 | What does the plugin ship for the font: the font file, only its build script, or nothing, and with which setup for Ghostty? | interview | resolved | 01, 04 | DEC-124 |
| 08 | Where does the account job live: in the plugin, in the plugin as an opt-in, or on Peter's machine outside the plugin? | interview | resolved | 02, 05, 20 | DEC-125 |
| 09 | What does the first version hold: all pills, or the pills that need no account data? | interview | resolved | 06, 08 | DEC-126 |
| 10 | Which options does the statusline take from `settings.json`, and what are their defaults: the full list, with the key and the default of each option? | interview | resolved | 03, 06, 24, 30, 31, 32, 33, 34, 35, 37, 40, 58, 70, 71 | DEC-165 |
| 11 | Which icon shows a linked worktree? | interview | resolved | 04 | DEC-122 |
| 12 | Which statusline words enter Brain's `GLOSSARY.md`, and which word names good, warning and critical beside the status of a record? | interview | resolved | — | DEC-132 |
| 13 | How does a user move from the script to the mod: what happens to the `statusLine` entry of `settings.json`, and when is `~/.claude/statusline.ts` retired? | interview | resolved | 06 | DEC-128 |
| 14 | Which inputs of the script can a mod get inside Claude Code (folder, repo, git state, model name, effort, fast mode, context, terminal width, vim mode, pull request), and from which call or event? | research | resolved | — | RES-272 |
| 15 | Test with a throwaway mod, for row 16: can a mod read the permission mode and hear a change at once, show it in the statusline row, and stop Claude Code from drawing the mode label in the hint line? | task | resolved | — | RES-273 |
| 16 | Does the statusline show the permission mode (such as auto mode)? | interview | resolved | 15 | DEC-129 |
| 17 | What does the statusline look like in a terminal that does not have the font? | interview | resolved | 07 | DEC-131 |
| 18 | Can the font build run on Bun in place of Python: which library reads and writes the font, what does it add to the plugin, can it meet the conditions of DEC-124 (icons as high as a capital letter, equal space above and below the content of a pill), and where does the setup step get Google Sans Code Nerd Font? | research | resolved | — | RES-274 |
| 19 | How does a person set the statusline up: a skill for the person's agent that says what is needed and installs it, a command of the Brain CLI, or docs only? | interview | resolved | 18 | DEC-130 |
| 20 | Test, with Peter's permission, for row 08: does a request of a mod through `$.session.authorize()` get an answer from the usage address and from the credits address, with no token in the mod and no client name of Claude Code? | task | resolved | — | RES-275 |
| 21 | Do the vim part and the pull-request part of the script stay in the mod? | interview | resolved | 14 | DEC-127 |
| 22 | Test with a dummy pull request, for DEC-127: which refs does `git ls-remote` show for an open pull request and for a closed one? | task | resolved | — | RES-276 |
| 24 | For row 10: which values of the script can a person want to change (environment variables, constants, limits for a status, the choice and order of pills), which options do the decisions already need, and which `userConfig` kind and default fits each so that a wrong value does not stop the mod? | research | resolved | — | RES-278 |
| 25 | How does the statusline render in each responsive case: a width where the two groups of pills do not fit on one row, a width where one group does not fit, a terminal so low that Claude Code permits fewer rows, and long names? | interview | resolved | 26 | DEC-133 |
| 26 | For row 25: how does the script lay the statusline out at each terminal width today (each rule, and each width at which the layout changes, for short, typical and long content), and what does Claude Code give a mod at the `StatusLine` site for the width and the rows, and do with a tree that is wider or higher than permitted? | research | resolved | — | RES-279 |
| 27 | For row 10: what do the options dialog and the `/config` menu of Claude Code show for a plugin with about 50 options, can a mod hide rows there, and when does the dialog open for a person who has the plugin? | research | resolved | — | RES-280 |
| 28 | For row 10: at which context size does the answer quality of a Claude model drop (context rot), for each model and each size of the context window, and which rule for the warning and critical levels of the context pill works for each window size? | research | resolved | — | RES-281 |
| 29 | For row 10: which values does the mods API give a mod for the start of auto-compact (`autoCompactThreshold`, `isAutoCompactEnabled`, `rawMaxTokens`) in a session with each window case (a 1M model with the default, with `/autocompact 1M`, a 200K model, auto-compact off), and does a change show at once? | research | resolved | — | RES-282 |
| 30 | Which kind does each option of the statusline have in `settings.json`: a text with a fixed list, or the natural kinds? | interview | resolved | 24 | DEC-134 |
| 31 | Which options does a user get for the parts of a pill? | interview | resolved | 24 | DEC-135 |
| 32 | How does a custom icon get its look, and which icon options does the repo pill get? | interview | resolved | 31 | DEC-136 |
| 33 | Which other values of the script are options: the limits of the levels, the switch for the pull request number, the layout of the context pill, the colors? | interview | resolved | 24 | DEC-137 |
| 34 | Which rule sets the levels of the context pill for each size of the context window? | interview | resolved | 28, 29 | DEC-138 |
| 35 | Which form do the options have in `settings.json`: one flat key for each option, one text for each pill, or detail keys that the manifest does not declare? | interview | resolved | 27, 31 | DEC-142 |
| 36 | Is an empty row between the two pill rows, and what shows when Claude Code permits fewer rows than the layout needs? | interview | resolved | 26 | DEC-140 |
| 37 | Does Peter confirm the readings of the agent that DEC-133, DEC-135 and DEC-140 name as not confirmed? | interview | resolved | — | DEC-141 |
| 38 | For row 39: can a mod send a message to the main agent of a session, or add text to its next turn, when a condition holds; with which call or event, what does the user see, and can the mod do it one time for each session? | research | resolved | — | RES-283 |
| 39 | Does the mod tell the main agent to prepare the end of the session when the context pill gets to its last level, and is it a part of this spec? | interview | resolved | 34, 38 | DEC-143 |
| 40 | Are the four limits of the context pill (200,000 and 400,000 tokens, 50% and 80% of the window) options that a user can change? | interview | resolved | 34 | DEC-139 |
| 41 | How is the one hooks module of the plugin laid out, so that the statusline, the views (IDEA-015) and the opening question (IDEA-013) share it? | interview | resolved | 64, 69 | DEC-164 |
| 42 | What does the model pill show for the effort level before the first turn, when the display text of Claude Code does not match (RES-272)? | interview | resolved | — | DEC-151 |
| 43 | Which is the minimum Claude Code version for the statusline and for the Brain plugin, and what does an older version do with the mod (RES-270, RES-278, DEC-131, DEC-134)? | interview | resolved | — | DEC-147 |
| 44 | Which terminals does the setup support in the first version: Ghostty, kitty and iTerm2 (RES-269, RES-274)? | interview | resolved | — | DEC-148 |
| 45 | Which test seams does the spec use for what the mod draws, and which of them run in the checks of this repo (RES-270)? | interview | resolved | — | DEC-155 |
| 46 | Which family name does a built statusline font get: a new name for each build, as today, or one fixed name (RES-269)? | interview | resolved | 66 | DEC-158 |
| 47 | Which center line does the bar get in the font build: the middle of the cell, as today, or the middle of a capital letter, as the icons and the ring (RES-274)? | interview | resolved | — | DEC-154 |
| 48 | For the account data: how often does the mod ask each address, and how long does it wait after a refusal (RES-268, RES-275)? | interview | resolved | 49 | DEC-156 |
| 49 | For the account data: where does the mod get the organization id for the credits address, which entry of the usage answer is the weekly limit of the model, and what does `$.session.authorize()` give with an API key, a gateway, a Team or Enterprise login and under `CLAUDE_CODE_DISABLE_NONESSENTIAL_TRAFFIC`? | research | resolved | — | RES-284 |
| 50 | What do the model pill, the usage pills and the credits pill show when the mod has no account data: no handle, a refusal, or the option off? | interview | resolved | 49 | DEC-157 |
| 51 | Does the statusline support the classic renderer of Claude Code, or fullscreen rendering only (RES-279)? | interview | resolved | 63 | DEC-161 |
| 52 | Test with a throwaway mod, for the spec: what does the `StatusLine` site give while a turn runs, with a task list and with a notice (`maxRows`, `isWorking`, and the rows on the screen)? | task | resolved | — | RES-285 |
| 53 | What does the setup store, so that the options dialog of Claude Code does not open for a person (RES-280)? | interview | resolved | 35 | DEC-153 |
| 54 | Does the mod hide the less used statusline rows of the `/config` menu, and which rows stay (RES-280, DEC-142)? | interview | resolved | 35 | DEC-152 |
| 55 | How and when does the mod send the message of DEC-143: as a note or as a prompt, at which moment, and how often in one conversation? | interview | resolved | 39 | DEC-144 |
| 56 | Which text does the message of DEC-143 have? | interview | resolved | 55 | DEC-146 |
| 57 | Which option turns the message of DEC-143 off, what is its default, and is the message sent for a person with no statusline? | interview | resolved | 39 | DEC-145 |
| 58 | Draft, for row 10: the full list of the statusline options, each with its key, its title, its kind, its values, its default and its decision, from the decision records, RES-278 and the script of today. | task | resolved | 35 | RES-286 |
| 59 | Can Apple Terminal show the statusline with no map: with the statusline font as the one font of a profile, does it draw each pill shape, the bar, the ring and each icon at the correct size and place, and does it show the 24-bit colors? | research | resolved | — | RES-287 |
| 60 | Does the first version support Apple Terminal, the standard terminal of macOS? | interview | resolved | 59 | DEC-160 |
| 61 | How does the setup choose the terminals, and what does it do for a terminal that supports only one font? | interview | resolved | — | DEC-149 |
| 62 | Is the branch name of the repo pill cut before its segment goes, and how short can it get? | interview | resolved | 25 | DEC-150 |
| 63 | Test with a throwaway mod, for row 51: what does the tree at the `StatusLine` site do in the classic renderer, against fullscreen rendering (the cells, the row limit, the rows on the screen, a notification on the row)? | task | resolved | — | RES-289 |
| 64 | For row 41: what do the views (IDEA-015) and the opening question (IDEA-013) already fix for the one hooks module, what does Claude Code require of it, where can the three parts collide, and which layouts fit? | research | resolved | — | RES-288 |
| 65 | Test with a throwaway mod, for DEC-152: can a `config.describe` hook hide the detail rows of `/config` by the value of one option, and do the rows show and hide when a person changes that option while the session runs? | task | resolved | 54 | RES-290 |
| 66 | For row 46: does a terminal that runs (Ghostty, kitty, iTerm2) show a changed font file under the same family name after a config reload, a new window or a restart, and which other ways keep one fixed name; and can the font build put each icon of the Nerd Font into the statusline font at the height of a capital letter, so that a changed icon option needs no new build (time, file size, the code range, what the mod must hold)? | research | resolved | — | RES-291 |
| 67 | What does the statusline do when the open task list of Claude Code cuts its rows in an idle session, and the mod gets no signal for it (RES-285)? | interview | resolved | 52 | DEC-162 |
| 68 | Does the font build put each icon of the Nerd Font into the statusline font, so that a changed icon option needs no new build, and where does the mod get the table of icon names (RES-291)? | interview | resolved | 66 | DEC-159 |
| 69 | For row 41: which file layout do published Claude Code mods use (the docs and their examples, the mods that Anthropic publishes, plugins of other authors with a mod), and is there a common practice for a mod that holds more than one feature? | research | resolved | — | RES-292 |
| 70 | For row 10: what does Peter decide for each of the 10 open points of the draft of the option list (RES-286)? | interview | resolved | 58 | DEC-163 |
| 71 | Do, for row 10: the final list of the statusline options, from the draft of RES-286 with each change of DEC-163, the switch of DEC-152 and the switch of DEC-145, each option with its key, its title, its kind, its values, its default and its decision. | task | resolved | 70 | RES-293 |
| 72 | Is "a segment with no icon and the label `none` does not show" (DEC-163, point 6) a rule for each segment, or only for the fast segment? By default 5 segments have no icon and the label `none`, and the script shows them with their data (RES-293, follow-up 1). | interview | resolved | — | DEC-166 |
| 73 | Where is the spend pill in the hide order of DEC-133 for a narrow row: before the usage pill `7d`, as the agent proposes in DEC-163? | interview | resolved | — | DEC-167 |
| 74 | Which word names one feature of the mod (the statusline, the views, the opening question, the board tool)? "Part" is a piece of a pill (DEC-164, RES-288). | interview | resolved | — | DEC-168 |
| 75 | Does the full font for Apple Terminal get the family name `Brain Mono`, which is the agent's choice in DEC-160? | interview | resolved | — | DEC-169 |
| 76 | When does each test that did not run get its run: before the spec, or as a task of the plan with Peter's approval at that time? The tests: the real model test of the session-end message (DEC-144); the four tests with Peter's login, the test with a Team or Enterprise seat and the test with a Console API key (RES-284); the test with an open permission dialog (RES-285); the tests that Peter starts himself (RES-287, RES-291). | interview | resolved | — | DEC-170 |
| 77 | Do, for the spec (DEC-170): one session with Peter's login and one request to the usage address. Which values do `kind`, `group` and `scope.model.display_name` have, and which keys do `scope` and `scope.model` have, for each entry of `limits`; and does the answer hold a model id that the mod can compare with `$.session.model()` (RES-284, follow-up 1)? | task | resolved | 76 | RES-294 |
| 78 | Which code does each icon copy get in the statusline font: the code of the icon in the Nerd Font, or a code in U+100000 to U+10FFFF (DEC-159); and can an icon option take the code from the Nerd Fonts cheat sheet? | interview | resolved | — | DEC-172 |
| 79 | Which platforms does the statusline setup of the first version support: macOS only, or macOS and Linux? | interview | resolved | — | DEC-173 |
| 80 | Peter's items 1, 6 and 7 of 2026-12-02: is the directory name always cut at a set length with "…", with an option for the length and a switch for the cut? How does this fit the cut of DEC-150, which cuts a name only in a row that is too wide? | interview | resolved | — | DEC-178 |
| 81 | Peter's items 2, 6 and 7: the same for the repo name, the project on its host. | interview | resolved | 80 | DEC-179 |
| 82 | Peter's items 3, 6 and 7: the same for the branch name. | interview | resolved | 80 | DEC-180 |
| 83 | Can a mod get a click and a double click on a part of its tree at the `StatusLine` site, in both renderers and in the supported terminals; and can it open a folder in Finder on macOS and in the file manager on Linux? | research | resolved | — | RES-299 |
| 84 | Peter's item 4: a click on a cut name shows it in full for a short time (5 to 10 seconds), and a second click in that time cuts it again. Which time, and what shows in a row that is too narrow for the full name? | interview | superseded by 91 | 80, 81, 82, 83, 88 | — |
| 85 | Peter's item 5: a double click on the directory name opens the folder in Finder, and it does not change the cut. | interview | superseded by 91 | 83, 88 | — |
| 86 | Peter's item 8: the left group sits at the left edge and the right group at the right edge; in a narrow terminal with one row, the least gap between the two groups is the gap between two pills of one group, so that the two groups look like one row. How does this change DEC-133 and DEC-141? | interview | resolved | — | DEC-181 |
| 87 | Do: add the answers of rows 80 to 86 to SPEC-010 (requirements, choices, success criteria) and to its plan as new tasks, so that the build of SPEC-010 builds them. | task | open | 80, 81, 82, 83, 86, 88, 89, 90, 91, 92 | — |
| 88 | Can a mod give the statusline a keyboard focus: a key combination that focuses the statusline row, the left and right arrows that move the focus from one pill or segment to the next, a visible focus mark in the `StatusLine` tree, Enter that runs an action (show a full name for some seconds, open the menu of RES-299), and Esc that leaves; in both renderers, in the supported terminals, with no interrupt of a running turn and no keys lost to the prompt? | research | resolved | — | RES-301 |
| 89 | Prototype, for rows 91 and 92: a throwaway mod that draws Peter's focus design of 2026-12-02 (Notes) in Ghostty, in both renderers: Ctrl+X S focuses the first focusable pill with a white outline and a small gap around it, Left and Right move the focus between the directory pill and the model pill, a dimmed row of key hints shows under the focused pill, and Enter opens a dialog right above the prompt with a title, a description, a single-select list, a multi-select list and segment controls, with Esc to close and key hints at its bottom. What can a mod draw of it at the `StatusLine` site and above the prompt, and what must change (rows, font shapes)? | prototype | in-progress | 88 | — |
| 90 | For rows 91 and 92: which actions can the mod run from a dialog, with which mods API call: open the folder in Finder or Cursor, copy the path, turn the cut of the directory name on or off for the session or in `settings.json`; set the model, the effort level and fast mode of the session; and does each one apply at once with no interrupt of a running turn? | research | resolved | 88 | RES-302 |
| 91 | Which focus stops, key hints and dialog does the directory pill get (the open and copy actions, the cut switch), and which keys does each hint name? | interview | open | 89, 90 | — |
| 92 | Which key hints and dialog does the model pill get (the model, the effort level, fast mode), and which keys does each hint name? | interview | open | 89, 90 | — |

## Not yet specified
None.

## Out of scope
- Row 23, "Do, for row 17: a throwaway script prints the statusline row in each candidate look for a terminal without the font": removed on 2026-12-01. DEC-131 says that there is no look without the font. Its agent stopped with no result, and its empty record RES-277 was deleted; the number 277 is a gap.
- A look without the font, and a statusline on a host that is not Claude Code (DEC-131).
- A pill for the permission mode (DEC-129).
- Color options and a second layout of the context pill, in the first version (DEC-137).
- A level rule that follows auto-compact (DEC-138).
- A statusline in screen reader mode (DEC-161).
- A rule for the cut by an open task list (DEC-162).
- An option that makes the mod draw over a person's own `statusLine` command (DEC-163).
