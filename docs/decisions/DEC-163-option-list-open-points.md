---
id: DEC-163
status: accepted # proposed | accepted | superseded by DEC-NNN
kind: decision # architecture exactly when all three adr-test answers are true
adr-test:
  hard-to-reverse: false
  surprising: false
  real-trade-off: true
from: IDEA-022#70 # a row (IDEA-NNN#NN, SPEC-NNN#NN), an idea or spec (IDEA-NNN, SPEC-NNN), or user
evidence: [RES-286, RES-278, RES-272] # the RES files this decision rests on
decided: 2026-12-01 by Peter
---
# DEC-163: The ten open points of the statusline option list

## Context
The draft of the option list has 77 options and 10 open points, each with a proposal (RES-286, part 3). Peter answered the 10 points on 2026-12-01, in ten question dialogs. The full list with its keys is IDEA-022#10.

## Decision
| Point | Result |
|---|---|
| 1. The spend pill | It stays in the first version. It has the 8 options of a usage pill. |
| 2. The values of the value after the bar | `percentage`, `units` and `none`. |
| 3. The segments with options | 8 segments: branch (repo pill); effort and fast (model pill); the reset time of `5h`, of `7d` and of `spend`; total and reloads (credits pill). The first division of a pill has no switch of its own. |
| 4. "No icon" | The text `none`, for a segment and for a pill. |
| 5. The default label of the auto reload segment | `reloads`. |
| 6. The fast segment | It has no content of its own. `fast` is its label, and its icon option has no icon by default. A segment with no icon and the label `none` does not show. |
| 7. The icon of the credits pill | One icon option, with the same values as each other pill: `none`, an icon name, or `progress`. With `progress` the logic of the mod decides what shows: the ring when the pill has a bar, the check icon when it has none. |
| 8. The warning limit of the usage pills | No shared key. Each of `5h`, `7d` and `spend` has its own warning limit key, with the default 75. |
| 9. The words | The text after an icon is a "label", and the keys say `Label`. A division of a pill after a divider is a "segment", with its own glossary entry. |
| 10. A person's own `statusLine` command | The list gets no option that makes the mod draw over it. The switch `statusline` is the only one, and the setup handles the command by DEC-128. |

Peter's words. For point 1, after he saw that the spend pill and the credits pill have different sources: "It stays". For point 6: "The 'fast mode' segment has no content.  Fast is its title - it should have the option to have an icon defined, but does not have one defined by default." For points 3, 4 and 7: "your pills segment list is correct - the icon options for the 'usage credits' pill are the same as all the other pills - 'none', an icon name and pills with a progress bar can have a 'progress' icon - if 'progress' is configured the logic for the circular progress icon is defined by the mod, the user can't customize that." For point 8: "I still don't think we should have this rule or option - I think we should define for each pill". For point 9: "maybe the word label is better then title, and yes a new segment entry".

## Considered Options
- Point 1: no spend pill in the first version (69 options). Rejected: a person behind a gateway then gets no spend figure, and that person has no credits pill (DEC-157).
- Point 8: one key for all usage pills, as the script has one number. This was the proposal of RES-286 and the agent's recommendation. Rejected by Peter.
- Point 9: the keys keep `Title` and the glossary changes to "title". This was the agent's recommendation. Not chosen.
- Point 10: a second switch. Rejected: two switches that can disagree.

## Consequences
- DEC-166 limits the last sentence of point 6 to a segment with no data of its own, which is the fast segment.
- DEC-165 holds the confirmed list. Peter confirmed there the two readings of the next line. The pill word of the spend pill is `UsageSpend`, and the key names of this record with `Folder`, `Credits`, `Spend`, `Bar` and `Value` have new words there.
- The agent's readings, which Peter saw in a later dialog and did not correct: "define for each pill" in point 8 means one key for each pill; "maybe" in point 9 means that the 16 keys say `Label`.
- The list of RES-286 changes: 16 keys get `Label` in the place of `Title`; the one key `statuslineUsageWarningPercent` becomes three keys; each pill icon takes `none`. The list also gets the switch of DEC-152, which RES-286 does not have.
- DEC-135 and the older records keep the word "title". The spec, the keys and the docs say "label" (`GLOSSARY.md`, entries Part and Segment).
- The model pill has no bar, and it keeps the icon value `progress` (DEC-135, DEC-141).
- The glossary entry Usage pill and the hide order of DEC-133 name only `5h` and `7d`. The spend pill is a usage pill: the glossary gets one line for it, and in a narrow row it goes before the usage pill `7d`. The place in the hide order is the agent's proposal; the spec states it for Peter's check.
- Peter's account has no 5-hour limit now (`five_hour` is null in the data of his job, read on 2026-12-01), so he sees no `5h` pill. The pill shows for an account that has the limit. Peter cannot check the `5h` pill and the spend pill on his account; their tests use stand-in data.
