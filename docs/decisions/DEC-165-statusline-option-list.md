---
id: DEC-165
status: accepted # proposed | accepted | superseded by DEC-NNN
kind: decision # architecture exactly when all three adr-test answers are true
adr-test:
  hard-to-reverse: true
  surprising: false
  real-trade-off: true
from: IDEA-022#10 # a row (IDEA-NNN#NN, SPEC-NNN#NN), an idea or spec (IDEA-NNN, SPEC-NNN), or user
evidence: [RES-293, RES-286, RES-278] # the RES files this decision rests on
decided: 2026-12-01 by Peter
---
# DEC-165: The list of the statusline options

## Context
The final draft of the option list has 80 options (RES-293). It is the draft of RES-286 with each change of DEC-163, the switch of DEC-152 and the switch of DEC-145. Peter read the full list on 2026-12-01. He chose no option in the dialog and wrote seven points of feedback. Each point got its answer in a dialog of its own. Peter then read the changed list, which is the table in this record, and confirmed it.

## Decision
Peter confirmed the list of 79 options on 2026-12-01. The list is the list of RES-293 with the changes below. The full table is in the part "The list".

| # | Point of Peter's feedback | State | Result |
|---|---|---|---|
| 1 | The key of the switch that shows each row in `/config` | settled | `statuslineAllOptions`, with the title "Statusline all options". |
| 2 | The pill word `Folder` | settled | `Directory`. The 3 keys are `statuslineDirectory`, `statuslineDirectoryIcon` and `statuslineDirectoryLabel`. |
| 3 | The key `statuslineRepoIconGithubMain` | settled | The key goes. `statuslineRepoIconMain` takes an icon name, `host` or `none`, with the default `host`. With `host` the mod shows the GitHub logo for a GitHub project and the git logo for a project on another host. |
| 4 | The two share limits of the context pill | settled | The two share limits stay as options, as percentages (DEC-139 holds). The 4 limit keys of the context pill say the size of the window: `statuslineContextLargeWindowWarningTokens`, `statuslineContextLargeWindowCriticalTokens`, `statuslineContextSmallWindowWarningPercent` and `statuslineContextSmallWindowCriticalPercent`. |
| 5 | The part word `Value` | settled | `ProgressValue`. The 5 keys that end with `Value` end with `ProgressValue`. The values stay `percentage`, `units` and `none`. |
| 6 | The part word `Bar` | settled | `ProgressBar`. The words are "progress bar" for the horizontal bar and "progress icon" for the ring. |
| 7 | The pill word `Credits` | settled | `UsageCredits`, for 13 keys. The pill word of the spend pill is `UsageSpend`, for 9 keys. The default labels on the pills stay `credits` and `spend`. |

Peter's words, from the note of the dialog on 2026-12-01:

1. "statuslineAllRows - should this be statuslineAllOptions?"
2. "statuslineFolder - should this be statuslineDirectory?"
3. "statuslineRepoIconGithubMain - this should be removed as it is the same option as statuslineRepoIconMain"
4. "statuslineContextWarningPercent - should be removed, this shouldn't be defined as a percentage and token value, should only be defined as a token value and then the percentage should be calculated using the token value." He wrote the same for `statuslineContextCriticalPercent`.
5. "statuslineUsage7dValue - wondering if there is a better word that we can use instead of 'value' for the options that are for what gets displayed after the progress bar that makes it clear it is the actual value/percentage being represented by the progress bar?"
6. "statuslineSpendBar - I don't think we should ever refer to the horizontal progress bar as just 'bar', I think we should always say 'ProgressBar' and 'Progress Icon' when refering to the icon version when the 'icon' context hasn't been identified."
7. "statuslineCredits - I think we should refer to it as 'Usage Credits' even though we label it 'credits'."

How each settled point got its result:

- Point 1: Peter proposed the key, and the agent agrees.
- Point 2: Peter picked "Directory" in a dialog, after he saw that the glossary said "Folder pill" (DEC-132).
- Point 3: Peter picked "One option, host" in a dialog, after he saw that the script shows two different icons on the main branch (`~/.claude/statusline.ts`, line 541).
- Point 4: Peter first wanted the two share keys removed. He then saw that the shares are the limits for a small context window (DEC-138), and not a second form of the token limits. His reply in the dialog: "We should keep them percentages as they are now - the option names need to be updated so it's clear what they are - both in the progressively loaded docs in the setup-brain skill as well as where ever we document the options for users, we'll have to make sure we're very clear in the definitions we write for each option so it's extremely clear as to what each one does/is." On the names, in the next dialog: "I think what isn't clear is that these are for smaller context windows vs the other options which are for larger ones". He then picked the names with `LargeWindow` and `SmallWindow` in the 4 keys.
- Point 5: Peter picked "ProgressValue" in a dialog. The other choices were `ProgressText`, `ProgressNumber` and `Value`.
- Point 6: Peter's words are a clear rule.
- Point 7: Peter's words give `UsageCredits`. The agent then showed that the spend pill is a usage pill with no `Usage` in its keys, and Peter picked "UsageSpend" in a dialog.

## The list
The list has 79 options: 31 picks, 39 free texts and 9 numbers. A pick is a text with a fixed list of values, a free text has no list, and a number has no `min` and no `max` (DEC-134). 5 options stay visible in `/config` while `statuslineAllOptions` is `off` (DEC-152), and the column Visible marks them.

The column Source names the decision records, with the point of DEC-163 or of this record in brackets. `script N` is line N of `~/.claude/statusline.ts`. `not the script` means that a decision gives the default and the script has a different value. The order of the rows in the manifest is a task for the spec.

| # | Group | Key | Title in `/config` | Kind | Values | Default | Source | Visible |
|---|---|---|---|---|---|---|---|---|
| 1 | No pill | `statusline` | Statusline | pick | `on`, `off` | `off` | DEC-131, DEC-137, DEC-163 (10) | yes |
| 2 | No pill | `statuslineAccountData` | Statusline account data | pick | `on`, `off` | `on` | DEC-125, DEC-137 | yes |
| 3 | No pill | `statuslinePullRequest` | Statusline pull request | pick | `on`, `off` | `on` | DEC-137, DEC-127 | yes |
| 4 | No pill | `statuslineSessionEndMessage` | Statusline session-end message | pick | `on`, `off` | `on` | DEC-143, DEC-145 | yes |
| 5 | No pill | `statuslineAllOptions` | Statusline all options | pick | `on`, `off` | `off` | DEC-152; DEC-165 (1) | yes |
| 6 | Directory pill | `statuslineDirectory` | Statusline directory | pick | `on`, `off` | `on` | DEC-135; script 531; DEC-165 (2) |  |
| 7 | Directory pill | `statuslineDirectoryIcon` | Statusline directory icon | free text | a Nerd Font name, or `none` | `nf-md-folder_outline` | DEC-135, DEC-136, DEC-163 (4); script 307; DEC-165 (2) |  |
| 8 | Directory pill | `statuslineDirectoryLabel` | Statusline directory label | free text | a text, or `none` | `none` | DEC-135, DEC-141, DEC-163 (9); script 531; DEC-165 (2) |  |
| 9 | Repo pill | `statuslineRepo` | Statusline repo | pick | `on`, `off` | `on` | DEC-135; script 545 |  |
| 10 | Repo pill | `statuslineRepoIconMain` | Statusline repo icon main | free text | a Nerd Font name, `host`, or `none` | `host` | DEC-136, DEC-163 (4); script 313, 329; DEC-165 (3) |  |
| 11 | Repo pill | `statuslineRepoIconBranch` | Statusline repo icon branch | free text | a Nerd Font name, or `none` | `nf-dev-git_branch` | DEC-136, DEC-163 (4); script 315, 330 |  |
| 12 | Repo pill | `statuslineRepoIconWorktree` | Statusline repo icon worktree | free text | a Nerd Font name, or `none` | `nf-cod-worktree_small` | DEC-136, DEC-122, DEC-163 (4); not the script (316, 328) |  |
| 13 | Repo pill | `statuslineRepoIconDetached` | Statusline repo icon detached | free text | a Nerd Font name, or `none` | `nf-dev-git_commit` | DEC-136, DEC-163 (4); script 319, 327 |  |
| 14 | Repo pill | `statuslineRepoIconMerge` | Statusline repo icon merge | free text | a Nerd Font name, or `none` | `nf-dev-git_merge` | DEC-136, DEC-163 (4); script 317, 323 |  |
| 15 | Repo pill | `statuslineRepoIconRebase` | Statusline repo icon rebase | free text | a Nerd Font name, or `none` | `nf-dev-git_compare` | DEC-136, DEC-163 (4); script 318, 322 |  |
| 16 | Repo pill | `statuslineRepoIconBisect` | Statusline repo icon bisect | free text | a Nerd Font name, or `none` | `nf-dev-git_compare` | DEC-136, DEC-163 (4); script 318, 326 |  |
| 17 | Repo pill | `statuslineRepoIconCherryPickRevert` | Statusline repo icon cherry-pick or revert | free text | a Nerd Font name, or `none` | `nf-dev-git_commit` | DEC-136, DEC-163 (4); script 319, 324-325 |  |
| 18 | Repo pill | `statuslineRepoLabel` | Statusline repo label | free text | a text, or `none` | `none` | DEC-135, DEC-141, DEC-163 (9); script 542 |  |
| 19 | Repo pill, branch segment | `statuslineRepoBranch` | Statusline repo branch | pick | `on`, `off` | `on` | DEC-135, DEC-163 (3); script 543 |  |
| 20 | Repo pill, branch segment | `statuslineRepoBranchIcon` | Statusline repo branch icon | free text | a Nerd Font name, or `none` | `none` | DEC-135, DEC-141, DEC-163 (4); script 543 |  |
| 21 | Repo pill, branch segment | `statuslineRepoBranchLabel` | Statusline repo branch label | free text | a text, or `none` | `none` | DEC-135, DEC-163 (9); script 543 |  |
| 22 | Model pill | `statuslineModel` | Statusline model | pick | `on`, `off` | `on` | DEC-135; script 561 |  |
| 23 | Model pill | `statuslineModelIcon` | Statusline model icon | free text | a Nerd Font name, `progress`, or `none` | `progress` | DEC-135, DEC-141, DEC-163 (4); script 559 |  |
| 24 | Model pill | `statuslineModelLabel` | Statusline model label | free text | a text, or `none` | `none` | DEC-135, DEC-141, DEC-163 (9); script 561 |  |
| 25 | Model pill, effort segment | `statuslineModelEffort` | Statusline model effort | pick | `on`, `off` | `on` | DEC-135, DEC-163 (3); script 561 |  |
| 26 | Model pill, effort segment | `statuslineModelEffortIcon` | Statusline model effort icon | free text | a Nerd Font name, or `none` | `none` | DEC-135, DEC-141, DEC-163 (4); script 561 |  |
| 27 | Model pill, effort segment | `statuslineModelEffortLabel` | Statusline model effort label | free text | a text, or `none` | `none` | DEC-135, DEC-163 (9); script 561 |  |
| 28 | Model pill, fast segment | `statuslineModelFast` | Statusline model fast | pick | `on`, `off` | `on` | DEC-135, DEC-163 (3); script 561 |  |
| 29 | Model pill, fast segment | `statuslineModelFastIcon` | Statusline model fast icon | free text | a Nerd Font name, or `none` | `none` | DEC-135, DEC-141, DEC-163 (4, 6); script 561 |  |
| 30 | Model pill, fast segment | `statuslineModelFastLabel` | Statusline model fast label | free text | a text, or `none` | `fast` | DEC-135, DEC-137, DEC-163 (6, 9); script 561 |  |
| 31 | Context pill | `statuslineContext` | Statusline context | pick | `on`, `off` | `on` | DEC-135; script 796 |  |
| 32 | Context pill | `statuslineContextIcon` | Statusline context icon | free text | a Nerd Font name, `progress`, or `none` | `progress` | DEC-135, DEC-163 (4); script 784 |  |
| 33 | Context pill | `statuslineContextLabel` | Statusline context label | free text | a text, or `none` | `ctx` | DEC-135, DEC-163 (9); script 789 |  |
| 34 | Context pill | `statuslineContextProgressBar` | Statusline context progress bar | pick | `on`, `off` | `on` | DEC-135; script 789-795; DEC-165 (6) |  |
| 35 | Context pill | `statuslineContextProgressValue` | Statusline context progress value | pick | `percentage`, `units`, `none` | `units` | DEC-135, DEC-163 (2); script 795; DEC-165 (5) |  |
| 36 | Context pill, limits | `statuslineContextLargeWindowWarningTokens` | Statusline context large window warning tokens | number | a number, in tokens | `200000` | DEC-138, DEC-139; script 763; DEC-165 (4) |  |
| 37 | Context pill, limits | `statuslineContextLargeWindowCriticalTokens` | Statusline context large window critical tokens | number | a number, in tokens | `400000` | DEC-138, DEC-139; script 764; DEC-165 (4) |  |
| 38 | Context pill, limits | `statuslineContextSmallWindowWarningPercent` | Statusline context small window warning percent | number | a number, in percent | `50` | DEC-138, DEC-139; not the script (765: 70); DEC-165 (4) |  |
| 39 | Context pill, limits | `statuslineContextSmallWindowCriticalPercent` | Statusline context small window critical percent | number | a number, in percent | `80` | DEC-138, DEC-139; not the script (766: 90); DEC-165 (4) |  |
| 40 | Usage pill 5h | `statuslineUsage5h` | Statusline usage 5h | pick | `on`, `off` | `on` | DEC-135; script 666 |  |
| 41 | Usage pill 5h | `statuslineUsage5hIcon` | Statusline usage 5h icon | free text | a Nerd Font name, `progress`, or `none` | `progress` | DEC-135, DEC-163 (4); script 668 |  |
| 42 | Usage pill 5h | `statuslineUsage5hLabel` | Statusline usage 5h label | free text | a text, or `none` | `5h` | DEC-135, DEC-163 (9); script 646 |  |
| 43 | Usage pill 5h | `statuslineUsage5hProgressBar` | Statusline usage 5h progress bar | pick | `on`, `off` | `on` | DEC-135; script 623; DEC-165 (6) |  |
| 44 | Usage pill 5h | `statuslineUsage5hProgressValue` | Statusline usage 5h progress value | pick | `percentage`, `none` | `percentage` | DEC-135, DEC-141, DEC-163 (2); script 659-665; DEC-165 (5) |  |
| 45 | Usage pill 5h, reset segment | `statuslineUsage5hReset` | Statusline usage 5h reset | pick | `on`, `off` | `on` | DEC-135, DEC-163 (3); script 656, 673 |  |
| 46 | Usage pill 5h, reset segment | `statuslineUsage5hResetIcon` | Statusline usage 5h reset icon | free text | a Nerd Font name, or `none` | `none` | DEC-135, DEC-141, DEC-163 (4); script 656, 673 |  |
| 47 | Usage pill 5h, reset segment | `statuslineUsage5hResetLabel` | Statusline usage 5h reset label | free text | a text, or `none` | `none` | DEC-135, DEC-163 (9); script 656 |  |
| 48 | Usage pill 5h, limit | `statuslineUsage5hWarningPercent` | Statusline usage 5h warning percent | number | a number, in percent | `75` | DEC-163 (8), DEC-137; script 633, 658 |  |
| 49 | Usage pill 7d | `statuslineUsage7d` | Statusline usage 7d | pick | `on`, `off` | `on` | DEC-135; script 666 |  |
| 50 | Usage pill 7d | `statuslineUsage7dIcon` | Statusline usage 7d icon | free text | a Nerd Font name, `progress`, or `none` | `progress` | DEC-135, DEC-163 (4); script 668 |  |
| 51 | Usage pill 7d | `statuslineUsage7dLabel` | Statusline usage 7d label | free text | a text, or `none` | `7d` | DEC-135, DEC-163 (9); script 647 |  |
| 52 | Usage pill 7d | `statuslineUsage7dProgressBar` | Statusline usage 7d progress bar | pick | `on`, `off` | `on` | DEC-135; script 623; DEC-165 (6) |  |
| 53 | Usage pill 7d | `statuslineUsage7dProgressValue` | Statusline usage 7d progress value | pick | `percentage`, `none` | `percentage` | DEC-135, DEC-141, DEC-163 (2); script 659-665; DEC-165 (5) |  |
| 54 | Usage pill 7d, reset segment | `statuslineUsage7dReset` | Statusline usage 7d reset | pick | `on`, `off` | `on` | DEC-135, DEC-163 (3); script 656, 673 |  |
| 55 | Usage pill 7d, reset segment | `statuslineUsage7dResetIcon` | Statusline usage 7d reset icon | free text | a Nerd Font name, or `none` | `none` | DEC-135, DEC-141, DEC-163 (4); script 656, 673 |  |
| 56 | Usage pill 7d, reset segment | `statuslineUsage7dResetLabel` | Statusline usage 7d reset label | free text | a text, or `none` | `none` | DEC-135, DEC-163 (9); script 656 |  |
| 57 | Usage pill 7d, limit | `statuslineUsage7dWarningPercent` | Statusline usage 7d warning percent | number | a number, in percent | `75` | DEC-163 (8), DEC-137; script 633, 658 |  |
| 58 | Spend pill | `statuslineUsageSpend` | Statusline usage spend | pick | `on`, `off` | `on` | DEC-163 (1), DEC-135; script 666; DEC-165 (7) |  |
| 59 | Spend pill | `statuslineUsageSpendIcon` | Statusline usage spend icon | free text | a Nerd Font name, `progress`, or `none` | `progress` | DEC-163 (1, 4), DEC-135; script 668; DEC-165 (7) |  |
| 60 | Spend pill | `statuslineUsageSpendLabel` | Statusline usage spend label | free text | a text, or `none` | `spend` | DEC-163 (1, 9), DEC-135; script 648; DEC-165 (7) |  |
| 61 | Spend pill | `statuslineUsageSpendProgressBar` | Statusline usage spend progress bar | pick | `on`, `off` | `on` | DEC-163 (1), DEC-135; script 623; DEC-165 (6, 7) |  |
| 62 | Spend pill | `statuslineUsageSpendProgressValue` | Statusline usage spend progress value | pick | `percentage`, `none` | `percentage` | DEC-163 (1, 2), DEC-135; script 659-665; DEC-165 (5, 7) |  |
| 63 | Spend pill, reset segment | `statuslineUsageSpendReset` | Statusline usage spend reset | pick | `on`, `off` | `on` | DEC-163 (1, 3), DEC-135; script 656, 673; DEC-165 (7) |  |
| 64 | Spend pill, reset segment | `statuslineUsageSpendResetIcon` | Statusline usage spend reset icon | free text | a Nerd Font name, or `none` | `none` | DEC-163 (1, 4), DEC-135, DEC-141; script 656, 673; DEC-165 (7) |  |
| 65 | Spend pill, reset segment | `statuslineUsageSpendResetLabel` | Statusline usage spend reset label | free text | a text, or `none` | `none` | DEC-163 (1, 9), DEC-135; script 656; DEC-165 (7) |  |
| 66 | Spend pill, limit | `statuslineUsageSpendWarningPercent` | Statusline usage spend warning percent | number | a number, in percent | `75` | DEC-163 (1, 8), DEC-137; script 633, 658; DEC-165 (7) |  |
| 67 | Usage credits pill | `statuslineUsageCredits` | Statusline usage credits | pick | `on`, `off` | `on` | DEC-135; script 698-741; DEC-165 (7) |  |
| 68 | Usage credits pill | `statuslineUsageCreditsIcon` | Statusline usage credits icon | free text | a Nerd Font name, `progress`, or `none` | `progress` | DEC-135, DEC-163 (7); script 732, 738; DEC-165 (7) |  |
| 69 | Usage credits pill | `statuslineUsageCreditsLabel` | Statusline usage credits label | free text | a text, or `none` | `credits` | DEC-135, DEC-163 (9); script 732, 737; DEC-165 (7) |  |
| 70 | Usage credits pill | `statuslineUsageCreditsProgressBar` | Statusline usage credits progress bar | pick | `on`, `off` | `on` | DEC-135; script 732; DEC-165 (6, 7) |  |
| 71 | Usage credits pill | `statuslineUsageCreditsProgressValue` | Statusline usage credits progress value | pick | `percentage`, `units`, `none` | `units` | DEC-135, DEC-163 (2); script 732; DEC-165 (5, 7) |  |
| 72 | Usage credits pill, total segment | `statuslineUsageCreditsTotal` | Statusline usage credits total | pick | `on`, `off` | `on` | DEC-135, DEC-163 (3); script 723; DEC-165 (7) |  |
| 73 | Usage credits pill, total segment | `statuslineUsageCreditsTotalIcon` | Statusline usage credits total icon | free text | a Nerd Font name, or `none` | `none` | DEC-135, DEC-141, DEC-163 (4); script 723; DEC-165 (7) |  |
| 74 | Usage credits pill, total segment | `statuslineUsageCreditsTotalLabel` | Statusline usage credits total label | free text | a text, or `none` | `total` | DEC-135, DEC-133, DEC-163 (9); script 723; DEC-165 (7) |  |
| 75 | Usage credits pill, reloads segment | `statuslineUsageCreditsReloads` | Statusline usage credits reloads | pick | `on`, `off` | `on` | DEC-135, DEC-163 (3); script 724; DEC-165 (7) |  |
| 76 | Usage credits pill, reloads segment | `statuslineUsageCreditsReloadsIcon` | Statusline usage credits reloads icon | free text | a Nerd Font name, or `none` | `none` | DEC-135, DEC-141, DEC-163 (4); script 724; DEC-165 (7) |  |
| 77 | Usage credits pill, reloads segment | `statuslineUsageCreditsReloadsLabel` | Statusline usage credits reloads label | free text | a text, or `none` | `reloads` | DEC-163 (5, 9), DEC-133; not the script (724: auto); DEC-165 (7) |  |
| 78 | Usage credits pill, limits | `statuslineUsageCreditsWarningPercent` | Statusline usage credits warning percent | number | a number, in percent | `75` | DEC-137; script 696; DEC-165 (7) |  |
| 79 | Usage credits pill, limits | `statuslineUsageCreditsCriticalPercent` | Statusline usage credits critical percent | number | a number, in percent | `90` | DEC-137; script 697; DEC-165 (7) |  |

Checks on the 79 rows, run by a throwaway tool on 2026-12-01: no two keys and no two titles are equal; each key starts with `statusline` and has letters and digits only; each title has the words of its key in the same order; each default of a pick is in its value list; no default is empty. `claude plugin validate` did not run on this list; RES-293 ran it on the 80 rows before the changes.

## What the confirm covers
Peter picked "Confirm the list" in the dialog. The question named these points, and his confirm covers them:

- Four choices of the agent from RES-293, part 5: the three warning limit keys `statuslineUsage5hWarningPercent`, `statuslineUsage7dWarningPercent` and `statuslineUsageSpendWarningPercent` (choice 3); each of the 8 icon options of the repo pill takes `none` (choice 5); the key `statuslineSessionEndMessage` says `Message` and not `Note` (choice 6); `statuslineUsageSpendProgressValue` takes `percentage` and `none`, and not `units` (choice 8).
- The two readings of DEC-163: one warning limit key for each of `5h`, `7d` and `spend`, and `Label` in the place of `Title`.

Choice 1 and choice 7 of RES-293 are point 1 and point 7 of this record. The choices 2 and 4 are about the order of the rows, which is a task for the spec.

## Considered Options
- Point 2: the word `Folder`, as the glossary had it. This was the agent's recommendation. Not chosen by Peter.
- Point 3: one option with the git logo as the default. Not chosen: a GitHub project then loses the GitHub logo.
- Point 3: two options, as in RES-293 and DEC-136. Not chosen: Peter sees the main branch as one state.

## Consequences
- Point 2 changes one word of DEC-132: the glossary entry is "Directory pill", and "folder pill" is a word to avoid. The older records keep the word "folder".
- Point 3 changes DEC-136: the repo pill has 8 icon options, not 9. The value `host` is a second value where the mod decides what shows, as `progress` is.
- Point 4 changes no rule: the mod has no fixed border between a small and a large window. For each level it takes the limit that comes first (DEC-138). With the defaults, the percent limits decide up to a window of 400K tokens for warning and 500K tokens for critical. The definition of each of the 4 keys says so.
- The glossary gets the entry "Session-end message", with "session-end note" as a word to avoid, because the key says `Message`. DEC-144 and DEC-152 keep their word "note".
- The sentence of DEC-163, point 6, with two readings (RES-293, follow-up 1) does not change this list. It is a question for the spec, with its own row in the map of IDEA-022.
- A requirement for the spec, from Peter's reply to point 4: each option gets a definition that says clearly what it is and what it does. The definitions are in the docs that the setup-brain skill loads step by step, and in each place that documents the options for users.
- Point 7 changes the glossary: the entry "Credits pill" is "Usage credits pill", and the entry Usage pill names the label `spend` (DEC-163). This takes the place of choice 7 of the agent in RES-293, the pill word `Spend`.
- Points 5 and 6 change the glossary: the entry Part names the progress bar, the progress icon and the progress value, and each of the three has its own entry. "Bar", "ring" and "value" are words to avoid for them. The 5 keys that end with `Bar` end with `ProgressBar`. The icon value `progress` keeps its name.
