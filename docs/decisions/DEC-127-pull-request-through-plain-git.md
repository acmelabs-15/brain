---
id: DEC-127
status: accepted # proposed | accepted | superseded by DEC-NNN
kind: decision # architecture exactly when all three adr-test answers are true
adr-test:
  hard-to-reverse: false
  surprising: true
  real-trade-off: true
from: IDEA-022#21 # a row (IDEA-NNN#NN, SPEC-NNN#NN), an idea or spec (IDEA-NNN, SPEC-NNN), or user
evidence: [RES-272] # the RES files this decision rests on
decided: 2026-12-01 by Peter
---
# DEC-127: The pull request number comes from plain git; vim mode stays out

Peter's script has two parts beside the pills: the vim mode text and the number of the open pull request. The mods API has a call for neither (RES-272). Peter decided on 2026-12-01 that the first version shows the pull request number, read with plain git and with no `gh` tool, and that vim mode stays out. His words: "def pull request through plain git". GitHub gives each pull request a ref on the remote, `refs/pull/N/head`, so `git ls-remote` gives the number of the pull request whose commit is the pushed commit of the branch; the `gh` tool was rejected because it must be installed and logged in.

## Consequences
- The statusline shows no review state: plain git does not have it.
- Each read is a network call to the remote, so the mod reads on a slow timer and after a change of the branch, not each second.
- The refs are GitHub's form. A project on a different host shows no pull request number.
- How the mod tells an open pull request from a closed one is tested in IDEA-022#22.
- Vim mode shows only where Claude Code shows it, in the hint line.
- Changed by DEC-196 on 2026-12-02: the store keeps the pull request number of each working tree. A new session shows the stored number of the same branch and remote at once, and it starts a read only when that entry is older than 5 minutes (SPEC-010 R7.3 and R16.6).
