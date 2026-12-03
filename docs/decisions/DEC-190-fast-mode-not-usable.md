---
id: DEC-190
status: accepted # proposed | accepted | superseded by DEC-NNN
kind: decision # architecture exactly when all three adr-test answers are true
adr-test:
  hard-to-reverse: false
  surprising: true
  real-trade-off: true
from: SPEC-010 # a row (IDEA-NNN#NN, SPEC-NNN#NN), an idea or spec (IDEA-NNN, SPEC-NNN), or user
evidence: [RES-305] # the RES files this decision rests on
decided: 2026-12-02 by Peter
---
# DEC-190: The statusline shows fast mode as not usable when the account cannot run it

Peter said on 2026-12-02, in the chat: "fast mode cannot be run if there aren't enough usage tokens, or if usage credits have been turned off or if the monthly spending limit has been reached even if usage credits are enabled and there are enough". Run 2 of RES-305 showed such a case: Claude Code listed the fast mode setting and it was on, and the API refused fast mode. Peter decided in the question dialog ("Show it as not usable"): in those three cases the key hint `f` of the model pill does not show, and the FAST MODE control of the Model dialog shows in its disabled look, as it does for Haiku.

## Considered Options
- The rule of the spec until now: the hint and the control show while Claude Code lists the fast mode setting. Rejected: the statusline then offers an action that cannot work.

## Consequences
- The mod knows the three cases only from the account data that it reads for the usage credits pill (DEC-125, DEC-157). With no account data, the rule of the spec until now holds: no login, `statuslineAccountData` `off`, a session with a token variable (DEC-188), or credits figures that are too old.
- The credits figures can be up to 2 hours old (DEC-157), so the hint and the control can follow a change of the account with that delay.
- This is a named difference from the reference of DEC-185. The golden states have no account data, so the reference test does not change.
- The exact condition for each of the three cases is the agent's choice 54 of SPEC-010.
- Changed by DEC-193 on 2026-12-02: the rule blocks only the change to on. While fast mode is on and the account cannot run it, the hint `f` shows, the key acts and the FAST MODE control is not disabled, so that a person can turn fast mode off.
