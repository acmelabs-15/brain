---
id: DEC-188
status: accepted # proposed | accepted | superseded by DEC-NNN
kind: decision # architecture exactly when all three adr-test answers are true
adr-test:
  hard-to-reverse: false
  surprising: true
  real-trade-off: true
from: SPEC-010 # a row (IDEA-NNN#NN, SPEC-NNN#NN), an idea or spec (IDEA-NNN, SPEC-NNN), or user
evidence: [RES-284] # the RES files this decision rests on
decided: 2026-12-02 by Peter
---
# DEC-188: A session with a token variable takes no part in the account data

All sessions of one config folder share one account file (DEC-156), and a session with `CLAUDE_CODE_OAUTH_TOKEN` or `ANTHROPIC_AUTH_TOKEN` can use the token of another account than the stored login (RES-284). The review before checkpoint 25 of SPEC-010 found that such a session showed the saved figures of the stored login and saved its own usage figures for the other sessions. Peter decided on 2026-12-02, in the question dialog: such a session sends no request to the two addresses, reads no shared account file, and its pills act as with no account data (DEC-157).

## Considered Options
- The session asks the usage address for itself and keeps the answer only in its own memory. Rejected: each such session then sends its own request each 30 minutes, so the one shared rate of DEC-156 does not hold.
- No change, with the limit named in the docs. Rejected: figures of another account can show for up to 9 hours.

## Consequences
- This changes the agent's choice 8 of SPEC-010 (R6.2), which stopped only the credits request. The mod cannot tell two accounts apart, because it never sees a token (DEC-125).
- A session with a token variable has no usage pills in fast mode, and the progress icon of its model pill shows the 7-day limit of Claude Code, not the weekly limit of the model.
- The docs of the account data say so (R6.8).
- Changed by DEC-196 on 2026-12-02: the account data that all sessions share is a store value of the plugin, not a file. A session with a token variable reads and writes no such store value (SPEC-010 R6.2 and R6.5).
