---
id: RES-286
status: resolved # in-progress | resolved
kind: task
from: IDEA-022#58 # a row (IDEA-NNN#NN, SPEC-NNN#NN), an idea or spec (IDEA-NNN, SPEC-NNN), or user
date: 2026-12-01
outcome: answered
---
# RES-286: Draft of the full list of the statusline options

## Question
What is the full list of the options of the Brain statusline, each with its key, its title for `/config`, its kind, its values, its default and the decision that it comes from?

## Answer
Completion condition (the sufficient answer), three parts:

1. One table with one row for each option. The columns are: the key, the title that `/config` shows, the kind, the values, the default and the source. The rows are in groups: the main switches, each pill, each segment of a pill, the limits, the message of DEC-143.
2. The count of the options, for each kind and for each pill.
3. Each open point: the point, the records and a proposal.

The three parts are complete. This record is a draft for Peter's check in IDEA-022#10. It decides nothing new.

The list has 77 options: 30 picks, 40 free texts and 7 numbers. 8 of the 77 are for the spend pill, which is open point 1. Without them the list has 69 options. The list has 10 open points.

### The naming pattern

Each key follows one pattern. DEC-142 gives the example `statuslineContextBar`, and the pattern continues it.

```text
statusline + <Pill> + <Segment> + <Part>
statusline + <Pill> + <Level> + <Unit>      (a limit)
```

- The form is camelCase, with letters and digits only. Each key starts with `statusline`.
- The pill words are `Folder`, `Repo`, `Model`, `Context`, `Usage5h`, `Usage7d`, `Spend` and `Credits`.
- The segment words are `Branch`, `Effort`, `Fast`, `Reset`, `Total` and `Reloads`.
- The part words are `Icon`, `Title`, `Bar` and `Value`. A key with no part word is the switch that shows the pill or the segment. The key `statuslineContextBar` is the switch that shows the bar.
- An icon key of the repo pill has the state of the working tree after `Icon`.
- A limit key ends with the level (`Warning` or `Critical`) and the unit (`Percent` or `Tokens`).
- The title has the words of the key in the same order, in lower case after `Statusline`. The search of `/config` finds a row by its title and by its key (RES-280).

Seven keys differ from the keys that RES-278 proposed (its candidates B2 to B8), because the unit is now a part of the key. No decision fixed those keys.

### 1. The table

How to read the table:

- Kind: a pick is a text with a fixed list of values. A text is a free text with no list. A number is a free number with no `min` and no `max` (DEC-134).
- Source: `script N` is line N of `/Users/peterkloss/.claude/statusline.ts`, the script of today. `not the script` means that a decision gives the default and the script has a different value.
- `OP n` points to open point n in part 3.
- A Nerd Font name is a name of the Nerd Fonts cheat sheet, such as `nf-cod-worktree_small` (DEC-136).
- `progress` is the ring. Only a pill that can have the ring takes it (DEC-135).
- The order of the values in a pick list is a point for the manifest work. The table gives `on` first for each switch.

| # | Group | Key | Title in `/config` | Kind | Values | Default | Source |
|---|---|---|---|---|---|---|---|
| 1 | Main switches | `statusline` | Statusline | pick | `on`, `off` | `off` | DEC-131, DEC-137; the script has no such switch |
| 2 | Main switches | `statuslineAccountData` | Statusline account data | pick | `on`, `off` | `on` | DEC-125, DEC-137 |
| 3 | Main switches | `statuslinePullRequest` | Statusline pull request | pick | `on`, `off` | `on` | DEC-137, DEC-127 |
| 4 | Folder pill | `statuslineFolder` | Statusline folder | pick | `on`, `off` | `on` | DEC-135; script 531 |
| 5 | Folder pill | `statuslineFolderIcon` | Statusline folder icon | text | a Nerd Font name | `nf-md-folder_outline` | DEC-135, DEC-136; script 307 |
| 6 | Folder pill | `statuslineFolderTitle` | Statusline folder title | text | a text, or `none` | `none` | DEC-135, DEC-141; script 531 |
| 7 | Repo pill | `statuslineRepo` | Statusline repo | pick | `on`, `off` | `on` | DEC-135; script 545 |
| 8 | Repo pill | `statuslineRepoIconGithubMain` | Statusline repo icon GitHub main | text | a Nerd Font name | `nf-cod-github` | DEC-136; script 314, 541 |
| 9 | Repo pill | `statuslineRepoIconMain` | Statusline repo icon main | text | a Nerd Font name | `nf-dev-git` | DEC-136; script 313, 329 |
| 10 | Repo pill | `statuslineRepoIconBranch` | Statusline repo icon branch | text | a Nerd Font name | `nf-dev-git_branch` | DEC-136; script 315, 330 |
| 11 | Repo pill | `statuslineRepoIconWorktree` | Statusline repo icon worktree | text | a Nerd Font name | `nf-cod-worktree_small` | DEC-136, DEC-122; not the script (316, 328) |
| 12 | Repo pill | `statuslineRepoIconDetached` | Statusline repo icon detached | text | a Nerd Font name | `nf-dev-git_commit` | DEC-136; script 319, 327 |
| 13 | Repo pill | `statuslineRepoIconMerge` | Statusline repo icon merge | text | a Nerd Font name | `nf-dev-git_merge` | DEC-136; script 317, 323 |
| 14 | Repo pill | `statuslineRepoIconRebase` | Statusline repo icon rebase | text | a Nerd Font name | `nf-dev-git_compare` | DEC-136; script 318, 322 |
| 15 | Repo pill | `statuslineRepoIconBisect` | Statusline repo icon bisect | text | a Nerd Font name | `nf-dev-git_compare` | DEC-136; script 318, 326 |
| 16 | Repo pill | `statuslineRepoIconCherryPickRevert` | Statusline repo icon cherry-pick or revert | text | a Nerd Font name | `nf-dev-git_commit` | DEC-136; script 319, 324-325 |
| 17 | Repo pill | `statuslineRepoTitle` | Statusline repo title | text | a text, or `none` | `none` | DEC-135, DEC-141; script 542 |
| 18 | Model pill | `statuslineModel` | Statusline model | pick | `on`, `off` | `on` | DEC-135; script 561 |
| 19 | Model pill | `statuslineModelIcon` | Statusline model icon | text | a Nerd Font name, or `progress` | `progress` | DEC-135, DEC-141; script 559 |
| 20 | Model pill | `statuslineModelTitle` | Statusline model title | text | a text, or `none` | `none` | DEC-135, DEC-141; script 561 |
| 21 | Context pill | `statuslineContext` | Statusline context | pick | `on`, `off` | `on` | DEC-135; script 796 |
| 22 | Context pill | `statuslineContextIcon` | Statusline context icon | text | a Nerd Font name, or `progress` | `progress` | DEC-135; script 784 |
| 23 | Context pill | `statuslineContextTitle` | Statusline context title | text | a text, or `none` | `ctx` | DEC-135; script 789 |
| 24 | Context pill | `statuslineContextBar` | Statusline context bar | pick | `on`, `off` | `on` | DEC-135; script 789-795 |
| 25 | Context pill | `statuslineContextValue` | Statusline context value | pick | `percentage`, `units`, `none` (OP 2) | `units` | DEC-135; script 795 |
| 26 | Usage pill `5h` | `statuslineUsage5h` | Statusline usage 5h | pick | `on`, `off` | `on` | DEC-135; script 666 |
| 27 | Usage pill `5h` | `statuslineUsage5hIcon` | Statusline usage 5h icon | text | a Nerd Font name, or `progress` | `progress` | DEC-135; script 668 |
| 28 | Usage pill `5h` | `statuslineUsage5hTitle` | Statusline usage 5h title | text | a text, or `none` | `5h` | DEC-135; script 646 |
| 29 | Usage pill `5h` | `statuslineUsage5hBar` | Statusline usage 5h bar | pick | `on`, `off` | `on` | DEC-135; script 623 |
| 30 | Usage pill `5h` | `statuslineUsage5hValue` | Statusline usage 5h value | pick | `percentage`, `none` (OP 2) | `percentage` | DEC-135, DEC-141; script 659-665 |
| 31 | Usage pill `7d` | `statuslineUsage7d` | Statusline usage 7d | pick | `on`, `off` | `on` | DEC-135; script 666 |
| 32 | Usage pill `7d` | `statuslineUsage7dIcon` | Statusline usage 7d icon | text | a Nerd Font name, or `progress` | `progress` | DEC-135; script 668 |
| 33 | Usage pill `7d` | `statuslineUsage7dTitle` | Statusline usage 7d title | text | a text, or `none` | `7d` | DEC-135; script 647 |
| 34 | Usage pill `7d` | `statuslineUsage7dBar` | Statusline usage 7d bar | pick | `on`, `off` | `on` | DEC-135; script 623 |
| 35 | Usage pill `7d` | `statuslineUsage7dValue` | Statusline usage 7d value | pick | `percentage`, `none` (OP 2) | `percentage` | DEC-135, DEC-141; script 659-665 |
| 36 | Spend pill (OP 1) | `statuslineSpend` | Statusline spend | pick | `on`, `off` | `on` | DEC-135; script 666 |
| 37 | Spend pill (OP 1) | `statuslineSpendIcon` | Statusline spend icon | text | a Nerd Font name, or `progress` | `progress` | DEC-135; script 668 |
| 38 | Spend pill (OP 1) | `statuslineSpendTitle` | Statusline spend title | text | a text, or `none` | `spend` | DEC-135; script 648 |
| 39 | Spend pill (OP 1) | `statuslineSpendBar` | Statusline spend bar | pick | `on`, `off` | `on` | DEC-135; script 623 |
| 40 | Spend pill (OP 1) | `statuslineSpendValue` | Statusline spend value | pick | `percentage`, `none` (OP 2) | `percentage` | DEC-135; script 659-665; RES-272 |
| 41 | Credits pill | `statuslineCredits` | Statusline credits | pick | `on`, `off` | `on` | DEC-135; script 698-741 |
| 42 | Credits pill | `statuslineCreditsIcon` | Statusline credits icon | text | a Nerd Font name, or `progress` | `progress` (OP 7) | DEC-135; script 732, 738 |
| 43 | Credits pill | `statuslineCreditsTitle` | Statusline credits title | text | a text, or `none` | `credits` | DEC-135; script 732, 737 |
| 44 | Credits pill | `statuslineCreditsBar` | Statusline credits bar | pick | `on`, `off` | `on` | DEC-135; script 732 |
| 45 | Credits pill | `statuslineCreditsValue` | Statusline credits value | pick | `percentage`, `units`, `none` (OP 2) | `units` | DEC-135; script 732 |
| 46 | Repo pill, branch segment | `statuslineRepoBranch` | Statusline repo branch | pick | `on`, `off` | `on` | DEC-135; script 543 |
| 47 | Repo pill, branch segment | `statuslineRepoBranchIcon` | Statusline repo branch icon | text | a Nerd Font name, or `none` | `none` (OP 4) | DEC-135, DEC-141; script 543 |
| 48 | Repo pill, branch segment | `statuslineRepoBranchTitle` | Statusline repo branch title | text | a text, or `none` | `none` | DEC-135; script 543 |
| 49 | Model pill, effort segment | `statuslineModelEffort` | Statusline model effort | pick | `on`, `off` | `on` | DEC-135; script 561 |
| 50 | Model pill, effort segment | `statuslineModelEffortIcon` | Statusline model effort icon | text | a Nerd Font name, or `none` | `none` (OP 4) | DEC-135, DEC-141; script 561 |
| 51 | Model pill, effort segment | `statuslineModelEffortTitle` | Statusline model effort title | text | a text, or `none` | `none` | DEC-135; script 561 |
| 52 | Model pill, fast segment | `statuslineModelFast` | Statusline model fast | pick | `on`, `off` | `on` | DEC-135; script 561 |
| 53 | Model pill, fast segment | `statuslineModelFastIcon` | Statusline model fast icon | text | a Nerd Font name, or `none` | `none` (OP 4) | DEC-135, DEC-141; script 561 |
| 54 | Model pill, fast segment | `statuslineModelFastTitle` | Statusline model fast title | text | a text, or `none` | `fast` (OP 6) | DEC-135, DEC-137; script 561 |
| 55 | Usage pill `5h`, reset segment | `statuslineUsage5hReset` | Statusline usage 5h reset | pick | `on`, `off` | `on` | DEC-135; script 656, 673 |
| 56 | Usage pill `5h`, reset segment | `statuslineUsage5hResetIcon` | Statusline usage 5h reset icon | text | a Nerd Font name, or `none` | `none` (OP 4) | DEC-135, DEC-141; script 656, 673 |
| 57 | Usage pill `5h`, reset segment | `statuslineUsage5hResetTitle` | Statusline usage 5h reset title | text | a text, or `none` | `none` | DEC-135; script 656 |
| 58 | Usage pill `7d`, reset segment | `statuslineUsage7dReset` | Statusline usage 7d reset | pick | `on`, `off` | `on` | DEC-135; script 656, 673 |
| 59 | Usage pill `7d`, reset segment | `statuslineUsage7dResetIcon` | Statusline usage 7d reset icon | text | a Nerd Font name, or `none` | `none` (OP 4) | DEC-135, DEC-141; script 656, 673 |
| 60 | Usage pill `7d`, reset segment | `statuslineUsage7dResetTitle` | Statusline usage 7d reset title | text | a text, or `none` | `none` | DEC-135; script 656 |
| 61 | Spend pill, reset segment (OP 1) | `statuslineSpendReset` | Statusline spend reset | pick | `on`, `off` | `on` | DEC-135; script 656, 673 |
| 62 | Spend pill, reset segment (OP 1) | `statuslineSpendResetIcon` | Statusline spend reset icon | text | a Nerd Font name, or `none` | `none` (OP 4) | DEC-135, DEC-141; script 656, 673 |
| 63 | Spend pill, reset segment (OP 1) | `statuslineSpendResetTitle` | Statusline spend reset title | text | a text, or `none` | `none` | DEC-135; script 656 |
| 64 | Credits pill, total segment | `statuslineCreditsTotal` | Statusline credits total | pick | `on`, `off` | `on` | DEC-135; script 723 |
| 65 | Credits pill, total segment | `statuslineCreditsTotalIcon` | Statusline credits total icon | text | a Nerd Font name, or `none` | `none` (OP 4) | DEC-135, DEC-141; script 723 |
| 66 | Credits pill, total segment | `statuslineCreditsTotalTitle` | Statusline credits total title | text | a text, or `none` | `total` | DEC-135, DEC-133; script 723 |
| 67 | Credits pill, reloads segment | `statuslineCreditsReloads` | Statusline credits reloads | pick | `on`, `off` | `on` | DEC-135; script 724 |
| 68 | Credits pill, reloads segment | `statuslineCreditsReloadsIcon` | Statusline credits reloads icon | text | a Nerd Font name, or `none` | `none` (OP 4) | DEC-135, DEC-141; script 724 |
| 69 | Credits pill, reloads segment | `statuslineCreditsReloadsTitle` | Statusline credits reloads title | text | a text, or `none` | `reloads` (OP 5) | DEC-133; not the script (724: `auto`) |
| 70 | Limits | `statuslineUsageWarningPercent` | Statusline usage warning percent | number | a number, in percent (OP 8) | `75` | DEC-137; script 633, 658 |
| 71 | Limits | `statuslineCreditsWarningPercent` | Statusline credits warning percent | number | a number, in percent | `75` | DEC-137; script 696 |
| 72 | Limits | `statuslineCreditsCriticalPercent` | Statusline credits critical percent | number | a number, in percent | `90` | DEC-137; script 697 |
| 73 | Limits | `statuslineContextWarningTokens` | Statusline context warning tokens | number | a number, in tokens | `200000` | DEC-138, DEC-139; script 763 |
| 74 | Limits | `statuslineContextCriticalTokens` | Statusline context critical tokens | number | a number, in tokens | `400000` | DEC-138, DEC-139; script 764 |
| 75 | Limits | `statuslineContextWarningPercent` | Statusline context warning percent | number | a number, in percent | `50` | DEC-138, DEC-139; not the script (765: 70) |
| 76 | Limits | `statuslineContextCriticalPercent` | Statusline context critical percent | number | a number, in percent | `80` | DEC-138, DEC-139; not the script (766: 90) |
| 77 | Message of DEC-143 | `statuslineSessionEndMessage` | Statusline session-end message | pick | `on`, `off` | `on` | DEC-143, DEC-145 |

Notes on the table:

- Each default has a source. Six defaults do not come from the script, and a decision gives each one: `statusline` (DEC-131), the worktree icon (DEC-122), the two shares of the context window (DEC-138), the title `reloads` (DEC-133) and the session-end message (DEC-145).
- The script has no switch for the account data and none for the pull request number. It shows the two, so the default `on` is the behavior of today.
- The script has a Nerd Font name for each of its 11 icons, in a comment beside the code point. The name list of Nerd Fonts 3.5.0 has each name at the same code point. So no icon name is open.
- The repo pill has no single icon option. Its 9 icon options take that place (DEC-136). Cherry-pick and revert share one option, as they share one icon in the script.
- The limits of the credits pill are fractions in the script (0.75 and 0.9). The table gives them in percent, as DEC-137 does.
- The usage limit of row 70 has only a warning level. A usage pill never has the level critical in the script.
- No default is an empty text. `none` is the word for no title and for no icon. So the setup can store a value for each option, and then the options dialog does not open at an enable (RES-280, IDEA-022#53).
- The text of the session-end message is no option (DEC-146). The ring, the format of a value in a segment, the colors and the layout of the context pill are no options (DEC-135, DEC-137).
- The responsive rules add no option (DEC-133, DEC-140).

### 2. The counts

The list has 77 options with the spend pill and 69 without it.

| Kind | With the spend pill | Without the spend pill |
|---|---|---|
| Pick | 30 | 26 |
| Free text | 40 | 36 |
| Number | 7 | 7 |
| Total | 77 | 69 |

The 30 picks are 25 switches and 5 value picks. The switches are: 3 main switches, 8 pill switches, 5 bar switches, 8 segment switches and the switch of the message. The 40 free texts are 16 pill icons, 8 pill titles, 8 segment icons and 8 segment titles.

| Pill | Picks | Free texts | Numbers | Total |
|---|---|---|---|---|
| No pill: the 3 main switches and the message | 4 | 0 | 0 | 4 |
| Folder pill | 1 | 2 | 0 | 3 |
| Repo pill, with its branch segment | 2 | 12 | 0 | 14 |
| Model pill, with its effort segment and its fast segment | 3 | 6 | 0 | 9 |
| Context pill, with its 4 limits | 3 | 2 | 4 | 9 |
| Usage pill `5h`, with its reset segment | 4 | 4 | 0 | 8 |
| Usage pill `7d`, with its reset segment | 4 | 4 | 0 | 8 |
| Each usage pill: the one warning limit | 0 | 0 | 1 | 1 |
| Spend pill, with its reset segment (OP 1) | 4 | 4 | 0 | 8 |
| Credits pill, with its 2 segments and its 2 limits | 5 | 6 | 2 | 13 |
| Total | 30 | 40 | 7 | 77 |

DEC-142 says "about 79 options", and its count has no session-end message. This list has 76 options without that message. I found no record that lists the 79, so I cannot name the 3 options of the difference.

### 3. The open points

Each point has a proposal. Peter decides each point in IDEA-022#10.

1. The spend pill. The script draws a third usage pill with the title `spend`, for the spend limit of a gateway (script 648). DEC-135 counts "8 pills", and the script has 8 pills only with this one. DEC-126 says that the first version holds all pills. But the glossary entry Usage pill names only `5h` and `7d`, the hide order of DEC-133 does not name the pill, and the task brief of this record names 7 pills. A mod gets only a percentage for this limit (RES-272), so "units" is not in its value list. Proposal: the spend pill stays, with the same 8 options as a usage pill (rows 36 to 40 and 61 to 63), and the warning limit of row 70 applies to it. Then the glossary and DEC-133 need one line each for it.
2. The names of the values of a value pick. DEC-135 gives the values in words: "the percentage, the units (used and total), or `none`". DEC-141 writes "units". No decision gives the exact texts. Proposal: `percentage`, `units` and `none`, the words of the decisions.
3. Which segments have options. DEC-135 says "each segment" and counts 8. My reading: a segment with options is each division of a pill after a divider. The first division has the icon and the title of the pill, so it has no options of its own. The 8 segments are then: branch, effort, fast, three reset segments, total and reloads. A user then cannot hide only the project name of the repo pill or only the model name. Proposal: Peter confirms this reading.
4. The value for "no icon" of a segment. DEC-135 writes "a Nerd Font name, or none", with no code marks, and DEC-141 says "The default icon of a segment is none". It is open if the value is the text `none` or an empty text. An empty text never counts as a stored value, so the options dialog then opens at each enable (RES-280, DEC-142). Proposal: the text `none`, as for a title. DEC-135 gives the icon of a pill no value `none`, and the table follows that.
5. The default title of the reloads segment. DEC-135 says that each default is the behavior of the script, and the script writes `auto` (script 724). DEC-133 rule 6 says that the word is `reloads`, in the place of `auto`. Proposal: `reloads`.
6. The fast segment. Its only content is the word `fast` (script 561). DEC-137 says that the titles of DEC-135 cover the label texts, and RES-278 lists `fast` as a label. So the word is the title, with the default `fast`. With the title `none` and no icon, the segment is empty. Proposal: the default `fast`; the spec says that a segment with no content does not show.
7. The icon of the credits pill in its form with no bar. The script shows the ring in the bar form and `nf-fa-check_circle` in the form with no bar (script 309, 732, 738). DEC-141 names such a rule only for the model pill: `progress` shows the ring with limit data, and the robot icon with none. Proposal: the same rule. `progress` shows the ring in the bar form and `nf-fa-check_circle` in the other form. A custom icon shows in the two forms. The credits pill gets no second icon option.
8. One warning limit for the usage pills. The script has one value for each usage pill (script 633), RES-278 proposes one key, and DEC-137 says "a usage pill has the level warning from 75%". But each other option of a usage pill is one key for each pill. Proposal: one key, `statuslineUsageWarningPercent`, as in the script.
9. The words "title" and "segment". The glossary calls the text after the icon a label: its entry Part lists "icon, label, bar, ring, number or time". DEC-135 and Peter's own words call it a title. The glossary also lists "segment" as a word to avoid for a pill, and has no entry for a division of a pill (DEC-132). 16 keys hold `Title`, and each segment key holds a segment word. Proposal: the keys keep `Title`, Peter's word. The domain-modeling skill then changes the entry Part and adds an entry for the division, before the keys are final.
10. An option that makes the mod draw over a person's own `statusLine` command. DEC-128 leaves the spec two ways: this option, or a move of the entry. RES-278 lists the option as candidate A2. No decision names it as an option, so the list does not have it. Proposal: no such option. The setup turns `statusline` on only after the person agrees to the switch, and the value `on` then covers the case (RES-278).

Points that I checked and that are not open:

- No key is longer than a limit of Claude Code. The docs name no limit for the length of a key or of a title. The longest key has 34 characters and the longest title has 42. A throwaway manifest with the 77 options passed `claude plugin validate` on Claude Code 2.1.334.
- Each pick value has 2 to 10 letters. The docs permit a label of 1 to 64 characters.
- No two keys differ only in the case of a letter. No two titles are the same.
- No two decisions give one option two kinds or two value lists. The differences that I found are points 4, 5 and 8.

## Findings
- Capability check: the skill `brain:source-driven-development` loaded through the host's skill tool. I apply its source and citation rules. Source: skill load in this session, checked 2026-12-01.
- Capability check: local file read works for the decisions, the research records and the script. Source: /Users/peterkloss/.claude/statusline.ts:1, checked 2026-12-01.
- Capability check: web read works. `curl` returned HTTP 200 for the docs page and for the name list of Nerd Fonts. Source: https://code.claude.com/docs/en/plugins/manifest-reference.md, checked 2026-12-01, last-modified: Wed, 02 Dec 2026 02:07:05 GMT.
- Each option is one flat key that the manifest declares. The decision gives the example `"statuslineContextBar": "off"` and says "The key names are for IDEA-022#10". Source: docs/decisions/DEC-142-statusline-options-are-declared-flat-keys.md:19, checked 2026-12-01.
- DEC-142 counts "about 79 options" and names DEC-135, DEC-136, DEC-137 and DEC-139 for the count. Source: docs/decisions/DEC-142-statusline-options-are-declared-flat-keys.md:16, checked 2026-12-01.
- A switch or a name is a pick, and a limit is a free number. A number option declares no `min` and no `max`. A switch holds the text `on` or `off`. Each option has a default. A title, an icon name and each other free text is a text with no list. Source: docs/decisions/DEC-134-statusline-option-kinds.md:15, :23-26, checked 2026-12-01.
- The options for the parts of a pill are: show the pill, the icon, the title after the icon, show the bar, the value after the bar, show a segment, the icon at the start of a segment and the title of a segment. Source: docs/decisions/DEC-135-statusline-options-for-the-parts-of-a-pill.md:21-28, checked 2026-12-01.
- "The default of each option is the behavior of the script of today." The ring has no option, and the format of the value in a segment has no option. Source: docs/decisions/DEC-135-statusline-options-for-the-parts-of-a-pill.md:30-33, checked 2026-12-01.
- DEC-135 says: "The agent's count is about 75 keys for 8 pills and 8 segments". Source: docs/decisions/DEC-135-statusline-options-for-the-parts-of-a-pill.md:39, checked 2026-12-01.
- Peter confirmed four readings for the options: the usage pills `5h` and `7d` have no "units" value; the default icon of a segment is none; the title of the folder pill, the repo pill and the model pill has the default `none`; in the model pill `progress` shows the ring with limit data and the robot icon with none. Source: docs/decisions/DEC-141-statusline-readings-confirmed.md:26-29, checked 2026-12-01.
- The value of an icon option is the name of the icon in the Nerd Fonts cheat sheet. The repo pill has one icon option for each state of the working tree. Source: docs/decisions/DEC-136-statusline-custom-icons.md:21, :23, checked 2026-12-01.
- The 9 states of the repo pill are: the main branch of a GitHub project, the main branch of another project, a branch, a linked worktree, a detached HEAD, a merge, a rebase, a bisect, and a cherry-pick or revert. "The default of each is the icon of today", and the worktree has `nf-cod-worktree_small`. Source: docs/decisions/DEC-136-statusline-custom-icons.md:37, checked 2026-12-01.
- A linked worktree shows `nf-cod-worktree_small` (U+EC7D) in the place of `nf-custom-folder_git`. Source: docs/decisions/DEC-122-worktree-icon.md:15, checked 2026-12-01.
- The limits of the levels are options. The read of the pull request number has a switch that is on by default. The colors and a second layout of the context pill are no options. Source: docs/decisions/DEC-137-statusline-limits-and-switches.md:15, checked 2026-12-01.
- DEC-137 says: "The titles of DEC-135 cover the label texts". Source: docs/decisions/DEC-137-statusline-limits-and-switches.md:20, checked 2026-12-01.
- A usage pill has the level warning from 75%. The credits pill has warning from 75% and critical from 90%. Two more options are `statusline` (default off) and the account data (default on). Source: docs/decisions/DEC-137-statusline-limits-and-switches.md:23, :25, checked 2026-12-01.
- The statusline is off until a person enables it, and an option of the plugin holds this state. The mod does not ask for the account data while the statusline is off. Source: docs/decisions/DEC-131-statusline-needs-the-font-and-claude-code.md:21, :26, checked 2026-12-01.
- The account data is on with no step by the person, and "An option can turn it off". Source: docs/decisions/DEC-125-account-data-in-the-mod.md:24, checked 2026-12-01.
- The context pill has warning from the smaller of 200,000 tokens and 50% of the context window, and critical from the smaller of 400,000 tokens and 80%. Source: docs/decisions/DEC-138-context-pill-level-rule.md:25-26, checked 2026-12-01.
- Each of the four limits of the context pill is an option, a free number, with the values of DEC-138 as the defaults. Source: docs/decisions/DEC-139-context-pill-limits-are-options.md:15, :22, checked 2026-12-01.
- The session-end message has one option, a switch that is on by default. The switch holds `on` or `off`, and "IDEA-022#10 sets its key". Source: docs/decisions/DEC-145-session-end-message-option.md:15, :22, checked 2026-12-01.
- The text of the session-end message is fixed in the mod and is no option. Source: docs/decisions/DEC-146-session-end-message-text.md:45, checked 2026-12-01.
- The word of the auto reload segment is `reloads`, in the place of `auto`. The decision names the segments `reloads` and `total` of the credits pill, the segment of the usage pill `7d`, the branch segment of the repo pill and the effort segment of the model pill. Source: docs/decisions/DEC-133-statusline-responsive-rules.md:29-32, checked 2026-12-01.
- DEC-128 leaves the spec two ways for the switch from a person's own command: "an option of the plugin that makes the mod draw over the command, or a move of the entry". Source: docs/decisions/DEC-128-existing-statusline-command-wins.md:25, checked 2026-12-01.
- The first version holds all pills. Source: docs/decisions/DEC-126-first-version-all-pills.md:15, checked 2026-12-01.
- The glossary lists "segment" as a word to avoid for a pill and has no entry for a division of a pill. Source: docs/decisions/DEC-132-statusline-words-in-the-glossary.md:26 and GLOSSARY.md:124, checked 2026-12-01.
- The glossary entry Part is "One piece of a pill: its icon, label, bar, ring, number or time". The entry Usage pill is "A pill with the label `5h` or `7d`". Source: GLOSSARY.md:141, :149, checked 2026-12-01.
- RES-278 proposes the keys `statusline`, `statuslineOverCommand`, `statuslineAccountData` and `statuslinePullRequest`, and one key `statuslineUsageWarning` for the limit of a usage pill. It lists the labels `5h`, `7d`, `spend`, `ctx`, `credits`, `fast`, `total`, `auto` and `of`. Source: docs/research/RES-278-statusline-option-candidates.md:111, :143-146, :157, checked 2026-12-01.
- RES-278 says of candidate A2 that it is not necessary when the setup turns the statusline on only after the person agrees to the switch. Source: docs/research/RES-278-statusline-option-candidates.md:174, checked 2026-12-01.
- An empty text never counts as a stored value, and the options dialog opens at an enable for each option that is not set. With a stored value for each option, no dialog opens. Source: docs/research/RES-280-statusline-many-options-in-the-ui.md:61-62, :70, checked 2026-12-01.
- The search of `/config` finds a row by its title, by its key and by a name in the list of a pick. Source: docs/research/RES-280-statusline-many-options-in-the-ui.md:50, checked 2026-12-01.
- A mod gets the usage limits as a list of `{ kind, percentUsed, resetsAt }` with the kinds `five_hour`, `seven_day` and `spend_limit`. The list has no amounts. Source: docs/research/RES-272-mod-inputs-for-the-pills.md:110, checked 2026-12-01.
- The script names its icons in comments: `nf-md-folder_outline` (U+F0256), `nf-md-robot_outline` (U+F167A), `nf-fa-check_circle` (U+F058), `nf-dev-git` (U+E702), `nf-cod-github` (U+EA84), `nf-dev-git_branch` (U+E725), `nf-custom-folder_git` (U+E5FB), `nf-dev-git_merge` (U+E727), `nf-dev-git_compare` (U+E728) and `nf-dev-git_commit` (U+E729). Source: /Users/peterkloss/.claude/statusline.ts:307-309, :313-319, checked 2026-12-01.
- The script gives each state of the working tree an icon: rebase and bisect the compare icon; cherry-pick, revert and a detached HEAD the commit icon; merge the merge icon; a worktree the worktree icon; the main branch the git logo; a branch the branch icon. The main branch of a GitHub project has the GitHub logo. Source: /Users/peterkloss/.claude/statusline.ts:321-331, :541, checked 2026-12-01.
- The name list of Nerd Fonts 3.5.0 has each of the 11 names at the code point that the script and DEC-122 give: `md-folder_outline` f0256, `md-robot_outline` f167a, `fa-check_circle` f058, `dev-git` e702, `cod-github` ea84, `dev-git_branch` e725, `custom-folder_git` e5fb, `cod-worktree_small` ec7d, `dev-git_merge` e727, `dev-git_compare` e728 and `dev-git_commit` e729. Source: https://raw.githubusercontent.com/ryanoasis/nerd-fonts/v3.5.0/glyphnames.json (METADATA version 3.5.0, date 2026-08-02), checked 2026-12-01.
- The folder pill is the folder icon and the folder name, with no title. Source: /Users/peterkloss/.claude/statusline.ts:531, checked 2026-12-01.
- The repo pill has two segments: the project with the state icon, and the branch with no icon and no title. Source: /Users/peterkloss/.claude/statusline.ts:537-545, checked 2026-12-01.
- The model pill starts with the ring when a limit percentage exists, and with the robot icon when none exists. Its segments are the model name, the effort level and the word `fast`. Source: /Users/peterkloss/.claude/statusline.ts:557-561, checked 2026-12-01.
- The ring is in the model pill, the context pill, the usage pills and the credits pill. Source: /Users/peterkloss/.claude/statusline.ts:493-494, checked 2026-12-01.
- A pill with a bar has the form: the icon or the ring, the label, the bar, the value, and then the segments. Source: /Users/peterkloss/.claude/statusline.ts:566-567, :613-626, checked 2026-12-01.
- The script makes one usage pill for each of `five_hour` (`5h`), `seven_day` (`7d`) and `spend_limit` (`spend`). Each one has the ring, the percentage as its value and the time to the reset as a second segment. A spend limit shows two amounts when the data has them. Source: /Users/peterkloss/.claude/statusline.ts:645-677, checked 2026-12-01.
- `USAGE_WARN_PCT` is 75, and it is the one limit of each usage pill. A usage pill never has the level critical. Source: /Users/peterkloss/.claude/statusline.ts:633, :658, checked 2026-12-01.
- `CREDITS_WARN` is 0.75 and `CREDITS_BAD` is 0.9. Source: /Users/peterkloss/.claude/statusline.ts:696-697, checked 2026-12-01.
- The credits pill has the segments `total` with an amount and `auto` with an amount. In its bar form it has the ring, the word `credits`, the bar and two amounts. In its other form it has the icon `ICON_CREDITS` and the word `credits`. Source: /Users/peterkloss/.claude/statusline.ts:723-724, :732, :737-738, checked 2026-12-01.
- The context pill has the ring, the label `ctx`, one bar and the value in tokens (used and the context window). Its limits in the script are 200,000 and 400,000 tokens, and 70% and 90% of the context window. Source: /Users/peterkloss/.claude/statusline.ts:763-766, :784, :789-795, checked 2026-12-01.
- "Keys are identifiers made of letters, digits, and underscores, and can't start with a digit." The section names no limit for the length of a key or of a title. Source: https://code.claude.com/docs/en/plugins/manifest-reference.md#user-configuration, checked 2026-12-01, last-modified: Wed, 02 Dec 2026 02:07:05 GMT.
- "Each option is a plain label of 1 to 64 characters". Source: https://code.claude.com/docs/en/plugins/manifest-reference.md#limit-a-field-to-fixed-options, checked 2026-12-01, last-modified: Wed, 02 Dec 2026 02:07:05 GMT.
- Claude Code gives each option to a hook process as `CLAUDE_PLUGIN_OPTION_<KEY>`, "with `<KEY>` uppercased". Source: https://code.claude.com/docs/en/plugins/manifest-reference.md#reference-a-saved-value, checked 2026-12-01, last-modified: Wed, 02 Dec 2026 02:07:05 GMT.
- A throwaway tool holds the 77 rows as data. It printed the table and the counts: 30 picks, 40 texts and 7 numbers with the spend pill, and 26, 36 and 7 without it. It found no key against the key rule, no two keys that differ only in case, no double title, no pick default outside its list and no empty default. The longest key is `statuslineRepoIconCherryPickRevert` with 34 characters, and the longest title has 42 characters. Source: local run of `bun /private/tmp/claude-501/-Users-peterkloss-Dev-ACMElabs-brain/9d9a0591-ec7c-4aba-9a43-100483f1193d/scratchpad/row58/scripts/options.ts`, checked 2026-12-01.
- A throwaway manifest with the 77 options passed `claude plugin validate` on Claude Code 2.1.334: `Validation passed with warnings`. The one warning of the manifest is about the author. The run had a throwaway `CLAUDE_CONFIG_DIR` and a dummy `ANTHROPIC_API_KEY`. Source: local run on /private/tmp/claude-501/-Users-peterkloss-Dev-ACMElabs-brain/9d9a0591-ec7c-4aba-9a43-100483f1193d/scratchpad/row58/plugin/.claude-plugin/plugin.json, checked 2026-12-01.

## Follow-ups
- The glossary has three gaps for the option list: one word for the text after an icon ("label" in the glossary, "title" in DEC-135), an entry for a division of a pill ("segment"), and the spend pill. They are for the domain-modeling skill (open points 1 and 9).
- If the spend pill stays, the hide order of DEC-133 needs a place for it.
- The spec says what the mod does with a value that the list does not cover: an empty text in an icon or a title option, `progress` in the icon of the folder pill, an icon name that the name list does not have (DEC-136), and a number that makes no sense (DEC-139).
- The spec says what a title `none` does in a step of DEC-133 that shows only the word of a segment.
- The description of each option and the order of the values in each pick list are for the manifest work.
- For IDEA-022#53: the list has 47 numbers and free texts, and none has an empty default. So the setup can store a value for each one.
- Side effect: the validate run wrote a `.claude.json` file and a `backups` folder into its throwaway config folder in the session scratchpad. It started no session and used no login. I changed no file under `~/.claude`.
- Side effect: two web reads with a generic client name: the manifest reference of the Claude Code docs and `glyphnames.json` of Nerd Fonts 3.5.0. The two files and the throwaway tool stay in the session scratchpad, in the folder `row58`.

## Next action
None.
