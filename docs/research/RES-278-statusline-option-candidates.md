---
id: RES-278
status: resolved # in-progress | resolved
kind: research
from: IDEA-022#24
date: 2026-12-01
outcome: answered
---
# RES-278: Candidate options for the statusline

## Question
Which values of Peter's statusline can a person want to change, which options do the decisions on record already need, and which `userConfig` kind and default fits each so that a wrong value does not stop the mod?

Settled context: the Brain plugin ships the statusline as a part of its one mod, and the mod draws all pills itself (DEC-123). A person sets the options in `settings.json` under `pluginConfigs["brain@acmelabs"].options`. The plugin declares each option in `userConfig` of `.claude-plugin/plugin.json` (RES-267). This record gives the candidate list for IDEA-022#10. It does not choose.

A correction came during the work. Peter decided IDEA-022#17 (DEC-131, Peter on 2026-12-01): the statusline has no look without the statusline font, and it is off until a setup step enables it. So the list has no option for a look, and it has one option that enables the statusline, with the default `off`.

## Answer
Sufficient-answer condition. The answer must give all of these items:

1. One table of each value in `~/.claude/statusline.ts` and `~/.claude/statusline-credits.mjs` that changes the look or the behavior, with its value of today and its place.
2. The options that the decisions DEC-123 to DEC-130 need, each with its decision.
3. For each candidate option: a key, the `userConfig` type, a default that equals the behavior of today, the result of a wrong stored value, and whether a `string` with a fixed `options` list can hold it.
4. The 13 `userConfig` fields of Flightdeck 0.6.1 and how its parser guards each value.
5. The limits of the mechanism: the rule for a key name, what `/config` and the options dialog show for each field kind, grouping or a prefix, the minimum Claude Code version for each field kind, and the value of a `number` or `boolean` field with no default.
6. Contrary evidence and what stays unknown.

All six items have an answer, and the list follows DEC-131. The sources are the two scripts, the decisions, the docs, the type file of Claude Code 2.1.334, the Flightdeck mod, and local runs on Claude Code 2.1.334. Each run had a throwaway config folder and a dummy API key.

The record uses these words for the field kinds:

- A pick: a `string` field with a fixed `options` list.
- A free text: a `string` field with no `options` list.
- A list: a `string` field with `multiple`.

Three results matter most for IDEA-022#10:

- Only a pick fails soft. Each wrong value in a pick gives the default: a text outside the list, an empty text, a boolean, a number or a list. Each other kind stops the full Brain mod on a value of the wrong type.
- A `number` or `boolean` field with no default and no stored value arrives as an empty text, not as a number or a boolean. So each option needs a `default`.
- Each declared option is one row in `/config` and one field in the options dialog, for each person with the Brain plugin. `userConfig` has no groups. A shared start of the key and of the title is the only way to keep the statusline options together.

### 1. The values of the two scripts

`ts` is `~/.claude/statusline.ts` and `mjs` is `~/.claude/statusline-credits.mjs`. The last column points to item 3, or says why the value is no candidate.

Environment variables and the settings entry:

| Value | Today | Place | Candidate |
| :- | :- | :- | :- |
| `STATUSLINE_CTX_STYLE` | Not set, so the context pill has the layout `zones`. `split` gives two bars. | ts:762 | B1 |
| `STATUSLINE_COLUMNS` | Not set. It forces a width for a test. | ts:485 | No: the site gives the width |
| `COLUMNS` | Claude Code sets it to the terminal width. | ts:486 | No: the site gives the width |
| `STATUSLINE_CREDITS` | Not set. It holds account data as JSON for a preview, and it stops the job. | ts:87, ts:107 | No: a test tool |
| `STATUSLINE_CREDITS_DEBUG` | Not set. `1` prints the answers of the two addresses and writes no file. | mjs:50 | No: a test tool |
| `statusLine.refreshInterval` | 1 second, in `~/.claude/settings.json`. | settings | B10 |

The account data:

| Value | Today | Place | Candidate |
| :- | :- | :- | :- |
| Start of the job | At most one time in 60 seconds. Each run asks the credits address. | ts:63 | No: the mod has no job (DEC-125) |
| Request to the usage address | At most one time in 30 minutes. | mjs:53 | B14 |
| Wait after a refusal | 60 minutes. A new login token ends the wait. | mjs:54, mjs:138-140 | B14 |
| Request timeout | 10 seconds. | mjs:96 | No |
| Oldest account data that shows | 60 minutes. | ts:64 | No |
| Oldest usage limits that show | 9 hours. | ts:68 | No |
| Credits pill shows | Only when extra usage is not off for the account. | ts:699-701 | B9 |

The pills and their order:

| Value | Today | Place | Candidate |
| :- | :- | :- | :- |
| Pills on the left | Folder pill, repo pill, model pill. | ts:531-561 | B9 |
| Pills on the right | Context pill, usage pill `5h`, usage pill `7d`, a pill `spend` for the spend limit of a gateway, credits pill. | ts:645-649, ts:807 | B9 |
| Parts of the repo pill | The project, then the branch. One icon for each of 9 states of the working tree. | ts:321-331, ts:541-543 | No: DEC-122 fixes the icon |
| Parts of the model pill | A ring or an icon, the model name, the effort level, the word `fast`. | ts:554-561 | No |
| Text beside the pills | The vim mode, then the pull request number. A narrow terminal drops the number first. | ts:818-862, ts:877 | A4. Vim mode is out (DEC-127) |
| Names of the main branch | The default branch of `origin`, `main` and `master`. | ts:227 | B16 |
| A GitHub project | The host name holds `github`. | ts:248, ts:253 | No |

The levels:

| Value | Today | Place | Candidate |
| :- | :- | :- | :- |
| Usage pill | Warning from 75%. Never critical. | ts:633, ts:658 | B6 |
| Credits pill | Warning from 75% and critical from 90% of the money that the account can spend. | ts:696-697 | B7, B8 |
| Context pill, tokens | Warning from 200,000 and critical from 400,000. | ts:763-764 | B2, B3 |
| Context pill, share of the window | Warning from 70% and critical from 90%. | ts:765-766 | B4, B5 |
| Ring of the model pill | Always the colors of the level good. | ts:559 | No |

Sizes and rows:

| Value | Today | Place | Candidate |
| :- | :- | :- | :- |
| Length of a bar | 10 cells. | ts:568 | B13 |
| Steps of a ring | 20. The statusline font has one shape for each step. | ts:504 | No: the font fixes it |
| Space between two pills | 2 cells. | ts:527, ts:562, ts:808 | No |
| Least space between the left and the right pills | 2 cells. With less space, the right pills go to a second row. | ts:868-869 | No |
| Empty row under each pill row | One row. | ts:892-900 | B12 |
| Width with no data | 120 columns. Then less 4, and at least 20. | ts:488-491 | No: the site gives the width |
| Age of the saved width | 30 seconds. | ts:402 | No: the site gives the width |

Colors, labels and number forms:

| Value | Today | Place | Candidate |
| :- | :- | :- | :- |
| Pill color at the level good | Pink `255;107;128`. Text `255;232;238`. Bar track `194;81;97`. | ts:290-298 | B11 |
| Pill color at the level warning | Amber `196;136;28`. Bar track `149;103;21`. | ts:348 | B11 |
| Pill color at the level critical | Red `201;52;63`. Bar track `153;40;48`. | ts:350 | B11 |
| Colors of the pull request number | Green, amber and red for the review state, else dim. | ts:294, ts:356-358, ts:848-851 | No: no review state (DEC-127) |
| Labels | `5h`, `7d`, `spend`, `ctx`, `credits`, `fast`, `total`, `auto`, `of`. | ts:561, ts:646-648, ts:723-724, ts:732, ts:780, ts:787 | B17 |
| Model name with no data | `Claude`. | ts:49 | No |
| Money | Whole US dollars with `$`. | ts:693 | No |
| Tokens | `k` and `M`. | ts:772-773 | No |
| Percentage | A whole number in 3 cells. | ts:573 | No |
| Time to a reset | `2d 3h`, `3h 5m` or `5m`. | ts:634-644 | No |
| Shapes | The code points of the caps, the dividers, the bar pieces, the ring and the icons. | ts:270-286, ts:307-319, ts:378-379, ts:505-506 | No: the statusline font is a condition (DEC-131) |

### 2. Options that the decisions need

| Decision | Option | How firm |
| :- | :- | :- |
| DEC-131 | An option that enables the statusline, with the default off. | Needed. The decision says: "an option of the plugin holds this state, and the setup turns it on". |
| DEC-125 | A switch that turns the account data off. | Needed. The decision says: "An option can turn it off." |
| DEC-128 | A switch that makes the mod draw over a person's own `statusLine` command. | Possible. The decision gives the spec two ways: this option, or a move of the entry. DEC-131 changes one rule: with no command, the mod draws only when the statusline is enabled. |
| DEC-127 | The pull request number is on a slow timer. | The decision needs a timer value in the spec. It names no option. Each read is a network call, which is a reason for an off switch. |
| DEC-125 | The request rate and the wait after a refusal. | The spec sets them. No decision asks for an option. |
| DEC-123 | A timer in the mod takes the place of `refreshInterval`. | The spec sets it. No decision asks for an option. |
| DEC-129 | None. | The decision rejects the permission mode pill, also as an option. |
| DEC-126 | None. | The first version holds all pills. A choice of pills is not needed. |
| DEC-122 | None. | The worktree icon is fixed. |
| DEC-124 | None. | DEC-131 rejects a look without the statusline font, so no option names a look. |
| DEC-130 | None. | The setup writes the option of DEC-131, and the option of DEC-128 if the spec takes it. See item 5. |

### 3. Candidate options

Each candidate has a pick form. In the pick form a wrong stored value gives the default, and the mod loads. In the other form a value of the wrong type stops the full Brain mod. The steps of a pick list are examples, not a proposal. Each default equals the behavior of today, with one exception: DEC-131 sets the default of A1 to `off`.

A. From the decisions:

| # | Proposed key | What it sets | Pick form: list, default | Other form |
| :- | :- | :- | :- | :- |
| A1 | `statusline` | The statusline is enabled (DEC-131). `off`: the mod draws nothing. `on`: the mod draws the pills. | `off`, `on`. Default `off`. | `boolean`, default `false`. |
| A2 | `statuslineOverCommand` | The mod also draws when a person's own `statusLine` command is set (DEC-128). | `off`, `on`. Default `off`. Or a third value of A1: `off`, `on`, `over`. | `boolean`, default `false`. |
| A3 | `statuslineAccountData` | The mod gets the account data (DEC-125). | `on`, `off`. Default `on`. | `boolean`, default `true`. |
| A4 | `statuslinePullRequest` | The pull request number shows (DEC-127). | `on`, `off`. Default `on`. | `boolean`, default `true`. |

B. From the values of the scripts:

| # | Proposed key | What it sets | Pick form: list, default | Other form |
| :- | :- | :- | :- | :- |
| B1 | `statuslineContextStyle` | The layout of the context pill. | `zones`, `split`. Default `zones`. | None. |
| B2 | `statuslineContextWarning` | Tokens from which the context pill has the level warning. | `100k`, `150k`, `200k`, `300k`. Default `200k`. | `number`, default `200000`. |
| B3 | `statuslineContextCritical` | Tokens from which it has the level critical. | `300k`, `400k`, `600k`, `800k`. Default `400k`. | `number`, default `400000`. |
| B4 | `statuslineWindowWarning` | Share of the context window for the level warning. | `60`, `70`, `80`. Default `70`. | `number`, default `70`. |
| B5 | `statuslineWindowCritical` | Share of the context window for the level critical. | `85`, `90`, `95`. Default `90`. | `number`, default `90`. |
| B6 | `statuslineUsageWarning` | Percentage from which a usage pill has the level warning. | `50`, `75`, `90`. Default `75`. | `number`, default `75`. |
| B7 | `statuslineCreditsWarning` | Percentage of the money for the level warning. | `50`, `75`, `90`. Default `75`. | `number`, default `75`. |
| B8 | `statuslineCreditsCritical` | Percentage of the money for the level critical. | `80`, `90`, `95`. Default `90`. | `number`, default `90`. |
| B9 | `statuslinePills` | Which pills show, and their order. | One pick `on`/`off` for each pill, default `on`. This form has no order. | A free text with a comma list, as Flightdeck's `panels`. Default: all pills in the order of today. |
| B10 | `statuslineRefresh` | Seconds between two repaints on the timer. | `1`, `2`, `5`, `10`, `30`. Default `1`. | `number`, default `1`. |
| B11 | `statuslinePalette` | The colors of the pills. | `pink` and more names. Default `pink`. | One free text for each color. |
| B12 | `statuslineSpacerRow` | The empty row under each pill row. | `on`, `off`. Default `on`. | `boolean`, default `true`. |
| B13 | `statuslineBarLength` | The length of a bar in cells. | `6`, `8`, `10`, `12`. Default `10`. | `number`, default `10`. |
| B14 | `statuslineUsageRequestMinutes` | Minutes between two requests to the usage address. | `30`, `60`, `120`. Default `30`. | `number`, default `30`, `min` `30`. |
| B15 | `statuslinePullRequestMinutes` | Minutes between two reads of the pull request number. | A short list. The script has no value for it: the spec sets the default (DEC-127). | `number`. |
| B16 | `statuslineMainBranches` | The branch names that count as the main branch. | None. | A free text, default `main,master`. |
| B17 | One key for each label | The text of a label, such as `ctx`. | None. | A free text. |

Notes on the candidates:

- A1: the mods API has no call that gives the font of the terminal. So the mod cannot check the condition of DEC-131 itself, and the option holds the result of the setup.
- A1: a wrong value in the pick form gives `off`. The statusline is then not there, the mod loads, and one line in the session names the option. In the `boolean` form a wrong value stops the full Brain mod at the next start.
- A2: if the setup turns A1 on only after the person agrees to the switch, the value `on` of A1 can also mean "over a command". A2 is then not necessary. That is my reading; DEC-128 leaves the way to the spec.
- A3: the default `on` applies only while the statusline is enabled. DEC-131 says that the mod does not ask for the account data while the statusline is off.
- B2 to B8: two keys make a pair, and the warning value must be below the critical value. `min` and `max` cannot say that. The mod must guard it, or one pick holds the pair.
- B9: in the free text form, the mod's own parser drops a wrong name. A number or a list in the place of the text stops the mod.
- B10: the mod learns of most changes through an event (RES-272), so the spec can find that this value needs no option.
- B14: a faster rate causes refusals, and a refusal also stops `/usage` of Claude Code for a while (DEC-125). A candidate list must have no step below 30.
- B16 and B17: a free text has no pick form. I found no evidence that a person wants to change these values. That is my reading.

The result of a wrong stored value, for each field kind:

| Field kind | Wrong stored value | Result | Evidence |
| :- | :- | :- | :- |
| Pick | A text outside the list, an empty text, a boolean, a number, a list | The default applies. The mod loads. The session shows one line that names the option. | Kit run 1; load run B; screen run 4 |
| `boolean` | `"on"`, `"true"`, `1` | The full mod does not load. | Kit runs 1 and 2; screen run 5 |
| `number` | A text; a number outside `min` and `max` | The full mod does not load. `2.5` passes. | Kit runs 1 and 2 |
| `number` with no `min` and `max` | Each number passes. | The mod loads. The mod's own code must limit the value. | Flightdeck, item 4 |
| Free text | A number, a list | The full mod does not load. An empty text passes as an empty text. | Kit runs 1 and 2; load run C |
| List | A plain text | The mod loads and gets a text, not a list. | Kit run 2 |
| Each kind | A key that `userConfig` does not declare | The value passes to the mod unchanged. | Kit run 1; RES-267 |

A wrong value has one source: a hand edit of `settings.json`, a `--settings` file or managed settings. The `/config` menu, the options dialog and `claude plugin configure` each refuse a wrong value (screen run 2; configure run).

### 4. How Flightdeck 0.6.1 does it

Flightdeck declares 13 fields: 4 free texts, 3 picks, 4 booleans and 2 numbers. Each field has a `default`. Its `register` calls `parseConfig(options)` one time, and each hook uses the result.

| Key | Kind | Default | Guard in `parseConfig` |
| :- | :- | :- | :- |
| `architectPattern` | Free text | `advisor\|architect` | Not a text, or empty: the default. A pattern that does not compile: the default. |
| `architectLabel` | Free text | `ARCHITECT` | Not a text, or empty: the default. |
| `gateLabel` | Free text | `GATE` | Not a text, or empty: the default. |
| `panels` | Free text, a comma list | All 7 panels | It keeps the known names and drops a double. An empty result: all panels. |
| `motion` | Pick: `while-active`, `off` | `while-active` | Each value other than `off` counts as on. |
| `moments` | `boolean` | `true` | Not a boolean: the default. |
| `matchDescriptions` | `boolean` | `false` | Not a boolean: the default. |
| `maxCards` | `number` | `3` | Not a number: `3`. Then a whole number from 1 to 6. |
| `paneColumns` | `number` | `66` | Not a finite number: `66`. Then a whole number, 40 at least. |
| `layout` | Pick: `auto`, `compact`, `wide`, `mini` | `auto` | Not `compact`, `wide` or `mini`: `auto`. |
| `palette` | Pick: `theme`, `pastel` | `theme` | Not `pastel`: `theme`. |
| `openOnStart` | `boolean` | `true` | Not a boolean: the default. |
| `statusLine` | `boolean` | `true` | Not a boolean: the default. |

Four points for the Brain mod:

- The parser cannot prevent the stop. Claude Code checks the type of each value before the mod loads. A text in `moments` stops Flightdeck, and its parser never runs.
- The two numbers declare no `min` and no `max`. The description names the range and the parser limits the value. So a number outside the range does not stop Flightdeck.
- `motion` is a switch in the form of a pick. `panels` holds the choice and the order of the parts in one free text.
- The parser does guard what the load check lets through: an empty text, a wrong name in a list, and a field with no value.

### 5. Limits of the mechanism

The key name:

- A key has letters, digits and underscores, and does not start with a digit. `claude plugin validate` refuses a dot, a hyphen and a first digit with `Invalid key in record`.
- A field cannot hold a `group` key or a nested object. So `userConfig` has no groups.
- The keys of all parts of the Brain plugin share one flat list. A shared start, such as `statusline`, is the only way to tell the statusline options from the options of the views.
- The proposed keys use camelCase, as the keys of `settings.json` and of Flightdeck do. The docs examples use snake_case, such as `api_endpoint`. The two forms are valid.
- Claude Code gives each option to a hook process as `CLAUDE_PLUGIN_OPTION_<KEY>`, with the key in capital letters. Validate accepts two keys that differ only in the case of a letter.

What a person sees:

| Field kind | Row in `/config` | Field in the options dialog |
| :- | :- | :- |
| Pick | The value. Enter opens a list of the options with the title and the description. | The value between two arrows. Left and right change it. |
| `boolean` | `on` or `off`. Enter changes it. With no default it shows `off`. | `true` or `false`. |
| `number` | The value. Enter opens an input. The input refuses a value outside `min` and `max`. | An empty input. It does not show the default. |
| Free text | The value. Enter opens an input. | An empty input. It does not show the default. |
| List, and a field with `sensitive` | No row. | The docs do not say. Not tested. |

- A row has the label `<title> · <plugin name>`, for example `Statusline · brain`. The search of `/config` finds the rows by this label. The rows come in the order of the manifest.
- The load error and the refusal messages name the field by its title, not by its key. So each title must start with `Statusline`.
- The options dialog is one list, `Plugin options`, with all fields and one `Save`. It shows the description of the selected field only.
- A mod can hide a row or change its label with the event `config.describe`. A hidden row still takes `/config <plugin>.<field>=value`.
- An option with a default counts as not set. After `claude plugin install`, a plugin with 4 options that all have a default printed `4 userConfig options not yet set`. The docs say that the dialog opens at an install or an enable in `/plugin` "for any option that isn't set yet".
- `claude plugin configure <plugin>@<marketplace> --values-stdin` takes each value as a text and stores the correct type: `"5"` became `5`, and `"false"` became `false`. It refused a pick value outside the list and a number above `max`. A setup flow can write an option through it (DEC-130, DEC-131).
- A change in `/config` applied at once. The session printed `res278: options changed — reloaded (2 hooks: session.start, command.run)`. This is the live observation that RES-267 lacks.
- A hand edit of the user settings file applied in the running session within 5 seconds, with the same line. So the option of DEC-131 can take effect with no new start, when the setup writes the user settings file.
- A wrong value from a hand edit does not stop a mod that runs. The session printed `options changed — reload failed, the previous version stays loaded` and the reason. The stop comes at the next start of a session.

Minimum versions:

| Feature | Minimum Claude Code version |
| :- | :- |
| `options` on a field (a pick) | v2.1.271. An older version cannot load the plugin at all. |
| Rows in `/config` | v2.1.269 |
| `string`, `number`, `boolean`, `min`, `max`, `multiple`, `default` | The docs name no version. |
| `claude plugin configure` | v2.1.285 |
| Mods | v2.1.287 (RES-267) |

The `StatusLine` site is in 2.1.333 (IDEA-022). So a pick adds no version limit for the statusline. It does add one for the rest of the Brain plugin: a person on a Claude Code version before v2.1.271 can no longer load the plugin, its skills included.

A field with no default and no stored value arrives as an empty text, for a `number` and for a `boolean` field too. `typeof` gives `string`. The test kit and a real load gave the same result on 2.1.334. This settles the point that RES-267 marks UNVERIFIED.

### 6. Contrary evidence and unknowns

- More options have a cost. Each one is a row in `/config` and a field in the dialog for each person. The item 3 list has 21 candidates, and Flightdeck has 13.
- DEC-128 rejects "the mod draws in each case, with an option to turn it off". DEC-131 then sets the opposite default: the statusline is off until the setup enables it. Candidate A1 follows DEC-131.
- UNVERIFIED: that a value saved with `claude plugin configure --values-stdin` reloads the mod in a session that runs. The command prints `Restart Claude Code to apply it.` A hand edit of the same file did reload the mod (screen run 6).
- DEC-125 asks for a low request rate. Candidate B14 works against the decision if its list has a fast step.
- DEC-129 rejects an option for a permission mode pill. The list has none.
- A pick has a cost too. A person who writes `"statuslineBarLength": 10` in `settings.json`, a number, gets the default. The session says so in one line at its start, and nothing stops.
- A stop can be repaired in the session. With the mod not loaded, the rows of the plugin stayed in `/config` (screen run 5).
- `claude plugin validate` does not check the type of a `default`. It passed a `number` field with the default `"3"`. What a load does with it is not tested.
- UNVERIFIED: that the dialog opens with all options at an install in `/plugin`. The docs say it, and the shell command counts each option as not set. No run did an install in `/plugin`.
- UNVERIFIED: that an update of the Brain plugin, which adds `userConfig`, opens the dialog for a person who has the plugin. The docs name only an install and an enable.
- UNVERIFIED: the result of a list field that holds an item that is not a text, at a real load. The test kit refused the value before the load.
- UNVERIFIED: which characters a pick label can hold beside letters, digits and a space. The docs say "a plain label of 1 to 64 characters".
- The steps of each pick list in item 3 are examples.
- All runs were on Claude Code 2.1.334. The type file says that the mods API is in early access and can change between releases.

## Findings
- Capability check: the skill `brain:source-driven-development` loaded through the host's skill tool. I apply its source hierarchy, retrieval safety and citation rules. Source: skill load in this session, checked 2026-12-01.
- Capability check: web read works. `curl` returned HTTP 200 for the `.md` form of each docs page, with a `last-modified` validator. Source: https://code.claude.com/docs/en/plugins/manifest-reference.md, checked 2026-12-01, last-modified: Tue, 01 Dec 2026 23:09:50 GMT.
- Capability check: local file read works for the two scripts, the type file and the Flightdeck mod. Source: /Users/peterkloss/.claude/statusline.ts:1, checked 2026-12-01.
- Capability check: `brain sdd-cache` does not exist in Brain 0.13.0 (`unknown command: sdd-cache`). Each web finding carries the `last-modified` header in its place. Source: `bun .../brain/0.13.0/scripts/brain.ts sdd-cache lookup <url>`, checked 2026-12-01.
- The installed Claude Code is 2.1.334, and the type file says `Written by Claude Code 2.1.334`. Source: `claude --version`; /Users/peterkloss/Dev/ACMElabs/brain-statusline-scratch/res-inputs/mod/.claude-plugin/types/claude-code/index.d.ts:1, checked 2026-12-01.
- The statusline script reads four environment variables: `STATUSLINE_CREDITS`, `STATUSLINE_COLUMNS`, `COLUMNS` and `STATUSLINE_CTX_STYLE`. Source: /Users/peterkloss/.claude/statusline.ts:87, :107, :485-486, :762, checked 2026-12-01.
- The account job reads one environment variable, `STATUSLINE_CREDITS_DEBUG`. Source: /Users/peterkloss/.claude/statusline-credits.mjs:50, checked 2026-12-01.
- The account values of the script are `ACCOUNT_REFRESH_MS = 60_000`, `ACCOUNT_MAX_AGE_MS = 60 * 60_000` and `ACCOUNT_USAGE_MAX_AGE_MS = 9 * 60 * 60_000`. Source: /Users/peterkloss/.claude/statusline.ts:63-68, checked 2026-12-01.
- The account job has `USAGE_EVERY_MS = 30 * 60_000`, `USAGE_WAIT_AFTER_REFUSAL_MS = 60 * 60_000` and a request timeout of 10 seconds. It asks at once when the login token is new. Source: /Users/peterkloss/.claude/statusline-credits.mjs:53-54, :96, :138-140, checked 2026-12-01.
- The script draws the left pills in the order folder, repo, model, and the right pills in the order context, `5h`, `7d`, `spend`, credits. Source: /Users/peterkloss/.claude/statusline.ts:531-561, :645-649, :807, checked 2026-12-01.
- The level limits of the script are `USAGE_WARN_PCT = 75`, `CREDITS_WARN = 0.75`, `CREDITS_BAD = 0.9`, `CTX_WARN_TOKENS = 200_000`, `CTX_ROT_TOKENS = 400_000`, `WINDOW_WARN_PCT = 70` and `WINDOW_BAD_PCT = 90`. A usage pill never has the level critical. Source: /Users/peterkloss/.claude/statusline.ts:633, :658, :696-697, :763-766, checked 2026-12-01.
- `CTX_STYLE` is `zones` unless `STATUSLINE_CTX_STYLE` is `split`. `BAR_WIDTH` is 10 and `RING_STEPS` is 20. Source: /Users/peterkloss/.claude/statusline.ts:762, :568, :504, checked 2026-12-01.
- The pill colors are `255;107;128` (good), `196;136;28` (warning) and `201;52;63` (critical), with the text `255;232;238`. Source: /Users/peterkloss/.claude/statusline.ts:290-298, :344-351, checked 2026-12-01.
- The script writes one empty row under each pill row, and moves the right pills to a second row when the left pills, 2 cells and the right pills do not fit. Source: /Users/peterkloss/.claude/statusline.ts:868-869, :892-900, checked 2026-12-01.
- The script takes the width from `STATUSLINE_COLUMNS`, then `COLUMNS`, then a TTY probe with a 30-second cache, then 120. It takes 4 off and keeps 20 at least. Source: /Users/peterkloss/.claude/statusline.ts:402, :476-491, checked 2026-12-01.
- The main branch is the default branch of `origin`, `main` or `master`. Source: /Users/peterkloss/.claude/statusline.ts:227, checked 2026-12-01.
- The user settings on this machine have `statusLine` with `refreshInterval: 1` and no `padding`. Source: /Users/peterkloss/.claude/settings.json (the `statusLine` key read only), checked 2026-12-01.
- DEC-125 says of the account data: "It is on with no step by the person. An option can turn it off". Source: docs/decisions/DEC-125-account-data-in-the-mod.md:24, checked 2026-12-01.
- DEC-128 says: "The spec chooses how: an option of the plugin that makes the mod draw over the command, or a move of the entry to a place from which the setup puts it back." It rejects "The mod draws in each case, with an option to turn it off". Source: docs/decisions/DEC-128-existing-statusline-command-wins.md:20, :25, checked 2026-12-01.
- DEC-127 says that the mod reads the pull request number "on a slow timer and after a change of the branch, not each second", and that the statusline shows no review state. Source: docs/decisions/DEC-127-pull-request-through-plain-git.md:18-19, checked 2026-12-01.
- DEC-131 says: "The statusline is off until a person enables it. A mod cannot see which fonts a terminal has, so an option of the plugin holds this state, and the setup turns it on after the font is built, installed and mapped in the terminal config. IDEA-022#10 sets the option". Source: docs/decisions/DEC-131-statusline-needs-the-font-and-claude-code.md:21, checked 2026-12-01.
- DEC-131 changes one rule of DEC-128: "while the statusline is not enabled, the mod draws nothing". It also says that the account data "is not asked for while the statusline is off". Source: docs/decisions/DEC-131-statusline-needs-the-font-and-claude-code.md:22, :26, checked 2026-12-01.
- DEC-131 rejects a second look: "there is no second look", and no other host gets a statusline. Source: docs/decisions/DEC-131-statusline-needs-the-font-and-claude-code.md:15, checked 2026-12-01.
- DEC-129 rejects "The pill and the cover as one option that is off by default". Source: docs/decisions/DEC-129-permission-mode-stays-in-the-hint-line.md:18, checked 2026-12-01.
- DEC-125 says that the spec "must set a low request rate and a wait after a refusal", and that a refusal makes `/usage` of Claude Code fail for a while. Source: docs/decisions/DEC-125-account-data-in-the-mod.md:41, checked 2026-12-01.
- "Keys are identifiers made of letters, digits, and underscores, and can't start with a digit". Each value is "a strict object", and "An unknown key fails validation". Source: https://code.claude.com/docs/en/plugins/manifest-reference.md#user-configuration, checked 2026-12-01, last-modified: Tue, 01 Dec 2026 23:09:50 GMT.
- The fields of a `userConfig` value are `type`, `title`, `description`, `required`, `default`, `options`, `multiple`, `sensitive`, `min` and `max`. The docs name a minimum version only for `options` (v2.1.271) and for the `/config` rows (v2.1.269). Source: https://code.claude.com/docs/en/plugins/manifest-reference.md#user-configuration, checked 2026-12-01.
- "If you declare `options` on any field, users on Claude Code versions before v2.1.271 can't load the plugin." "Each option is a plain label of 1 to 64 characters". Source: https://code.claude.com/docs/en/plugins/manifest-reference.md#limit-a-field-to-fixed-options, checked 2026-12-01.
- Claude Code exports each option to hook processes as `CLAUDE_PLUGIN_OPTION_<KEY>`, "with `<KEY>` uppercased". Source: https://code.claude.com/docs/en/plugins/manifest-reference.md#reference-a-saved-value, checked 2026-12-01.
- "Each option appears in a dialog with its `title` as the label and its `description` beneath it." The dialog "opens for any option that isn't set yet" when the person installs the plugin in `/plugin`, runs `/plugin install` in a session, or enables the plugin. Source: https://code.claude.com/docs/en/plugins/components.md#when-the-configuration-dialog-appears, checked 2026-12-01, last-modified: Tue, 01 Dec 2026 23:10:17 GMT.
- `claude plugin configure --values-stdin` reads "a JSON object of single-line strings", validates each value, and saves nothing when a value fails. It "Requires Claude Code v2.1.285 or later". Source: https://code.claude.com/docs/en/plugins/cli-reference.md#plugin-configure, checked 2026-12-01, last-modified: Tue, 01 Dec 2026 23:22:23 GMT.
- `claude plugin test` runs the tests of a mod and "needs no session, sign-in, or network". Source: https://code.claude.com/docs/en/plugins/cli-reference.md#plugin-test, checked 2026-12-01.
- The type file of 2.1.334 declares `PluginOptions` as `Readonly<Record<string, string | number | boolean | readonly string[]>>`. Its comment says that a string field with `options` "holds one of them: `/config` draws it as a picker over them, and a stored value outside them counts as unset, so its default applies". Source: /Users/peterkloss/Dev/ACMElabs/brain-statusline-scratch/res-inputs/mod/.claude-plugin/types/claude-code/index.d.ts:11192-11203, checked 2026-12-01.
- `ConfigKind` is `'boolean' | 'choice' | 'text' | 'number'`: "`boolean` toggles, `choice` picks one of its `options`, `text` takes a string, `number` a number". A row of a plugin field has the key `<plugin>.<field>`. Source: same file, lines 2584-2588 and 2623-2648, checked 2026-12-01.
- The type file of 2.1.334 has no call that gives the font of the terminal. Each of its lines with the word `font` is about a style of the apps or about an image. Source: `grep -n -i font` on the same file (lines 15963 to 20162), checked 2026-12-01.
- A `config.describe` hook can change the label, the help text and `isHidden` of a row; "a hidden row still answers `$.config.set` and `/config key=value`". Source: same file, lines 2548-2582, checked 2026-12-01.
- The test kit takes `options` for the plugin under test: "`register(on, options)` receives them as a load does: unlisted values unset, defaults filled in, then validated". Source: same file, lines 25056-25070, checked 2026-12-01.
- Flightdeck 0.6.1 declares 13 `userConfig` fields: `architectPattern`, `architectLabel`, `gateLabel`, `panels`, `motion`, `moments`, `matchDescriptions`, `maxCards`, `paneColumns`, `layout`, `palette`, `openOnStart` and `statusLine`. Three have an `options` list (`motion`, `layout`, `palette`). The two numbers have no `min` and no `max`. Source: /Users/peterkloss/.claude/plugins/cache/claude-flightdeck/flightdeck/0.6.1/.claude-plugin/plugin.json:23-116, checked 2026-12-01.
- Flightdeck's `parseConfig` reads each value "leniently: anything malformed falls back to the default". It checks `typeof` for a text and a boolean, treats an empty text as the default, filters `panels` against the known names, limits `maxCards` to 1 through 6 and `paneColumns` to 40 at least, and compiles the pattern inside a `try`. Source: /Users/peterkloss/.claude/plugins/cache/claude-flightdeck/flightdeck/0.6.1/hooks/core.ts:119-154, checked 2026-12-01.
- Flightdeck's `register` calls `parseConfig(options)` one time at its start. Source: /Users/peterkloss/.claude/plugins/cache/claude-flightdeck/flightdeck/0.6.1/hooks/register.tsx:249-250, checked 2026-12-01.
- The Brain manifest has no `userConfig` today. Source: /Users/peterkloss/Dev/ACMElabs/brain-statusline-mod/.claude-plugin/plugin.json, checked 2026-12-01.
- Method of the local runs: a throwaway mod `res278` with 8 fields, a throwaway `CLAUDE_CONFIG_DIR` and a dummy `ANTHROPIC_API_KEY`. The mod passed `claude plugin validate` before each run. Source: local test on Claude Code 2.1.334, files in /private/tmp/claude-501/-Users-peterkloss-Dev-ACMElabs-brain/2ac43589-2754-425f-b09a-0e90d79651bd/scratchpad/res278/, checked 2026-12-01.
- Kit run 1 (`claude plugin test`, no stored options): a `number` field and a `boolean` field with no default arrived as `""`, with `typeof` `string`. Source: local test on Claude Code 2.1.334, checked 2026-12-01.
- Kit run 1: a pick gave its default for each of these stored values: `"maybe"`, `"7"`, `true`, `20`, `""` and `["on"]`. Source: local test on Claude Code 2.1.334, checked 2026-12-01.
- Kit run 1: the mod did not load for `numDefault: "5"` ("Num default must be a number"), `boolDefault: "on"` ("Bool default must be a boolean"), `numDefault: 99` ("Num default must be at most 10") and `freeText: 5` ("Free text must be a string"). An undeclared key `other` passed to the mod. Source: local test on Claude Code 2.1.334, checked 2026-12-01.
- Kit run 2 (a second mod): the mod did not load for a boolean that held `1` or `"true"`, a number below `min` ("Count must be at least 1"), and a free text that held a list ("Pills text must be a string, not an array"). A number `2.5` passed. A free text with a default passed a stored `""` as `""`. A list field passed a stored plain text as a text. Source: local test on Claude Code 2.1.334, checked 2026-12-01.
- Load run A (`claude -p "/res278" --plugin-dir`, no stored options): the same result as kit run 1 for the fields with no default: `"numNoDefault":"","boolNoDefault":""`. `num_turns` was 0 and the cost was 0. Source: local test on Claude Code 2.1.334, checked 2026-12-01.
- Load run B (`--settings` with `statusline_onoff: true` and `statuslineSteps: 20`): the mod loaded with the defaults `on` and `10`. The debug log said `res278: option statusline_onoff in settings is not one of on, off; it reads as the default, on`. Source: local test on Claude Code 2.1.334, checked 2026-12-01.
- Load run C (`--settings` with `freeText: 5`): the mod did not load. The debug log said `res278: hooks module did not load: options do not fit plugin.json userConfig: Free text must be a string (settings.json pluginConfigs["res278" or "res278@inline"].options)`. Source: local test on Claude Code 2.1.334, checked 2026-12-01.
- Validate run (`claude plugin validate` on 16 manifest variants): the keys `statusline.look`, `statusline-look` and `1look` gave `Invalid key in record`. The keys `statusline_look`, and the pair `statuslineLook` with `statuslinelook`, passed. A field key `group` gave `Unrecognized key: "group"`, and a nested object failed. Source: local test on Claude Code 2.1.334, checked 2026-12-01.
- Validate run: a default outside the list gave `default must be one of the options: a, b`. A list with no default gave `a field with options needs a default among them, or required: true`. `options` on a `number` field gave `options is only for a field of type "string" that is neither multiple nor sensitive`. A list of numbers failed. A label with a space and a list with one entry passed. Source: local test on Claude Code 2.1.334, checked 2026-12-01.
- Validate run: a `number` field with the default `"3"` and a `boolean` field with the default `"true"` passed validation. Source: local test on Claude Code 2.1.334, checked 2026-12-01.
- Screen run 1 (an interactive session in a pseudo-terminal, 140 by 50, `/config` with the search `res278`): the menu showed 8 rows in the order of the manifest, each as `<title> · res278` and its value: empty for a number and a text with no default, `off` for a boolean with no default, `3`, `on`, `on`, `10` and `abc` for the others. Source: local test on Claude Code 2.1.334, checked 2026-12-01.
- Screen run 2: Enter on a pick row opened a list with the title, the line `<description> · res278` and the options. After the pick of `off` the session printed `res278: options changed — reloaded (2 hooks: session.start, command.run)`, and the user settings file of the throwaway folder held `"statusline_onoff": "off"`. Enter on a number row opened an input, and the value `399` gave the message `It takes a number between 1 and 10.` in the input. Source: local test on Claude Code 2.1.334, checked 2026-12-01.
- Screen run 3: `/plugin configure res278@inline` opened one list `Plugin options` with the 8 titles and `Save`, and the description of the selected field under it. A boolean showed `true` or `false`. A pick showed `◀ off ▶` with the hint `←/→ to change`. A number and a free text with a default showed an empty input. Source: local test on Claude Code 2.1.334, checked 2026-12-01.
- Screen run 4 (user settings with `statusline_onoff: true` and `statuslineSteps: 20`): the session showed two lines at its start: `res278: option statusline_onoff in settings is not one of on, off; it reads as the default, on` and the same for `statuslineSteps`. The mod's command was in the command list. Source: local test on Claude Code 2.1.334, checked 2026-12-01.
- Screen run 5 (user settings with `boolDefault: "on"`): the session showed `res278: hooks module did not load: options do not fit plugin.json userConfig: Bool default must be a boolean (...)` at its start. The 8 rows of the plugin were still in `/config`. Source: local test on Claude Code 2.1.334, checked 2026-12-01.
- Screen run 6 (a write to the user settings file of the throwaway folder while the session ran): 5 seconds after a write of `"statusline_onoff": "off"` the session showed `res278: options changed — reloaded (2 hooks: session.start, command.run)`, and the mod's command then printed `"statusline_onoff":"off"`. Source: local test on Claude Code 2.1.334, checked 2026-12-01.
- Screen run 6: 5 seconds after a write of `"boolDefault": "on"` the session showed `res278: options changed — reload failed, the previous version stays loaded: options do not fit plugin.json userConfig: Bool default must be a boolean (...)`. The mod's command was still in the command list. Source: local test on Claude Code 2.1.334, checked 2026-12-01.
- Install run (a local marketplace in a throwaway config folder): `claude plugin install` of a plugin with 4 options that all have a default printed `4 userConfig options not yet set — run /plugin configure res278c@res278-market in Claude Code, or pass --config KEY=VALUE.` `claude plugin configure` listed each option as `optional, not set`. Source: local test on Claude Code 2.1.334, checked 2026-12-01.
- Configure run: `claude plugin configure res278c@res278-market --values-stdin` with `{"numDefault":"5","boolDefault":"false","statuslineLook":"plain"}` stored `5`, `false` and `"plain"`. A later `{"boolDefault":"on"}` stored `true`. `{"statuslineLook":"zzz"}` gave `Failed to save configuration: Statusline look must be one of: font, plain`, and `{"numDefault":"99"}` gave `Failed to save configuration: Num default: It takes a number between 1 and 10.` as its answer. Source: local test on Claude Code 2.1.334, checked 2026-12-01.

## Follow-ups
- A pick in `userConfig` stops the load of the full Brain plugin on a Claude Code version before v2.1.271. Does Brain accept that minimum version for its skills too? This belongs to the open point "the minimum Claude Code version" of IDEA-022.
- Does the mod hide the less used rows of `/config` with `config.describe`, so that a person sees a short list? The values stay in `settings.json`.
- The spec needs a repo test for the manifest: each `default` has the type of its field, and each pick default is in its list. `claude plugin validate` does not check the first point.
- RES-267 has three points that this record settles: the live reload after a change in `/config`, the line that an interactive session shows for a wrong pick value, and the value of a `number` or `boolean` field with no default. The entry "One live check that a changed option reloads the mod at once" of IDEA-022 has an observation now, with a throwaway mod and not with Brain.
- Side effect: in one screen run the harness chose `No` at the question for the dummy API key. Claude Code then showed `Opening browser to sign in…`, so a sign-in page can be open in Peter's browser. The harness stopped the process 2.5 seconds later. No login ran.
- Side effect: load run C sent one model request, because the mod did not load and `/res278` went to the model as a prompt. The request had the dummy key and failed with `Invalid API key`. The cost was 0.
- Side effect: screen run 4 also opened `/plugin`, and Claude Code loaded the public plugin list from the network.
- Side effect: all test files stay in the session scratchpad, in the folder `res278`. I changed no file under `~/.claude`.

## Next action
None.
