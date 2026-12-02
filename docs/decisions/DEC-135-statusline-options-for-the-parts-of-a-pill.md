---
id: DEC-135
status: accepted # proposed | accepted | superseded by DEC-NNN
kind: decision # architecture exactly when all three adr-test answers are true
adr-test:
  hard-to-reverse: false
  surprising: false
  real-trade-off: true
from: IDEA-022#31 # a row (IDEA-NNN#NN, SPEC-NNN#NN), an idea or spec (IDEA-NNN, SPEC-NNN), or user
evidence: [RES-278] # the RES files this decision rests on
decided: 2026-12-01 by Peter
---
# DEC-135: Each pill has options for its parts, and the logic of the pill stays

## Context
The script has almost no value that a user can change. Peter wants a user to shape each pill through options in `settings.json`. He gave the list on 2026-12-01 and corrected the agent's reading of it one time.

## Decision
| Option | For which pills | Values |
|---|---|---|
| Show the pill | each pill | on, off |
| The icon | each pill | a Nerd Font name; `progress` for a pill that can have the ring |
| The title after the icon | each pill | a text, or `none` |
| Show the bar | each pill with a bar: context pill, usage pills, credits pill | on, off |
| The value after the bar | each pill with a bar | the percentage, the units (used and total), or `none` |
| Show a segment | each segment | on, off |
| The icon at the start of a segment | each segment | a Nerd Font name, or none |
| The title of a segment | each segment | a text, or `none` |

- The default of each option is the behavior of the script of today.
- An option permits a part. The logic of the pill still decides if and how the part shows: the levels, the breaks in a bar, and when a pill shows at all. A credits pill that is on still shows only when the logic of today shows it.
- The ring itself has no option.
- The format of the value in a segment has no option.

Peter's words: "for each pill, I'd like to allow the user to define a custom icon from nerd icons - for pills that support the circular progress we should allow them to define "progress" for the icon, but the circular progress functionality will not be customizable - they should be able to define the title of the pill that comes after it's icon as well as an optional title for each pill segment - pill segments should be able to have a title of 'none' - perhaps so should pill titles", "they should also be allowed to choose which pills get displayed - the default values should be whatever the values are in the current statuslien logic - choosing to dispaly the credits pill for example still means it should only be displayed according to the logic currently defined." His correction: "the option for displaying the bar or not applys to all pills with a line progress bar", the value options "should also be available for all pills with linear progress bars - the logic we're discussing in regards to thresholds,etc around how to render them if the user has choosen to display them remain", and for a segment "the format of the values displayed in those segments will not be customizable", "the option to not display any of the segments should be available and the option to define a leading segment icon and title should also be available per segment."

## Consequences
- The agent's readings, which Peter confirmed on 2026-12-01 (DEC-141): the usage pills `5h` and `7d` have only a percentage in their data, so "units" is not in the list of these two pills; the default icon of a segment is none; the title option of the folder pill, the repo pill and the model pill has the default `none`, because their text is data; in the model pill `progress` shows the ring when limit data exists and the robot icon when it does not.
- The agent's count is about 75 keys for 8 pills and 8 segments. Claude Code permits only flat values in `settings.json`, with no object for each pill (RES-278). The form of the options is open in IDEA-022#35.
- How an icon gets its look is DEC-136. The kinds of the values are DEC-134.
- A responsive step of DEC-133 hides only a part that an option still shows.
