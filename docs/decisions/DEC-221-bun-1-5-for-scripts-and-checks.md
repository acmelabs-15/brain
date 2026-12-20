---
id: DEC-221
status: accepted # proposed | accepted | superseded by DEC-NNN
kind: decision # architecture exactly when all three adr-test answers are true
adr-test:
  hard-to-reverse: false
  surprising: false
  real-trade-off: true
from: user # a row (IDEA-NNN#NN, SPEC-NNN#NN), an idea or spec (IDEA-NNN, SPEC-NNN), or user
evidence: [] # the RES files this decision rests on
decided: 2026-12-19 by Peter
---
# DEC-221: Brain needs Bun 1.5

The range of Bun moves from `~1.4.0` to `~1.5.0`, for the scripts of the plugin and for the checks of this repo. Peter decided on 2026-12-19, to make CI faster; he is the only user of the plugin. Bun 1.5 has its own type checker, so the repo needs TypeScript no more: the type check takes 0.35 s, and it took 7.4 s.

## Considered Options
- A range that also allows Bun 1.4. Not chosen: CI would have to test both versions, and no user needs 1.4.

## Consequences
- Each person who uses Brain needs Bun 1.5. The setup and the capability check name the range.
- `bun run test` runs the test files in parallel. On two processor cores the tests took 45 s, not 72 s.
- The type checker follows TypeScript 7.1. An error in each of the three type programs, put there as a test, stopped the check.
