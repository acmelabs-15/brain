---
id: RES-280
status: resolved # in-progress | resolved
kind: research
from: IDEA-022#27
date: 2026-12-01
outcome: answered
---
# RES-280: What a person sees with about 50 plugin options

## Question
What do the options dialog and the `/config` menu of Claude Code show for a plugin with about 50 options, can a mod hide rows there, and when does the dialog open for a person who has the plugin?

Settled context: the Brain plugin ships the statusline as a part of its one mod. A person sets the options in `settings.json` under `pluginConfigs["brain@acmelabs"].options`. The plugin declares each option in `userConfig` of `.claude-plugin/plugin.json` (RES-267, RES-278). Two shapes are under consideration for IDEA-022#10: about 50 flat keys, or one free text for each of the 8 pills that the mod reads itself. This record says what a person sees in each shape. It does not choose.

## Answer
Sufficient-answer condition. The answer must give all of these items:

1. With a test plugin of about 50 `userConfig` fields of the three kinds (a pick, a `number`, a free text), each with a default and a title that starts with `Statusline`: what the `/config` menu shows on the screen. The number of rows, their order, if the list scrolls, what the search finds, and where the rows of the plugin are among the rows of Claude Code.
2. What the options dialog shows for that plugin at an install in `/plugin` from a local marketplace, at an enable, and with `/plugin configure <plugin>@<marketplace>`. If it lists all fields, how a person moves in it, and if a person can save with no change. For each of the three entry points: does the dialog open by itself.
3. What a hidden row does, with a `config.describe` hook that sets `isHidden` for most rows: in the `/config` menu, in the options dialog, in `claude plugin configure` (the list form) and in the line `N userConfig options not yet set`. And if a hidden option still takes a value from `settings.json` and from `/config <plugin>.<field>=value`.
4. What an update of an installed plugin does when the new version adds `userConfig` fields: a dialog, a line, or nothing.
5. The same four checks, in short, for the other shape: 8 free `string` fields. Also what a free text with a long default looks like in `/config` and in the dialog.
6. Each limit that the docs, the type file or a run names for the number of `userConfig` fields or the size of the manifest.
7. Contrary evidence and what stays unknown, each marked UNVERIFIED.

All seven items have an answer. The evidence is screen runs on Claude Code 2.1.334 with throwaway plugins, the docs, and the type file of 2.1.334. Each run had a throwaway config folder and a dummy API key. The words pick, free text and list form are the words of RES-278.

The test plugin `sl50` has 57 fields: 28 picks, 6 numbers and 23 free texts. It follows Peter's plan: for each of 8 pills an icon, a title and a switch, for 5 pills a bar switch and a value pick, for 6 parts of a pill a switch and a title, and 11 more options. The test plugin `sl8` has 8 free texts, one for each pill.

The two shapes side by side:

| Point | 57 flat keys | 8 free texts |
| :- | :- | :- |
| Rows in `/config` | 57 rows, after the 43 rows of Claude Code. | 8 rows, at the same place. |
| One row | One short value. Enter on a pick opens a list, and Enter on a number or a free text opens an input (RES-278). | One long text, cut at the end of the row. Enter opens an input that holds the full text on two lines. |
| Search in `/config` | Finds a row by its title, its description, its key and the names in a pick list. | Finds a row by its title, its description and its key. It does not find a word inside the text. |
| Dialog at an install or an enable | Opens by itself with 57 fields. It is taller than a terminal of 50 rows, and the view does not follow the cursor. | Opens by itself with 8 fields. Each input is empty. |
| `Save` with no change | Stores the default of each of the 28 picks. | Stores nothing. |
| Dialog at the next enable | Opens again with the 29 numbers and free texts. | Opens again with the 8 fields, by the same rule. Not run. |
| Hidden rows | `/config` shows only the rows that the mod keeps. The dialog shows all 57. | The same event applies. Not run for this shape. |
| An update that adds a field | Nothing shows. The new option has its default. | A new word inside a text is not a new field. |

### 1. The `/config` menu with 57 options

- The menu has one row for each option: 57 rows, in the order of the manifest. Each label is `<title> · sl50`.
- The rows of the plugin come after all rows of Claude Code. In the test session, Claude Code had 43 rows before them and one row of a built-in plugin after them (`Project instructions · cc-plugin-agents-md`). The full list had 101 rows.
- The list scrolls. A terminal of 50 rows shows 38 rows and the line `↓ 63 more`. The Down key moves one row, and the view follows the cursor. After the last row the cursor goes back to the first row.
- A person who does not search presses Down 44 times to reach the first statusline row.
- The search finds a row by its title, by the plugin name, by a word of its description, by its key, and by a name in the `options` list of a pick. The word `Statusline` gives the rows of the plugin and no row of Claude Code.
- The search does not look inside a free text value. See item 5.
- The label column is as wide as the longest label when the values are short. With `sl50` each label showed in full, also at 100 columns.

### 2. The options dialog with 57 options

When the dialog opens:

| Entry point | Opens by itself | Fields in the dialog |
| :- | :- | :- |
| `/plugin install sl50@res280-market` in a session, then Enter on `Install for you (user scope)` on the `Discover` tab | Yes | All 57. |
| `/plugin enable sl50@res280-market` in a session | Yes, when one option or more is not set | Only the options that are not set: 57 with no stored value, 29 with the picks stored, 7 with each default stored. |
| The same enable, with a stored value for each of the 57 options | No | None. The tab shows `✔ Turned on sl50. Applies when you close this menu.` |
| `/plugin configure sl50@res280-market` | The command opens it | All 57, each time, with the stored values. |
| `claude plugin install` in the shell | No | None. It prints `57 userConfig options not yet set — run /plugin configure sl50@res280-market in Claude Code, or pass --config KEY=VALUE.` |
| The start of a session, with the plugin enabled and options not set | No | None. No line shows. |

What "not set" means:

- An option is set only when `settings.json` holds a value for it. A default does not count (RES-278).
- An empty text never counts as set. A free text with the default `""`, such as the title of a pill that has no title, stays "not set" also when `settings.json` holds `""` for it.
- So the dialog opens at each enable for a person who has not typed a value into each number and each free text. A person who installs one time and never disables the plugin sees the dialog one time.

What the dialog shows:

- One list `Plugin options` under the line `Configure sl50`: the 57 titles in the order of the manifest, then `Save`, then the description of the selected field, then one line of key hints.
- A pick shows its default. The selected pick has two arrows, and Left and Right change it. A number and a free text show an empty input, also when the field has a default. A stored value shows in the input.
- Up and Down move one field. Enter on a field moves to the next field. Down on `Save` stays on `Save`.
- Esc closes the dialog and stores nothing. After an install the session says `✓ Installed sl50. Plugin is now active.` After an enable the tab says `Turned on the plugin, skipped its options.` The mod then has each default.

The dialog is taller than the screen:

- The dialog with 57 fields needs 71 rows. A dialog fits the screen when it has about 14 fields fewer than the terminal has rows.
- In the fullscreen renderer, which Peter uses, a terminal of 50 rows shows the first 40 to 42 fields and a `↓` at the right end of the last row.
- The Down key moves the cursor below the screen, and the view does not follow it. With the cursor on field 46, and then on `Save`, the screen still showed fields 1 to 40 and no cursor.
- PageDown and the mouse wheel move the view. Then `Save` shows.
- In the classic renderer the screen shows the last 43 fields and `Save`. The first 14 fields are above the top of the screen, and PageDown and the mouse wheel do not move the view.

`Save` with no change:

- It works. The session prints `Saved plugin options` and runs `/reload-plugins` by itself.
- It stores the default of each of the 28 picks in `settings.json`. It stores no number and no free text, because their inputs are empty.
- The list form then shows the 28 picks as `set` and the 29 other options as `not set`.
- A stored value wins over a default (RES-267). So a later version of the plugin that changes the default of a pick does not reach this person. That is my reading; no run changed a default.

### 3. Hidden rows

The test plugin `sl50h` has the 57 fields and a `config.describe` hook that hides 54 rows.

| Place | Result |
| :- | :- |
| `/config` menu | 3 rows of the plugin. The search does not find a hidden row. |
| Options dialog, at an enable and with `/plugin configure` | All 57 fields. |
| `claude plugin configure` (the list form) | All 57 options. |
| The line of `claude plugin install` | `57 userConfig options not yet set`. |
| A value in `settings.json` for a hidden option | The mod gets it. A hand edit in a session that runs reloads the mod. |
| `/config sl50h.statuslineBarLength=12` on a hidden row | It works: `Set Statusline bar length to 12`, and the mod reloads. A wrong value gets a refusal that names the title and the values. |

- So a hidden row shortens only the `/config` menu. The dialog at an install or an enable still lists each field.
- The hide needs the mod. With a stored value of the wrong type the mod did not load, and `/config` showed all 57 rows.

### 4. An update that adds options

The test plugin `slupg` has a git source, so Claude Code keeps a copy for each version. Version 0.0.1 has 3 fields. Version 0.0.2 adds 4: a pick, a number, a free text with a default and a free text with no default.

- `claude plugin update` in the shell printed `✔ Plugin "slupg" updated from 0.0.1 to 0.0.2 for scope user. Restart to apply changes.` It printed no line about options.
- `Update now` on the plugin's page of the `Installed` tab printed `✔ Updated slupg.` and ran `/reload-plugins` by itself. No dialog opened.
- The next session started with no dialog and no line. The mod got 7 options, the 4 new ones with their defaults, and `/config` had 7 rows.
- The list form then shows the 4 new options as `not set`. With the 3 old values stored, a later enable opened the dialog with only the 4 new fields.
- A plugin from a local marketplace folder loads from that folder. A new manifest there applies at the next session start with no update step.
- UNVERIFIED: that an automatic update opens no dialog. The docs say that it runs after the first message of a session, and no test session sent a message. The docs name one line for it: `Plugin updated: <name> · Run /reload-plugins to apply`. They name only an install and an enable as the times when the dialog opens.

### 5. The other shape: 8 free texts

The test plugin `sl8` has 8 free texts. The defaults have 21 to 137 characters, for example `show=on icon=◷ title=5h bar=on value=percent warning=75`.

- `/config`: 8 rows after the rows of Claude Code. A row shows the text as its value. A text that is longer than the row ends in `…`: the 137 characters did not fit in 140 columns.
- The long values make the label column narrow for all rows of the menu. Labels of Claude Code were cut too, for example `Continue automatically at usage…`.
- Enter on a row opens an input with the title and the description. The input holds the full text on two lines, with the cursor at its end. A person changes a part of the text and presses Enter. The mod reloads.
- The search finds the rows by `Statusline` and by a word of the description. It did not find `projectTitle`, a word that is only in a default, and it did not find `extra`, a word that is only in a stored value.
- Dialog: it opens by itself at an install in a session, with the 8 titles and 8 empty inputs. It does not show the default. So a person who wants to change one word in the dialog must type the full text.
- A typed text of 137 characters showed in the dialog on two lines.
- `Save` with no change prints `Kept plugin options` and stores nothing. The 8 options stay "not set". By the rule of item 2, the dialog then opens with all 8 at each enable. No run did an enable of `sl8`.
- Hidden rows: not run for this shape. The event is the same for each row.
- Update: a new field behaves as in item 4. A new word inside a text is not a new field. A person with a stored text keeps that text, and the mod must fill the missing word itself. That is my reading; no run did it.

### 6. Limits

- The docs name no limit for the number of `userConfig` fields and none for the size of `plugin.json`. The `Limits` table of the mods reference has no row for options or for `/config` rows.
- The type file names none.
- A run with 300 fields found none. The manifest had 55,787 bytes. It passed `claude plugin validate`, the install printed `300 userConfig options not yet set`, the mod got 300 options, and `/config` had 300 rows for it.
- The limits that the docs do name are the rule for a key and the 1 to 64 characters of a pick label (RES-278).
- The limit that a person meets is the screen: 38 rows of `/config` at a time, and a dialog that fits only when it has about 14 fields fewer than the terminal has rows.

### 7. Contrary evidence and unknowns

- All runs were on Claude Code 2.1.334, in a terminal emulator of 140 by 50, 140 by 90 or 100 by 40. Peter's terminal can have a different size.
- UNVERIFIED: that a later version of Claude Code keeps the dialog's view where it is when the cursor moves below the screen. It looks like a defect, and a release can repair it.
- UNVERIFIED: a browse to the plugin from the list of the `Discover` tab, and the item `Enable plugin` on the plugin's page. The docs say that these open the same dialog. The runs used `/plugin install` and `/plugin enable`, which open the same tab.
- UNVERIFIED: what the Desktop app and the VS Code extension show for 57 options. The docs say that VS Code asks for the options that are not set "as a form" after an install.
- UNVERIFIED: the `/config` menu in the classic renderer. Only the dialog ran there.
- UNVERIFIED: a hide rule that depends on an option, such as one switch that shows all statusline rows. The type file says that the answers are kept until the loaded plugins change or the mod asks for a new answer.
- A hidden row is not safe from the dialog. A person who presses `Save` there stores each pick, the hidden ones too.
- The dialog does not show a default for a number or a free text, so a person cannot learn those defaults there. `/config` shows them.
- The engine rows differ between sessions. The 43 rows of Claude Code are the count of the test session, with a dummy API key.

## Findings
- Capability check: the skill `brain:source-driven-development` loaded through the host's skill tool. I apply its source hierarchy, retrieval safety and citation rules. Source: skill load in this session, checked 2026-12-01.
- Capability check: web read works. `curl` returned HTTP 200 for the `.md` form of each docs page, with a `last-modified` validator. Source: https://code.claude.com/docs/en/plugins/components.md, checked 2026-12-01, last-modified: Tue, 01 Dec 2026 23:51:44 GMT.
- Capability check: local file read works for the type file and for the harness. Source: /Users/peterkloss/Dev/ACMElabs/brain-statusline-scratch/res-inputs/mod/.claude-plugin/types/claude-code/index.d.ts:2549, checked 2026-12-01.
- Capability check: `brain sdd-cache` does not exist in Brain 0.13.0 (`unknown command: sdd-cache`). Each web finding carries the `last-modified` header in its place. Source: `bun .../brain/0.13.0/scripts/brain.ts sdd-cache lookup <url>`, checked 2026-12-01.
- Method: four throwaway plugins in a local marketplace `res280-market`, each with a mod that prints the number of options it gets. `sl50` has 57 `userConfig` fields: 28 picks, 6 numbers and 23 free texts, each with a default and a title that starts with `Statusline`. `sl50h` has the same fields and a `config.describe` hook that hides 54 rows. `sl8` has 8 free texts with defaults of 21 to 137 characters. `slup` has 3 fields in version 0.0.1 and 7 in 0.0.2. Each plugin passed `claude plugin validate`. Each run had a throwaway `CLAUDE_CONFIG_DIR` and a dummy `ANTHROPIC_API_KEY`. The screen runs use the pseudo-terminal method of RES-270. Source: local test on Claude Code 2.1.334, files in /private/tmp/claude-501/-Users-peterkloss-Dev-ACMElabs-brain/2ac43589-2754-425f-b09a-0e90d79651bd/scratchpad/res280/, checked 2026-12-01.
- Install from the shell: `claude plugin install sl50@res280-market` printed `57 userConfig options not yet set — run /plugin configure sl50@res280-market in Claude Code, or pass --config KEY=VALUE.` The same command for `sl50h` printed the same line with 57, and for `sl8` with 8. Source: local test on Claude Code 2.1.334, checked 2026-12-01.
- `claude plugin configure sl50h@res280-market` (the list form) printed 57 lines, one for each option, each `(optional, not set)`. The `config.describe` hook of `sl50h` did not shorten the list. Source: local test on Claude Code 2.1.334, checked 2026-12-01.
- Screen run a1 (start of a session with the four plugins enabled and no stored option, fullscreen renderer, 140 by 50): the screen showed no dialog and no line about options. Source: local test on Claude Code 2.1.334, checked 2026-12-01.
- Screen run b1 (`/config`, fullscreen renderer, 140 by 50, only `sl50` installed): the menu showed 38 rows and the line `↓ 63 more`. The list has 101 rows: 43 rows of Claude Code, then the 57 rows of `sl50` in the order of the manifest, then one row `Project instructions · cc-plugin-agents-md` of a built-in plugin. The first plugin row is row 44. The Down key moves one row and the view follows it. After the last row the cursor goes back to the first row. Each label of `sl50` showed in full. Source: local test on Claude Code 2.1.334, runs b1 and b3, checked 2026-12-01.
- Screen run b2 (the search of `/config`): `sl50` found the 57 rows. `pill`, a word that is only in the descriptions, found 50 rows. `reset` and `none`, which are only names in the `options` list of a pick, found the 4 and the 5 rows with that name in the list. `statuslineContextBar`, a key, found the one row `Statusline context bar · sl50`. `context` found 2 rows of Claude Code and 11 rows of `sl50`. `bar` found `Terminal progress bar` and 11 rows of `sl50`. Source: local test on Claude Code 2.1.334, runs b2 and b3, checked 2026-12-01.
- Screen run u4 (the search of `/config` for a key that differs from its title): `statuslineToken` found the one row `Statusline note · slupg`. Source: local test on Claude Code 2.1.334, checked 2026-12-01.
- Screen run b8 (`/config`, 100 by 40, the search `Statusline`): the menu showed 29 rows of `sl50` and `↓ 28 more`, each label in full and no row of Claude Code. Source: local test on Claude Code 2.1.334, checked 2026-12-01.
- Screen run b5 (`/plugin configure sl50@res280-market`, 140 by 90): the dialog is one list `Plugin options` under the line `Configure sl50`. It has the 57 titles in the order of the manifest, then `Save`, then the description of the selected field, then the hint `↑/↓ to move · ←/→ to change · Enter to continue · Esc to cancel`. The dialog takes 71 rows of the screen. A pick shows its default. A number and a free text show an empty input, with or without a default. Up and Down move one field. Enter on a field moves to the next field. Down on `Save` does not go back to the first field. Source: local test on Claude Code 2.1.334, checked 2026-12-01.
- Screen run b7 (the same dialog, fullscreen renderer, 140 by 50): the screen showed the first 40 fields and a `↓` at the right end of the last row. The Down key moved the cursor, but the view did not follow it: with the cursor on field 46 and then on `Save`, the screen still showed fields 1 to 40 and no cursor. PageDown and the mouse wheel moved the view, and `Save` came into view. Esc closed the dialog with the line `Kept plugin options`. Source: local test on Claude Code 2.1.334, checked 2026-12-01.
- Screen run c2 (the same dialog, classic renderer `"tui": "default"`, 140 by 50): the screen showed the last 43 fields, `Save`, the description and the hint. The first 14 fields were above the top of the screen, and the cursor on one of them was not on the screen. PageDown and the mouse wheel did not move the view. Source: local test on Claude Code 2.1.334, checked 2026-12-01.
- The `tui` setting is not set by default, and Claude Code then picks the renderer. The value `"default"` is the classic renderer. A test session with no `tui` key had the fullscreen renderer. Source: https://code.claude.com/docs/en/settings-reference.md#tui, checked 2026-12-01, last-modified: Wed, 02 Dec 2026 00:44:55 GMT; run c1.
- Screen run b6 (Enter on `Save` with no change): the session printed `Saved plugin options` and then ran `/reload-plugins` by itself (`Reloaded: 1 plugin · ...`). The user settings file then held `pluginConfigs["sl50@res280-market"].options` with the 28 picks, each with its default. It held no number and no free text. After that, `claude plugin configure sl50@res280-market` listed each pick as `set` and each other option as `not set`. Source: local test on Claude Code 2.1.334, checked 2026-12-01.
- Screen run d1 (an install inside a session, fresh config folder with the marketplace added): `/plugin install sl50@res280-market` opened the details of the plugin on the `Discover` tab, with the choices `Install for you (user scope)`, two more scopes and `Not now`. Enter on the first choice installed the plugin, and the dialog `Configure sl50` opened by itself with all 57 fields. At 140 by 50 the screen showed the first 42 fields. Source: local test on Claude Code 2.1.334, checked 2026-12-01.
- Screen run d2 (Esc in that dialog): the session printed `✓ Installed sl50. Plugin is now active.` The user settings file held no `pluginConfigs`. The mod's command printed `SL50 options=57 rows=57`, so the mod had each default. Source: local test on Claude Code 2.1.334, checked 2026-12-01.
- Screen run e1 (an enable inside a session, after `claude plugin disable`, no stored option): `/plugin enable sl50@res280-market` opened the dialog `Configure sl50` by itself with all 57 fields. Esc gave the line `Turned on the plugin, skipped its options. Applies when you close this menu.` on the `Installed` tab. A second Esc closed the menu, and Claude Code ran `/reload-plugins` by itself. Source: local test on Claude Code 2.1.334, checked 2026-12-01.
- Screen run e2 (the same enable, with the 28 picks stored): the dialog opened by itself with 29 fields, the 6 numbers and the 23 free texts. It did not list a pick. The dialog fit the screen of 50 rows. Source: local test on Claude Code 2.1.334, checked 2026-12-01.
- Screen run e4 (the same enable, with a value stored for each of the 57 options): no dialog opened. The `Installed` tab showed the line `✔ Turned on sl50. Applies when you close this menu`. Source: local test on Claude Code 2.1.334, checked 2026-12-01.
- An empty text never counts as set. `claude plugin configure --values-stdin` with each default stored 50 values and left the 7 free texts with the default `""` as `not set`. A hand edit that stored `"statuslineFolderTitle": ""` left that option `not set` too. Screen run e3: an enable then opened the dialog with those 7 fields. Source: local test on Claude Code 2.1.334, checked 2026-12-01.
- Screen run e5 (`/plugin configure sl50@res280-market`, with 50 stored values): the dialog listed all 57 fields. A stored number and a stored free text showed their value in the input. Source: local test on Claude Code 2.1.334, checked 2026-12-01.
- Screen run h1 (`sl50h`, a `config.describe` hook that answers `next({ ...e, isHidden: true })` for 54 of its rows): the search `sl50h` in `/config` found 3 rows: `Statusline · sl50h`, `Statusline account data · sl50h` and `Statusline pull request · sl50h`. The mod's command printed `SL50H options=57 rows=3`: the mod got 57 options, and `$.config.list()` gave 3 rows. Source: local test on Claude Code 2.1.334, checked 2026-12-01.
- Screen run h2 (`/config <plugin>.<field>=value` on a hidden row): `/config sl50h.statuslineBarLength=12` printed `Set Statusline bar length to 12`, and the session printed `sl50h: options changed — reloaded (3 hooks: session.start, command.run, config.describe)`. A hidden pick and a hidden free text took a value in the same way. The mod's command then printed the three new values, and the user settings file held them. A wrong value for the pick gave `Statusline folder takes one of: on, off.` A wrong value for the number gave `Statusline bar length doesn't accept "99". It takes a number between 4 and 20.` The two rows kept their values. Source: local test on Claude Code 2.1.334, checked 2026-12-01.
- Screen run h3 (a hand edit of the user settings file for two hidden options while the session ran): the session printed the `options changed — reloaded` line, and the mod's command printed the two new values. `/plugin configure sl50h@res280-market` then listed all 57 fields, the hidden ones too, with the stored values. Source: local test on Claude Code 2.1.334, checked 2026-12-01.
- Screen run h4 (an enable of `sl50h` inside a session, no stored option): the dialog opened by itself with all 57 fields. Source: local test on Claude Code 2.1.334, checked 2026-12-01.
- Screen run h6 (`sl50h` with the stored value `"x"` for a `number` field): the debug log said `sl50h: hooks module did not load: options do not fit plugin.json userConfig: Statusline bar length must be a number (...)`. The search `sl50h` in `/config` then found all 57 rows. Source: local test on Claude Code 2.1.334, checked 2026-12-01.
- Screen run f1 (`/config`, 140 by 50, only `sl8` installed): the 8 rows came after the rows of Claude Code, each with its default text as the value. The label column was 32 cells wide for all rows, and longer labels of Claude Code ended in `…`, such as `Continue automatically at usage…` and `Switch models when a message is…`. The value of 137 characters ended in `…`. Source: local test on Claude Code 2.1.334, runs f1 and f2, checked 2026-12-01.
- Screen run f2 (Enter on the row `Statusline context · sl8`): a page opened with the title, the line `One text of key=value pairs for the context pill. · sl8`, an input that held the full default on two lines, and `Save`. Typed characters went to the end of the text. Enter stored the full text in the user settings file, and the session printed `sl8: options changed — reloaded (2 hooks: session.start, command.run)`. Source: local test on Claude Code 2.1.334, checked 2026-12-01.
- Screen run f5 (the search of `/config` with `sl8`): `projectTitle`, a word that is only in a default, gave `No settings match "projectTitle"`. `extra`, a word that is only in a stored value, gave no match too. `key=value`, a word of the descriptions, found the 8 rows. Source: local test on Claude Code 2.1.334, checked 2026-12-01.
- Screen run f3 (an install of `sl8` inside a session): the dialog `Configure sl8` opened by itself with the 8 titles, 8 empty inputs and `Save`. A typed text of 137 characters showed on two lines. Enter on `Save` printed `✓ Installed and configured sl8. Plugin is now active.` and stored the one typed text. The list form then showed 7 options as `not set`. Source: local test on Claude Code 2.1.334, checked 2026-12-01.
- Screen run f4 (`/plugin configure sl8@res280-market`, Enter on `Save` with no change): the session printed `Kept plugin options`, and the user settings file held no `pluginConfigs`. Source: local test on Claude Code 2.1.334, checked 2026-12-01.
- Method of the update runs: a plugin `slupg` in a throwaway git repo, named in a second local marketplace by `{ "source": "url", "url": "file://..." }`. Claude Code copied version 0.0.1 into `plugins/cache/res280-gitmarket/slupg/0.0.1` of each config folder. A second commit then held version 0.0.2 with 4 more fields. Each version passed `claude plugin validate`. Source: local test on Claude Code 2.1.334, checked 2026-12-01.
- Update from the shell: `claude plugin update slupg@res280-gitmarket` printed `Checking for updates for plugin "slupg@res280-gitmarket"…` and `✔ Plugin "slupg" updated from 0.0.1 to 0.0.2 for scope user. Restart to apply changes.` It printed no line about options. The list form then showed 7 options, each `not set`. Source: local test on Claude Code 2.1.334, checked 2026-12-01.
- Screen run u4 (the next session after that update): the screen showed no dialog and no line about options. The mod's command printed `SLUPG options=7 rows=7` with the defaults of the 4 new options: `"statuslineFolder":"on"`, `"statuslineFolderTitle":"dir"`, `"statuslineUsageWarning":75` and `"statuslineToken":""`. The search `slupg` in `/config` found 7 rows. Source: local test on Claude Code 2.1.334, checked 2026-12-01.
- Screen run u5 (an update inside a session): the plugin's page on the `Installed` tab showed `Version: 0.0.1` and the items `Disable plugin`, `Add to favorites`, `Mark for update`, `Update now`, `Uninstall`, `Configure options`, `Usage` and `Back to plugin list`. Enter on `Update now` closed the menu. The session printed `✔ Updated slupg.` and ran `/reload-plugins` by itself. No dialog opened. Source: local test on Claude Code 2.1.334, checked 2026-12-01.
- Update with stored values: with a stored value for each of the 3 old options, the list form after the update showed the 3 as `set` and the 4 new options as `not set`. Screen run u6: after a disable, `/plugin enable slupg@res280-gitmarket` opened the dialog by itself with only the 4 new fields. Source: local test on Claude Code 2.1.334, checked 2026-12-01.
- A plugin with a relative path in a marketplace that was added from a local path "loads in place from its path inside the marketplace folder. Your edits to the source directory take effect at the next session start or `/reload-plugins`". Screen run u1 showed it: a new manifest in the folder gave 7 options at the next session start. Source: https://code.claude.com/docs/en/plugins/loading.md#in-place-and-copied-plugins, checked 2026-12-01, last-modified: Tue, 01 Dec 2026 23:55:28 GMT.
- An automatic update runs in an interactive session "after you send your first message", after "a random delay of up to ten minutes". Its line is `Plugin updated: <name> · Run /reload-plugins to apply`. It is off by default for each marketplace that is not one of Anthropic's. Source: https://code.claude.com/docs/en/plugins/loading.md#when-auto-update-runs and https://code.claude.com/docs/en/plugins/install.md#keep-plugins-updated, checked 2026-12-01, last-modified: Tue, 01 Dec 2026 23:55:28 GMT and Tue, 01 Dec 2026 23:50:29 GMT.
- The dialog "opens for any option that isn't set yet" when the person installs the plugin in `/plugin`, runs `/plugin install <plugin>@<marketplace>` inside a session, or enables the plugin from the `Installed` tab. "To open the same dialog at any time, the user runs `/plugin configure <plugin>@<marketplace>`." The section names no update. Source: https://code.claude.com/docs/en/plugins/components.md#when-the-configuration-dialog-appears, checked 2026-12-01, last-modified: Tue, 01 Dec 2026 23:51:44 GMT.
- The docs say of VS Code: "The VS Code extension's Manage plugins dialog asks for unset options as a form after an install, and a gear icon on the plugin's row opens the form again with every option". Source: https://code.claude.com/docs/en/plugins/components.md#when-the-configuration-dialog-appears, checked 2026-12-01.
- `/plugin install <plugin>` "Opens the plugin's details in the **Discover** tab". `/plugin enable <plugin>` "Opens the **Installed** tab at the plugin and enables it". Source: https://code.claude.com/docs/en/plugins/cli-reference.md (the table of `/plugin` commands), checked 2026-12-01, last-modified: Tue, 01 Dec 2026 23:55:28 GMT.
- The install line of the shell is `N userConfig options not yet set — run /plugin configure <plugin>@<marketplace> in Claude Code, or pass --config KEY=VALUE.` The docs add: "When every option is set, the install output carries no `not yet set` line". Source: https://code.claude.com/docs/en/plugins/troubleshooting.md#the-userconfig-dialog-never-appears, checked 2026-12-01, last-modified: Tue, 01 Dec 2026 23:55:28 GMT.
- "Each option of each enabled plugin also appears as a row in the `/config` panel, except `sensitive` options and `multiple` lists." The section names no limit for the number of options and none for the size of the manifest. Source: https://code.claude.com/docs/en/plugins/manifest-reference.md#user-configuration, checked 2026-12-01, last-modified: Tue, 01 Dec 2026 23:50:29 GMT.
- The `Limits` table of the mods reference has no row for `userConfig`, for options or for `/config` rows. Source: https://code.claude.com/docs/en/plugins/mods/reference.md#limits, checked 2026-12-01, last-modified: Tue, 01 Dec 2026 23:55:28 GMT.
- The input of `config.describe` has `key`, `label`, `description`, `isHidden` and `provider`. Of `isHidden` the type file says: "Whether the menu leaves the row out; a hidden row still answers `$.config.set` and `/config key=value`". Source: /Users/peterkloss/Dev/ACMElabs/brain-statusline-scratch/res-inputs/mod/.claude-plugin/types/claude-code/index.d.ts:2548-2582, checked 2026-12-01.
- `config.describe` "Fires once per `/config` row, when the menu lists it and for `$.config.list`". "the answers are cached until `$.ui.invalidate("config.describe")` or the loaded plugins change. A hook that fails passes the row through." The type file names the menu and `$.config.list` there, and not the options dialog. Source: same file, lines 6224-6235, checked 2026-12-01.
- `$.config.list()` returns the rows "the `/config` menu would draw now, in its order", with "a hidden row left out". The type file names no limit for the number of rows or of `userConfig` fields. Source: same file, lines 2619-2623 and 4299-4314, and `grep -n -i userConfig` on the file, checked 2026-12-01.
- Run with 300 fields (plugin `sl300`: 100 picks, 100 numbers, 100 free texts, a manifest of 55,787 bytes): `claude plugin validate` passed. `claude plugin install` printed `300 userConfig options not yet set`. The list form had 300 lines. In a session the mod's command printed `SL300 options=300 rows=300`, and the search `sl300` in `/config` showed 39 rows and `↓ 261 more`. Source: local test on Claude Code 2.1.334, checked 2026-12-01.

## Follow-ups
- Note of the main session, 2026-12-01: RES-289 found the classic renderer at the first start of a new config folder. That differs from the finding above that a session with no `tui` key had the fullscreen renderer. DEC-161 uses the finding of RES-289.
- Is the view of the options dialog, which does not follow the cursor below the screen, a known defect of Claude Code, and does a later version repair it? A report to Anthropic is possible.
- Can the mod show the hidden statusline rows on request, with one option that the `config.describe` hook reads? No run did this.
- What do the Desktop app and the VS Code extension show for the options of the Brain plugin? No run used them.
- The setup of DEC-130 can write a value for each option through `claude plugin configure --values-stdin`. Then no dialog opens at an enable. It cannot do so for a free text with an empty value. Does the spec want that?
- Side effect: the first five `claude plugin validate` calls ran with no throwaway config folder, so they ran with Peter's default config folder. They are shell commands that read the test folders. No session started on Peter's login.
- Side effect: each test session asked for remote managed settings with the dummy key and showed `Remote managed settings failed to load (authentication rejected (401))`. The `/plugin` menu can also load the public plugin list from the network. No session sent a prompt to the model, and no sign-in page opened.
- Side effect: all test files stay in the session scratchpad, in the folder `res280`, with a throwaway git repo in `res280/gitsrc/slupg`. I changed no file under `~/.claude`, `~/.config` or `~/Library/Fonts`, and no file in `~/Dev/ACMElabs/brain-statusline-scratch/`.

## Next action
None.
