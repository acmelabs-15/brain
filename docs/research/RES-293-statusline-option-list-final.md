---
id: RES-293
status: resolved # in-progress | resolved
kind: task
from: IDEA-022#71 # a row (IDEA-NNN#NN, SPEC-NNN#NN), an idea or spec (IDEA-NNN, SPEC-NNN), or user
date: 2026-12-01
outcome: answered
---
# RES-293: The final list of the statusline options

## Question
What is the final list of the options of the Brain statusline, for Peter's last check in IDEA-022#10? The list is the draft of RES-286 with each change of DEC-163 applied, with the switch of DEC-152, complete and checked. This record decides nothing new.

## Answer
Completion condition (the sufficient answer), eight points:

1. One table with one row for each option, in the groups of RES-286. The columns are: the key, the title that `/config` shows, the kind, the values, the default, the decision record that is its source, and a mark for each option that stays visible in `/config` while the detail rows are hidden.
2. Each change of DEC-163 is in the table.
3. The switch of DEC-152 is in the table, with a key and a title by the naming pattern. The options that DEC-152 keeps visible have their mark.
4. The switch of DEC-145 is checked: it is in the list, it is a pick with `on` and `off`, it is on by default, and its key and title fit the pattern.
5. The counts: the total, the count for each kind and the count for each pill.
6. A list "Changes against RES-286".
7. A list "Choices of the agent".
8. The checks, each with its result.

The eight points are complete. Each check passed.

The list has 80 options: 31 picks, 40 free texts and 9 numbers. The draft of RES-286 had 77. Four keys are new, one key is removed and 16 keys have a new name. No default changed. 5 options stay visible in `/config`, and the mod hides the other 75 there while the new switch is off.

Peter must look at two things in his last check. Part 5 lists eight choices of the agent, which no decision record settles. Follow-up 1 is one sentence of DEC-163 that can be read in two ways.

### The naming pattern

Each key follows the pattern of RES-286. One part word changed: `Label` takes the place of `Title` (DEC-163, point 9).

```text
statusline + <Pill> + <Segment> + <Part>
statusline + <Pill> + <Level> + <Unit>      (a limit)
```

- The form is camelCase, with letters and digits only. Each key starts with `statusline`.
- The pill words are `Folder`, `Repo`, `Model`, `Context`, `Usage5h`, `Usage7d`, `Spend` and `Credits`.
- The segment words are `Branch`, `Effort`, `Fast`, `Reset`, `Total` and `Reloads`.
- The part words are `Icon`, `Label`, `Bar` and `Value`. A key with no part word is the switch that shows the pill or the segment. The key `statuslineContextBar` is the switch that shows the bar.
- An icon key of the repo pill has the state of the working tree after `Icon`.
- A limit key ends with the level (`Warning` or `Critical`) and the unit (`Percent` or `Tokens`).
- Five keys have no pill word: `statusline`, `statuslineAccountData`, `statuslinePullRequest`, `statuslineSessionEndMessage` and `statuslineAllRows`. Each one is a switch, and its words name the thing that the switch turns on.
- The title has the words of the key in the same order, in lower case after `Statusline`.

### 1. The table

How to read the table:

- Kind: a pick is a text with a fixed list of values. A free text has no list. A number is a free number with no `min` and no `max` (DEC-134).
- Values: a Nerd Font name is a name of the Nerd Fonts cheat sheet, such as `nf-cod-worktree_small` (DEC-136). `progress` is the ring, and only a pill that can have the ring takes it. `none` is the text for no icon and for no label.
- Source: the decision records. A number in brackets after DEC-163 is the point of that record. `script N` is line N of `/Users/peterkloss/.claude/statusline.ts`, the script of today, as RES-286 gives it. `not the script` means that a decision gives the default and the script has a different value.
- Visible: `yes` marks an option that stays visible in `/config` while the detail rows are hidden (DEC-152). The mod hides each other row there while `statuslineAllRows` is `off`.
- The table gives `on` first for each switch. The order of the values in a pick list is a point for the manifest work.

| # | Group | Key | Title in `/config` | Kind | Values | Default | Source | Visible |
|---|---|---|---|---|---|---|---|---|
| 1 | Main switches | `statusline` | Statusline | pick | `on`, `off` | `off` | DEC-131, DEC-137, DEC-163 (10) | yes |
| 2 | Main switches | `statuslineAccountData` | Statusline account data | pick | `on`, `off` | `on` | DEC-125, DEC-137 | yes |
| 3 | Main switches | `statuslinePullRequest` | Statusline pull request | pick | `on`, `off` | `on` | DEC-137, DEC-127 | yes |
| 4 | Folder pill | `statuslineFolder` | Statusline folder | pick | `on`, `off` | `on` | DEC-135; script 531 |  |
| 5 | Folder pill | `statuslineFolderIcon` | Statusline folder icon | free text | a Nerd Font name, or `none` | `nf-md-folder_outline` | DEC-135, DEC-136, DEC-163 (4); script 307 |  |
| 6 | Folder pill | `statuslineFolderLabel` | Statusline folder label | free text | a text, or `none` | `none` | DEC-135, DEC-141, DEC-163 (9); script 531 |  |
| 7 | Repo pill | `statuslineRepo` | Statusline repo | pick | `on`, `off` | `on` | DEC-135; script 545 |  |
| 8 | Repo pill | `statuslineRepoIconGithubMain` | Statusline repo icon GitHub main | free text | a Nerd Font name, or `none` | `nf-cod-github` | DEC-136, DEC-163 (4); script 314, 541 |  |
| 9 | Repo pill | `statuslineRepoIconMain` | Statusline repo icon main | free text | a Nerd Font name, or `none` | `nf-dev-git` | DEC-136, DEC-163 (4); script 313, 329 |  |
| 10 | Repo pill | `statuslineRepoIconBranch` | Statusline repo icon branch | free text | a Nerd Font name, or `none` | `nf-dev-git_branch` | DEC-136, DEC-163 (4); script 315, 330 |  |
| 11 | Repo pill | `statuslineRepoIconWorktree` | Statusline repo icon worktree | free text | a Nerd Font name, or `none` | `nf-cod-worktree_small` | DEC-136, DEC-122, DEC-163 (4); not the script (316, 328) |  |
| 12 | Repo pill | `statuslineRepoIconDetached` | Statusline repo icon detached | free text | a Nerd Font name, or `none` | `nf-dev-git_commit` | DEC-136, DEC-163 (4); script 319, 327 |  |
| 13 | Repo pill | `statuslineRepoIconMerge` | Statusline repo icon merge | free text | a Nerd Font name, or `none` | `nf-dev-git_merge` | DEC-136, DEC-163 (4); script 317, 323 |  |
| 14 | Repo pill | `statuslineRepoIconRebase` | Statusline repo icon rebase | free text | a Nerd Font name, or `none` | `nf-dev-git_compare` | DEC-136, DEC-163 (4); script 318, 322 |  |
| 15 | Repo pill | `statuslineRepoIconBisect` | Statusline repo icon bisect | free text | a Nerd Font name, or `none` | `nf-dev-git_compare` | DEC-136, DEC-163 (4); script 318, 326 |  |
| 16 | Repo pill | `statuslineRepoIconCherryPickRevert` | Statusline repo icon cherry-pick or revert | free text | a Nerd Font name, or `none` | `nf-dev-git_commit` | DEC-136, DEC-163 (4); script 319, 324-325 |  |
| 17 | Repo pill | `statuslineRepoLabel` | Statusline repo label | free text | a text, or `none` | `none` | DEC-135, DEC-141, DEC-163 (9); script 542 |  |
| 18 | Model pill | `statuslineModel` | Statusline model | pick | `on`, `off` | `on` | DEC-135; script 561 |  |
| 19 | Model pill | `statuslineModelIcon` | Statusline model icon | free text | a Nerd Font name, `progress`, or `none` | `progress` | DEC-135, DEC-141, DEC-163 (4); script 559 |  |
| 20 | Model pill | `statuslineModelLabel` | Statusline model label | free text | a text, or `none` | `none` | DEC-135, DEC-141, DEC-163 (9); script 561 |  |
| 21 | Context pill | `statuslineContext` | Statusline context | pick | `on`, `off` | `on` | DEC-135; script 796 |  |
| 22 | Context pill | `statuslineContextIcon` | Statusline context icon | free text | a Nerd Font name, `progress`, or `none` | `progress` | DEC-135, DEC-163 (4); script 784 |  |
| 23 | Context pill | `statuslineContextLabel` | Statusline context label | free text | a text, or `none` | `ctx` | DEC-135, DEC-163 (9); script 789 |  |
| 24 | Context pill | `statuslineContextBar` | Statusline context bar | pick | `on`, `off` | `on` | DEC-135; script 789-795 |  |
| 25 | Context pill | `statuslineContextValue` | Statusline context value | pick | `percentage`, `units`, `none` | `units` | DEC-135, DEC-163 (2); script 795 |  |
| 26 | Usage pill `5h` | `statuslineUsage5h` | Statusline usage 5h | pick | `on`, `off` | `on` | DEC-135; script 666 |  |
| 27 | Usage pill `5h` | `statuslineUsage5hIcon` | Statusline usage 5h icon | free text | a Nerd Font name, `progress`, or `none` | `progress` | DEC-135, DEC-163 (4); script 668 |  |
| 28 | Usage pill `5h` | `statuslineUsage5hLabel` | Statusline usage 5h label | free text | a text, or `none` | `5h` | DEC-135, DEC-163 (9); script 646 |  |
| 29 | Usage pill `5h` | `statuslineUsage5hBar` | Statusline usage 5h bar | pick | `on`, `off` | `on` | DEC-135; script 623 |  |
| 30 | Usage pill `5h` | `statuslineUsage5hValue` | Statusline usage 5h value | pick | `percentage`, `none` | `percentage` | DEC-135, DEC-141, DEC-163 (2); script 659-665 |  |
| 31 | Usage pill `7d` | `statuslineUsage7d` | Statusline usage 7d | pick | `on`, `off` | `on` | DEC-135; script 666 |  |
| 32 | Usage pill `7d` | `statuslineUsage7dIcon` | Statusline usage 7d icon | free text | a Nerd Font name, `progress`, or `none` | `progress` | DEC-135, DEC-163 (4); script 668 |  |
| 33 | Usage pill `7d` | `statuslineUsage7dLabel` | Statusline usage 7d label | free text | a text, or `none` | `7d` | DEC-135, DEC-163 (9); script 647 |  |
| 34 | Usage pill `7d` | `statuslineUsage7dBar` | Statusline usage 7d bar | pick | `on`, `off` | `on` | DEC-135; script 623 |  |
| 35 | Usage pill `7d` | `statuslineUsage7dValue` | Statusline usage 7d value | pick | `percentage`, `none` | `percentage` | DEC-135, DEC-141, DEC-163 (2); script 659-665 |  |
| 36 | Spend pill | `statuslineSpend` | Statusline spend | pick | `on`, `off` | `on` | DEC-163 (1), DEC-135; script 666 |  |
| 37 | Spend pill | `statuslineSpendIcon` | Statusline spend icon | free text | a Nerd Font name, `progress`, or `none` | `progress` | DEC-163 (1, 4), DEC-135; script 668 |  |
| 38 | Spend pill | `statuslineSpendLabel` | Statusline spend label | free text | a text, or `none` | `spend` | DEC-163 (1, 9), DEC-135; script 648 |  |
| 39 | Spend pill | `statuslineSpendBar` | Statusline spend bar | pick | `on`, `off` | `on` | DEC-163 (1), DEC-135; script 623 |  |
| 40 | Spend pill | `statuslineSpendValue` | Statusline spend value | pick | `percentage`, `none` | `percentage` | DEC-163 (1, 2), DEC-135; script 659-665 |  |
| 41 | Credits pill | `statuslineCredits` | Statusline credits | pick | `on`, `off` | `on` | DEC-135; script 698-741 |  |
| 42 | Credits pill | `statuslineCreditsIcon` | Statusline credits icon | free text | a Nerd Font name, `progress`, or `none` | `progress` | DEC-135, DEC-163 (7); script 732, 738 |  |
| 43 | Credits pill | `statuslineCreditsLabel` | Statusline credits label | free text | a text, or `none` | `credits` | DEC-135, DEC-163 (9); script 732, 737 |  |
| 44 | Credits pill | `statuslineCreditsBar` | Statusline credits bar | pick | `on`, `off` | `on` | DEC-135; script 732 |  |
| 45 | Credits pill | `statuslineCreditsValue` | Statusline credits value | pick | `percentage`, `units`, `none` | `units` | DEC-135, DEC-163 (2); script 732 |  |
| 46 | Repo pill, branch segment | `statuslineRepoBranch` | Statusline repo branch | pick | `on`, `off` | `on` | DEC-135, DEC-163 (3); script 543 |  |
| 47 | Repo pill, branch segment | `statuslineRepoBranchIcon` | Statusline repo branch icon | free text | a Nerd Font name, or `none` | `none` | DEC-135, DEC-141, DEC-163 (4); script 543 |  |
| 48 | Repo pill, branch segment | `statuslineRepoBranchLabel` | Statusline repo branch label | free text | a text, or `none` | `none` | DEC-135, DEC-163 (9); script 543 |  |
| 49 | Model pill, effort segment | `statuslineModelEffort` | Statusline model effort | pick | `on`, `off` | `on` | DEC-135, DEC-163 (3); script 561 |  |
| 50 | Model pill, effort segment | `statuslineModelEffortIcon` | Statusline model effort icon | free text | a Nerd Font name, or `none` | `none` | DEC-135, DEC-141, DEC-163 (4); script 561 |  |
| 51 | Model pill, effort segment | `statuslineModelEffortLabel` | Statusline model effort label | free text | a text, or `none` | `none` | DEC-135, DEC-163 (9); script 561 |  |
| 52 | Model pill, fast segment | `statuslineModelFast` | Statusline model fast | pick | `on`, `off` | `on` | DEC-135, DEC-163 (3); script 561 |  |
| 53 | Model pill, fast segment | `statuslineModelFastIcon` | Statusline model fast icon | free text | a Nerd Font name, or `none` | `none` | DEC-135, DEC-141, DEC-163 (4, 6); script 561 |  |
| 54 | Model pill, fast segment | `statuslineModelFastLabel` | Statusline model fast label | free text | a text, or `none` | `fast` | DEC-135, DEC-137, DEC-163 (6, 9); script 561 |  |
| 55 | Usage pill `5h`, reset segment | `statuslineUsage5hReset` | Statusline usage 5h reset | pick | `on`, `off` | `on` | DEC-135, DEC-163 (3); script 656, 673 |  |
| 56 | Usage pill `5h`, reset segment | `statuslineUsage5hResetIcon` | Statusline usage 5h reset icon | free text | a Nerd Font name, or `none` | `none` | DEC-135, DEC-141, DEC-163 (4); script 656, 673 |  |
| 57 | Usage pill `5h`, reset segment | `statuslineUsage5hResetLabel` | Statusline usage 5h reset label | free text | a text, or `none` | `none` | DEC-135, DEC-163 (9); script 656 |  |
| 58 | Usage pill `7d`, reset segment | `statuslineUsage7dReset` | Statusline usage 7d reset | pick | `on`, `off` | `on` | DEC-135, DEC-163 (3); script 656, 673 |  |
| 59 | Usage pill `7d`, reset segment | `statuslineUsage7dResetIcon` | Statusline usage 7d reset icon | free text | a Nerd Font name, or `none` | `none` | DEC-135, DEC-141, DEC-163 (4); script 656, 673 |  |
| 60 | Usage pill `7d`, reset segment | `statuslineUsage7dResetLabel` | Statusline usage 7d reset label | free text | a text, or `none` | `none` | DEC-135, DEC-163 (9); script 656 |  |
| 61 | Spend pill, reset segment | `statuslineSpendReset` | Statusline spend reset | pick | `on`, `off` | `on` | DEC-163 (1, 3), DEC-135; script 656, 673 |  |
| 62 | Spend pill, reset segment | `statuslineSpendResetIcon` | Statusline spend reset icon | free text | a Nerd Font name, or `none` | `none` | DEC-163 (1, 4), DEC-135, DEC-141; script 656, 673 |  |
| 63 | Spend pill, reset segment | `statuslineSpendResetLabel` | Statusline spend reset label | free text | a text, or `none` | `none` | DEC-163 (1, 9), DEC-135; script 656 |  |
| 64 | Credits pill, total segment | `statuslineCreditsTotal` | Statusline credits total | pick | `on`, `off` | `on` | DEC-135, DEC-163 (3); script 723 |  |
| 65 | Credits pill, total segment | `statuslineCreditsTotalIcon` | Statusline credits total icon | free text | a Nerd Font name, or `none` | `none` | DEC-135, DEC-141, DEC-163 (4); script 723 |  |
| 66 | Credits pill, total segment | `statuslineCreditsTotalLabel` | Statusline credits total label | free text | a text, or `none` | `total` | DEC-135, DEC-133, DEC-163 (9); script 723 |  |
| 67 | Credits pill, reloads segment | `statuslineCreditsReloads` | Statusline credits reloads | pick | `on`, `off` | `on` | DEC-135, DEC-163 (3); script 724 |  |
| 68 | Credits pill, reloads segment | `statuslineCreditsReloadsIcon` | Statusline credits reloads icon | free text | a Nerd Font name, or `none` | `none` | DEC-135, DEC-141, DEC-163 (4); script 724 |  |
| 69 | Credits pill, reloads segment | `statuslineCreditsReloadsLabel` | Statusline credits reloads label | free text | a text, or `none` | `reloads` | DEC-163 (5, 9), DEC-133; not the script (724: `auto`) |  |
| 70 | Limits | `statuslineUsage5hWarningPercent` | Statusline usage 5h warning percent | number | a number, in percent | `75` | DEC-163 (8), DEC-137; script 633, 658 |  |
| 71 | Limits | `statuslineUsage7dWarningPercent` | Statusline usage 7d warning percent | number | a number, in percent | `75` | DEC-163 (8), DEC-137; script 633, 658 |  |
| 72 | Limits | `statuslineSpendWarningPercent` | Statusline spend warning percent | number | a number, in percent | `75` | DEC-163 (1, 8), DEC-137; script 633, 658 |  |
| 73 | Limits | `statuslineCreditsWarningPercent` | Statusline credits warning percent | number | a number, in percent | `75` | DEC-137; script 696 |  |
| 74 | Limits | `statuslineCreditsCriticalPercent` | Statusline credits critical percent | number | a number, in percent | `90` | DEC-137; script 697 |  |
| 75 | Limits | `statuslineContextWarningTokens` | Statusline context warning tokens | number | a number, in tokens | `200000` | DEC-138, DEC-139; script 763 |  |
| 76 | Limits | `statuslineContextCriticalTokens` | Statusline context critical tokens | number | a number, in tokens | `400000` | DEC-138, DEC-139; script 764 |  |
| 77 | Limits | `statuslineContextWarningPercent` | Statusline context warning percent | number | a number, in percent | `50` | DEC-138, DEC-139; not the script (765: 70) |  |
| 78 | Limits | `statuslineContextCriticalPercent` | Statusline context critical percent | number | a number, in percent | `80` | DEC-138, DEC-139; not the script (766: 90) |  |
| 79 | Message of DEC-143 | `statuslineSessionEndMessage` | Statusline session-end message | pick | `on`, `off` | `on` | DEC-143, DEC-145 | yes |
| 80 | Rows of `/config` | `statuslineAllRows` | Statusline all rows | pick | `on`, `off` | `off` | DEC-152 | yes |

Notes on the table:

- No default is an empty text. So the setup can store a value for each option (RES-280, IDEA-022#53). The list has 49 free texts and numbers.
- Seven defaults do not come from the script, and a decision gives each one: `statusline` (DEC-131), the worktree icon (DEC-122), the two shares of the context window (DEC-138), the label `reloads` (DEC-133, DEC-163), the session-end message (DEC-145) and `statuslineAllRows` (DEC-152).
- The repo pill has no single icon option. Its 9 icon options take that place (DEC-136). Cherry-pick and revert share one option.
- A usage pill and the spend pill have only the level warning, so each has one limit key. The credits pill and the context pill have a limit for warning and a limit for critical.
- These things are no options: the text of the session-end message (DEC-146); the ring, the format of a value in a segment, the colors and the layout of the context pill (DEC-135, DEC-137); the responsive rules (DEC-133, DEC-140); the request rates (DEC-156); the age limits (DEC-157).
- The list has no option that makes the mod draw over a person's own `statusLine` command (DEC-163, point 10).
- DEC-158, DEC-159, DEC-160, DEC-161 and DEC-162 add no option, and the list has no key for them.

### 2. The counts

The list has 80 options. DEC-142 says "about 79" and DEC-152 says "about 80".

| Kind | RES-286 | This list |
|---|---|---|
| Pick | 30 | 31 |
| Free text | 40 | 40 |
| Number | 7 | 9 |
| Total | 77 | 80 |

The 31 picks are 26 switches and 5 value picks. The switches are: 3 main switches, 8 pill switches, 5 bar switches, 8 segment switches, the switch of the session-end message and the switch for the rows of `/config`. The 40 free texts are 16 pill icons, 8 pill labels, 8 segment icons and 8 segment labels. The 9 numbers are 6 limits for the level warning and 3 limits for the level critical.

| Pill | Picks | Free texts | Numbers | Total |
|---|---|---|---|---|
| No pill: the 3 main switches, the session-end message and the rows of `/config` | 5 | 0 | 0 | 5 |
| Folder pill | 1 | 2 | 0 | 3 |
| Repo pill, with its branch segment | 2 | 12 | 0 | 14 |
| Model pill, with its effort segment and its fast segment | 3 | 6 | 0 | 9 |
| Context pill, with its 4 limits | 3 | 2 | 4 | 9 |
| Usage pill `5h`, with its reset segment and its warning limit | 4 | 4 | 1 | 9 |
| Usage pill `7d`, with its reset segment and its warning limit | 4 | 4 | 1 | 9 |
| Spend pill, with its reset segment and its warning limit | 4 | 4 | 1 | 9 |
| Credits pill, with its 2 segments and its 2 limits | 5 | 6 | 2 | 13 |
| Total | 31 | 40 | 9 | 80 |

In `/config`, 5 rows stay visible and 75 rows are detail rows.

### 3. The switch of DEC-152 and the switch of DEC-145

The switch of DEC-152 is row 80. Its key and its title are a choice of the agent (part 5).

| Point | Value |
|---|---|
| Key | `statuslineAllRows` |
| Title | Statusline all rows |
| Kind and values | a pick, `on` or `off` |
| Default | `off` |
| What `on` does | `/config` shows each row of the statusline. |

DEC-152 keeps five options visible. Each one has `yes` in the column Visible.

| Row | Key | What DEC-152 calls it |
|---|---|---|
| 1 | `statusline` | the statusline |
| 2 | `statuslineAccountData` | the account data |
| 3 | `statuslinePullRequest` | the read of the pull request number |
| 79 | `statuslineSessionEndMessage` | the session-end note |
| 80 | `statuslineAllRows` | the switch that shows all rows |

The check of the switch of DEC-145:

| Point of the check | Result |
|---|---|
| It is in the list. | Yes, row 79. |
| It is a pick with `on` and `off`. | Yes. |
| It is on by default. | Yes, the default is `on`. |
| Its key fits the pattern. | Yes. `statuslineSessionEndMessage` has no pill word and no part word, so it is a switch, as `statuslineAccountData` is. |
| Its title fits the pattern. | Yes. "Statusline session-end message" has the words of the key in the same order. |

One point for Peter: the key says `Message`, and two decisions call the thing a note (part 5, choice 6).

### 4. Changes against RES-286

New keys (4):

- `statuslineUsage5hWarningPercent`, a number with the default 75 (DEC-163, point 8).
- `statuslineUsage7dWarningPercent`, a number with the default 75 (DEC-163, point 8).
- `statuslineSpendWarningPercent`, a number with the default 75 (DEC-163, points 1 and 8).
- `statuslineAllRows`, a pick with `on` and `off` and the default `off` (DEC-152).

Removed keys (1):

- `statuslineUsageWarningPercent`. The three keys above take its place (DEC-163, point 8).

Renamed keys (16), each by DEC-163, point 9. In each title the word "label" takes the place of "title".

| Key of RES-286 | Key of this list |
|---|---|
| `statuslineFolderTitle` | `statuslineFolderLabel` |
| `statuslineRepoTitle` | `statuslineRepoLabel` |
| `statuslineModelTitle` | `statuslineModelLabel` |
| `statuslineContextTitle` | `statuslineContextLabel` |
| `statuslineUsage5hTitle` | `statuslineUsage5hLabel` |
| `statuslineUsage7dTitle` | `statuslineUsage7dLabel` |
| `statuslineSpendTitle` | `statuslineSpendLabel` |
| `statuslineCreditsTitle` | `statuslineCreditsLabel` |
| `statuslineRepoBranchTitle` | `statuslineRepoBranchLabel` |
| `statuslineModelEffortTitle` | `statuslineModelEffortLabel` |
| `statuslineModelFastTitle` | `statuslineModelFastLabel` |
| `statuslineUsage5hResetTitle` | `statuslineUsage5hResetLabel` |
| `statuslineUsage7dResetTitle` | `statuslineUsage7dResetLabel` |
| `statuslineSpendResetTitle` | `statuslineSpendResetLabel` |
| `statuslineCreditsTotalTitle` | `statuslineCreditsTotalLabel` |
| `statuslineCreditsReloadsTitle` | `statuslineCreditsReloadsLabel` |

Changed value lists (16), each by DEC-163, point 4. Each icon option of a pill now also takes `none`.

- `statuslineFolderIcon`: was a Nerd Font name. Now a Nerd Font name, or `none`.
- The 9 icon options of the repo pill, `statuslineRepoIconGithubMain` to `statuslineRepoIconCherryPickRevert` (rows 8 to 16): was a Nerd Font name. Now a Nerd Font name, or `none`.
- `statuslineModelIcon`, `statuslineContextIcon`, `statuslineUsage5hIcon`, `statuslineUsage7dIcon` and `statuslineSpendIcon`: was a Nerd Font name, or `progress`. Now a Nerd Font name, `progress`, or `none`.
- `statuslineCreditsIcon`: the same change, by DEC-163, points 4 and 7.

Changed defaults: none. The tool compared each kept key with the manifest of RES-286: no default, no pick list and no title of a kept key changed.

Open points of RES-286 that DEC-163 confirmed with no change of a row:

- The 8 options of the spend pill stay (point 1). The words "OP 1" are gone from its groups.
- The value names `percentage`, `units` and `none` (point 2).
- The 8 segments with options (point 3).
- The text `none` for no icon of a segment (point 4).
- The default label `reloads` (point 5).
- The default label `fast` and no icon by default for the fast segment (point 6).
- One icon option for the credits pill, with the default `progress` (point 7).
- No option for a person's own `statusLine` command (point 10).

Changes of the form:

- The kind word "text" is now "free text".
- The table has the new column Visible.
- The column Source names DEC-163 with its point for each row that DEC-163 touches.
- The group Limits has 9 rows in the place of 7. The new group Rows of `/config` has the one row of DEC-152.

### 5. Choices of the agent

No decision record settles these eight details. Peter can change each one in his last check.

1. The key and the title of the switch of DEC-152 are `statuslineAllRows` and "Statusline all rows". Why: a key with no part word is a switch that shows the thing that it names, and the test of RES-290 used this title.
2. The switch of DEC-152 is the last row, in a group of its own. Why: each row of RES-286 keeps its place; the order of the rows in the manifest is for the manifest work.
3. The three warning limit keys are `statuslineUsage5hWarningPercent`, `statuslineUsage7dWarningPercent` and `statuslineSpendWarningPercent`. Why: the pill word, then the level and the unit, as the limit keys of the credits pill.
4. The three warning limit keys are the first rows of the group Limits. Why: the removed key had that place.
5. Each of the 9 icon options of the repo pill takes `none`. Why: DEC-163 says "each pill icon takes `none`", and the 9 options are the icon of the repo pill (DEC-136). A user can then hide the icon of one state, for example of a rebase.
6. The key `statuslineSessionEndMessage` keeps the word `Message` of RES-286. Why: DEC-145 and DEC-146 say "session-end message". DEC-144 and DEC-152 say "note", the test of RES-290 used the title "Statusline session-end note", and the glossary has no entry.
7. The spend pill keeps the group name "Spend pill" and the pill word `Spend` of RES-286. Why: DEC-163 uses the name "spend pill", and it also says that the spend pill is a usage pill. The other choice is `UsageSpend`.
8. The value list of `statuslineSpendValue` is `percentage` and `none`, with no `units`, as in RES-286. Why: DEC-163 gives the spend pill "the 8 options of a usage pill", and a mod gets only a percentage for this limit (RES-272). DEC-141 names only `5h` and `7d` for this rule.

### 6. The checks

Each check ran on the 80 rows as data, in a throwaway tool. The table in this record is the output of that tool.

| # | Check | Result |
|---|---|---|
| 1 | No two keys are equal, and no two keys differ only in the case of a letter. | Pass. 80 keys, 0 equal, 0 that differ only in case. |
| 2 | No two titles are equal. | Pass. 80 titles, 0 equal, 0 that differ only in case. |
| 3 | Each default of a pick is in its value list. | Pass. 31 picks, 0 defaults outside the list. Each pick has 2 or 3 values. |
| 4 | Each number option has a default and declares no `min` and no `max` (DEC-134). | Pass. 9 number fields in the written manifest: each default is a number, and 0 fields have `min` or `max`. |
| 5 | Each key starts with `statusline`. | Pass. Each title also starts with `Statusline`. |
| 6 | A throwaway manifest with the 80 options passes `claude plugin validate`. | Pass, on Claude Code 2.1.334: `Validation passed with warnings`, exit code 0. |
| 7 | Control for check 6: a copy of the manifest with two wrong fields fails. | Pass. The command found 3 errors and ended with `Validation failed`, exit code 1. |
| 8 | Each title has the words of its key in the same order. | Pass, 80 of 80. The compare ignores the case, the spaces, a hyphen and the word "or". |
| 9 | No key and no title has the word "title". | Pass. 16 keys end with `Label`. |
| 10 | Each default has the type of its field (DEC-142). | Pass. 71 text defaults and 9 number defaults. No default is empty. |
| 11 | Each key follows the key rule of the docs that RES-286 quotes: letters, digits and underscores, and no digit at the start. | Pass. Each key is camelCase with letters and digits only. |
| 12 | The list has no key for DEC-156 to DEC-162. | Pass. A search of the keys for the words of these records found only `statuslinePullRequest`, which is the switch of DEC-137. |
| 13 | The list has no key for a draw over a person's own `statusLine` command. | Pass. |

The warnings of check 6 are not about the options. One is about the author of the manifest. The command also lists three points for a submit to the plugin directory: no README, no LICENSE and no icon in the throwaway folder. It says that these points "do not change the result".

The longest key is `statuslineRepoIconCherryPickRevert` with 34 characters. The longest title is "Statusline repo icon cherry-pick or revert" with 42 characters. The two are the same as in RES-286.

`claude plugin validate` does not check that a default has the type of its field (RES-278, as DEC-142 says). Check 10 covers that point for this list. The repo test of DEC-142 is still a task for the spec.

## Findings
- Records read in full: RES-286; DEC-163; DEC-134, DEC-135, DEC-136, DEC-137, DEC-139, DEC-141, DEC-142, DEC-145 and DEC-152; DEC-156 to DEC-162; the part "The mod and its statusline" of the glossary. I also read the parts for sessions 2 and 3 of the test rules. Source: docs/decisions/DEC-163-option-list-open-points.md:1, GLOSSARY.md:112 and /Users/peterkloss/Dev/ACMElabs/brain-statusline-scratch/README.md:20 and :33, checked 2026-12-01.
- DEC-163 gives the result of each of the 10 open points. The spend pill "has the 8 options of a usage pill". The values are `percentage`, `units` and `none`. "No icon" is the text `none`, "for a segment and for a pill". Source: docs/decisions/DEC-163-option-list-open-points.md:21-24, checked 2026-12-01.
- The default label of the auto reload segment is `reloads`. The fast segment "has no content of its own", `fast` is its label, and its icon option has no icon by default. Source: docs/decisions/DEC-163-option-list-open-points.md:25-26, checked 2026-12-01.
- The credits pill has one icon option "with the same values as each other pill: `none`, an icon name, or `progress`". Source: docs/decisions/DEC-163-option-list-open-points.md:27, checked 2026-12-01.
- For the warning limit of the usage pills, DEC-163 says: "No shared key. Each of `5h`, `7d` and `spend` has its own warning limit key, with the default 75". Source: docs/decisions/DEC-163-option-list-open-points.md:28, checked 2026-12-01.
- "The text after an icon is a "label", and the keys say `Label`." The list gets no option that makes the mod draw over a person's own `statusLine` command. Source: docs/decisions/DEC-163-option-list-open-points.md:29-30, checked 2026-12-01.
- DEC-163 names the changes of the draft: "16 keys get `Label` in the place of `Title`; the one key `statuslineUsageWarningPercent` becomes three keys; each pill icon takes `none`. The list also gets the switch of DEC-152". The model pill keeps the icon value `progress`. Source: docs/decisions/DEC-163-option-list-open-points.md:42, :44, checked 2026-12-01.
- DEC-163 names no key for the three warning limits. Source: docs/decisions/DEC-163-option-list-open-points.md:28, :41-42, checked 2026-12-01.
- The mod hides the detail rows in `/config` and keeps the main switches. "The main switches are the statusline, the account data, the read of the pull request number and the session-end note". Source: docs/decisions/DEC-152-config-menu-hides-the-detail-rows.md:15, checked 2026-12-01.
- For the switch that shows all rows, DEC-152 says: "The switch that shows all rows is one more option, a pick with `on` and `off`, off by default (DEC-134). IDEA-022#10 sets its key". Source: docs/decisions/DEC-152-config-menu-hides-the-detail-rows.md:22, checked 2026-12-01.
- The test plugin of RES-290 had the pick `showAllRows` with the title `Statusline all rows`. With the switch off, `/config` showed the rows `Statusline`, `Statusline account data`, `Statusline pull request`, `Statusline session-end note` and `Statusline all rows`. Source: docs/research/RES-290-config-rows-shown-by-a-switch.md:156-157, checked 2026-12-01.
- The session-end message has one option, a switch that is on by default. "The switch holds the text `on` or `off` (DEC-134). IDEA-022#10 sets its key". Source: docs/decisions/DEC-145-session-end-message-option.md:15, :22, checked 2026-12-01.
- A number option declares no `min` and no `max`. A switch holds the text `on` or `off`. Each option has a default. Source: docs/decisions/DEC-134-statusline-option-kinds.md:23-25, checked 2026-12-01.
- Each option is one flat key that the manifest declares. The spec needs a repo test: "each default has the type of its field, and each pick default is in its list". Source: docs/decisions/DEC-142-statusline-options-are-declared-flat-keys.md:19, :35, checked 2026-12-01.
- The glossary entry Segment is "One division of a pill after a divider". The entry Part lists "its icon, label, bar, ring, number or time" and has "title (for a label)" as a word to avoid. The entry Usage pill names only the labels `5h` and `7d`. Source: GLOSSARY.md:140-141, :148-154, checked 2026-12-01.
- "The rates are constants of the mod and no options". "The age limits are constants of the mod and no options". Source: docs/decisions/DEC-156-account-data-request-rates.md:46 and docs/decisions/DEC-157-pills-with-no-account-data.md:50, checked 2026-12-01.
- DEC-158 (the fixed font name), DEC-159 (each icon in the font), DEC-160 (Apple Terminal), DEC-161 (the two renderers) and DEC-162 (the task list) name no option. Source: docs/decisions/DEC-158-statusline-font-fixed-name.md:21, docs/decisions/DEC-159-each-icon-in-the-statusline-font.md:21-22, docs/decisions/DEC-160-apple-terminal-in-the-first-version.md:19, docs/decisions/DEC-161-statusline-in-both-renderers.md:21-22 and docs/decisions/DEC-162-task-list-cut-is-a-known-limit.md:19, checked 2026-12-01.
- A spot check of the script: the icon names, the labels `5h`, `7d` and `spend`, the words `fast`, `total` and `auto`, and the limits 75, 0.75, 0.9, 200,000 and 400,000 are at the lines that RES-286 gives. Source: /Users/peterkloss/.claude/statusline.ts:307-330, :561, :633, :646-648, :696-697, :723-724, :763-764, checked 2026-12-01.
- A throwaway tool holds the 80 rows as data. It printed the table and the counts: 31 picks, 40 free texts and 9 numbers; 26 switches and 5 value picks; the count for each pill of part 2. It printed 0 for each check of part 6. Source: local run of `bun /private/tmp/claude-501/-Users-peterkloss-Dev-ACMElabs-brain/07143c76-8825-4897-b5ff-cfd87e691a4f/scratchpad/row71/scripts/options.ts`, output in `/private/tmp/claude-501/-Users-peterkloss-Dev-ACMElabs-brain/07143c76-8825-4897-b5ff-cfd87e691a4f/scratchpad/row71/out.txt`, checked 2026-12-01.
- The tool compared the 80 rows with the throwaway manifest of RES-286, which has 77 fields: 4 new keys, 1 removed key, 16 keys with `Label` in the place of `Title`, and 0 changes of a type, a default, a pick list or a title of a kept key. Source: the same run, against /Users/peterkloss/Dev/ACMElabs/brain-statusline-scratch/session-3/row58/plugin/.claude-plugin/plugin.json, checked 2026-12-01.
- A throwaway manifest with the 80 options passed `claude plugin validate` on Claude Code 2.1.334: `Validation passed with warnings`, exit code 0. The run had a throwaway `CLAUDE_CONFIG_DIR` and a dummy `ANTHROPIC_API_KEY`. Source: local run on /private/tmp/claude-501/-Users-peterkloss-Dev-ACMElabs-brain/07143c76-8825-4897-b5ff-cfd87e691a4f/scratchpad/row71/plugin/.claude-plugin/plugin.json, checked 2026-12-01.
- A control manifest with a key that starts with a digit and a pick with an empty value failed the same command: `Found 3 errors`, `Validation failed`, exit code 1. So the command does check the keys and the pick lists. Source: local run on /private/tmp/claude-501/-Users-peterkloss-Dev-ACMElabs-brain/07143c76-8825-4897-b5ff-cfd87e691a4f/scratchpad/row71/plugin-bad/.claude-plugin/plugin.json, checked 2026-12-01.

## Follow-ups
- A possible conflict between decision records, not resolved here. DEC-163, point 6: "A segment with no icon and the label `none` does not show." DEC-135: "The default of each option is the behavior of the script of today." DEC-141, reading 6: "The default icon of a segment is none." By DEC-135 and DEC-141, five segments have no icon and the label `none` by default, and the script shows them with their data: the branch segment, the effort segment and the three reset segments (rows 47, 48, 50, 51, 56, 57, 59, 60, 62 and 63). If the sentence of DEC-163 is a rule for each segment, these five do not show by default. If it is a rule only for the fast segment, which "has no content of its own", nothing changes. The option list is the same in the two readings; the spec needs Peter's reading.
- The glossary has two gaps for this list, for the domain-modeling skill. The entry Usage pill does not name the spend pill, and DEC-163 says that the glossary gets one line for it. The thing that DEC-145 calls a "session-end message" and DEC-152 a "session-end note" has no entry (part 5, choice 6).
- The follow-ups of RES-286 for the spec stay open. Two of them get a new case: what the mod draws for a pill with the icon `none`, and what the mod does with a number that makes no sense in each of the three warning limits.
- Side effect: the two validate runs wrote a `.claude.json` file and a `backups` folder into a throwaway config folder in the session scratchpad. They started no session and used no login. I changed no file under `~/.claude`, and I made no web request.
- Side effect: the throwaway tool, its output, the two throwaway manifests and the config folder stay in the session scratchpad, in the folder `row71`.

## Next action
None.
