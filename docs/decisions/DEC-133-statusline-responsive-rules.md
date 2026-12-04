---
id: DEC-133
status: accepted # proposed | accepted | superseded by DEC-NNN
kind: decision # architecture exactly when all three adr-test answers are true
adr-test:
  hard-to-reverse: false
  surprising: true
  real-trade-off: true
from: IDEA-022#25 # a row (IDEA-NNN#NN, SPEC-NNN#NN), an idea or spec (IDEA-NNN, SPEC-NNN), or user
evidence: [RES-279] # the RES files this decision rests on
decided: 2026-12-01 by Peter
---
# DEC-133: The statusline keeps one row by three steps, then uses two rows

## Context
Peter's script has one layout rule: when the left group (folder pill, repo pill, model pill) and the right group (context pill, usage pills, credits pill) do not fit on one row, the right group moves to a second row. It cuts no name and no pill. With typical content one row needs a terminal width of 236 (RES-279). Peter decided on 2026-12-01 how the mod lays the statusline out.

## Decision
The mod measures the width at the first draw, at each resize, and at each change of a pill. It keeps one row as long as possible.

1. While the row does not fit, the mod does these things in this order:
   - The pull request number goes, as today.
   - Step 1: each pill with a bar hides the value after its bar (`12%`, `460k/1M`, `$30/$100`).
   - Step 2: in the credits pill, the segment `total $40` shows only the amount (`$40`), and the auto reload segment shows only its word.
   - Step 3: each pill with a bar hides its bar and shows its ring and its title. The segments stay, in their form of step 2.
2. A step applies to all pills with a bar at one time. The left group has no step.
3. Only after step 3 the right group moves to a second row. Each row is then measured alone, and its steps start again.
4. A row that is still too wide after its steps hides parts in a fixed order until it fits.
   - Right row: the segments `reloads` and `total` of the credits pill; then the credits pill; then the segment of the usage pill `7d`; then the usage pill `7d`.
   - Left row: the branch segment of the repo pill; the folder name of the folder pill is cut and ends with three dots (`...`); the effort segment of the model pill goes very last.
5. The statusline has two pill rows at most. One empty row always follows the last pill row.
6. The word of the auto reload segment is `reloads`, in the place of `auto`.

Peter's words for rule 1 and rule 3: "Pills with a progress bar line should hide the content that comes directly after the progress bar", "the total segment should hide the word 'total' and only display the total amount", "pills with a progressbar line that are already hiding the content that comes directly after teh progressbar should hide the progress bar and only render the circular progressbar with the pill title text", and "only then should we move the pills from the right side of the single line statusline to a second row". For rule 4: "hide the pills/sections in the following order until the rows fit", and "I think also truncate the folder name in the folder name pill and add 3 '...'". For rule 5: "I meant 2 pill rows with one empty row always following the last pill row." He confirmed rule 2 and the second sentence of rule 3 as readings of the agent: "the four readings of my rules look correct to me."

## Considered Options
- At step 3 the segments go too, or go in a step of their own (the agent's advice). Rejected: "A they stay".
- A long name is shortened with `…` and the segments go as a last step (the agent's proposal). Rejected for the hide order of rule 4.

## Consequences
- With typical content one row holds from a terminal width of 211 after step 1, 204 after step 2 and 160 after step 3. Today it needs 236 (RES-279).
- The agent's readings. Peter confirmed them on 2026-12-01 (DEC-141), with one exception: the reading on the cut at the edge is replaced by rule 4 of DEC-140. The readings: each row hides only its own parts; after the last entry of its list a row has no more rule, and Claude Code cuts it at its edge (replaced); the cut of the folder name comes after the branch segment and before the effort segment, cuts only as much as the row needs, and keeps 8 characters at least; `reloads` is the word at each width (`reloads $50` with the amount).
- DEC-167 adds the spend pill to the right list of rule 4: its reset segment and then the pill go after the credits pill and before the segment of the usage pill `7d`.
- DEC-150 adds one step to the left list of rule 4: the branch name is cut with three dots before the branch segment goes.
- An option of DEC-135 that hides a part comes first: a step hides only a part that still shows.
- DEC-140 decides whether an empty row is between the two pill rows, and what shows when Claude Code permits fewer rows than the layout needs. With no `statusLine` command Claude Code permits 5 rows from a terminal height of 24, 3 at 20 to 21, 1 at 16 to 17 and none at 15 and less (RES-279).
