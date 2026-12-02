---
id: DEC-194
status: accepted # proposed | accepted | superseded by DEC-NNN
kind: decision # architecture exactly when all three adr-test answers are true
adr-test:
  hard-to-reverse: false
  surprising: true
  real-trade-off: true
from: SPEC-010 # a row (IDEA-NNN#NN, SPEC-NNN#NN), an idea or spec (IDEA-NNN, SPEC-NNN), or user
evidence: [] # the RES files this decision rests on
decided: 2026-12-02 by Peter
---
# DEC-194: Open in Finder selects a directory with a dotted name and does not open it

The item Open in Finder of the Directory dialog runs `/usr/bin/open <directory>` (DEC-186). The security review of the focus phase found that macOS starts a package directory as a program: a folder named `tool.app`, which a repo of that name clones into, runs its script with no check, because a cloned folder has no quarantine attribute. Peter decided in the question dialog on 2026-12-02 ("Select only for a dotted name"): for a directory whose name has an ending, the item runs `/usr/bin/open -R <directory>`, which shows the directory selected in its parent folder and never starts it. Each other directory opens in Finder as before.

## Considered Options
- Always `open -R`. Rejected: each project then shows as a selected folder in its parent, and the person needs one more key to see its content.
- The call as it is, with a warning in the docs. Rejected: the risk stays.

## Consequences
- A project folder with a dot in its name, such as `example.com`, also shows selected in its parent folder.
- A cloned folder can be a package only by its name ending, so the clone case is closed. A folder that is a package by its bundle bit alone, with no name ending, still opens with `open <directory>`; git does not store that bit.
- Open in Cursor does not change: Cursor gets the directory as a project. The Linux item does not change.
- This is a named difference from the prototype of DEC-185. No golden state has a dotted directory name, so the reference test does not change.
