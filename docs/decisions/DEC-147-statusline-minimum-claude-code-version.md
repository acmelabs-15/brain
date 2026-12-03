---
id: DEC-147
status: accepted # proposed | accepted | superseded by DEC-NNN
kind: decision # architecture exactly when all three adr-test answers are true
adr-test:
  hard-to-reverse: false
  surprising: false
  real-trade-off: true
from: IDEA-022#43 # a row (IDEA-NNN#NN, SPEC-NNN#NN), an idea or spec (IDEA-NNN, SPEC-NNN), or user
evidence: [RES-270, RES-278, RES-283] # the RES files this decision rests on
decided: 2026-12-01 by Peter
---
# DEC-147: The statusline needs Claude Code 2.1.334

The `StatusLine` site, where the mod draws, is new in Claude Code 2.1.333, and the calls for the session-end note need 2.1.333 too (RES-270, RES-283). One test ran on 2.1.333; each later test ran on 2.1.334. Peter decided on 2026-12-01 that the minimum version for the statusline is 2.1.334: it is the version that almost all tests ran on, and Claude Code updates itself, so the higher number costs a person nothing. On an older version the mod draws nothing and sends no note, with no error; the setup reads the version, does not enable the statusline, and tells the person to update Claude Code.

## Considered Options
- 2.1.333, the first version with the site. Rejected: most behavior is not tested on it, so the spec must add a test run on that version.

## Consequences
- The Brain plugin as a whole, with its skills, needs Claude Code 2.1.271, because its manifest has picks (DEC-134). The README names the two versions.
- The spec says how the mod and the setup read the version of Claude Code.
- A later Claude Code version can change behavior that no document promises: the row limit of the site (DEC-140) and the display text for the effort level (RES-272). The spec names 2.1.334 as the tested version.
- Changed by DEC-218 on 2026-12-03: the minimum version is 2.1.335, because 2.1.334 does not let a hook of `session.start` register a hook.
