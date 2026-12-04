---
id: DEC-155
status: accepted # proposed | accepted | superseded by DEC-NNN
kind: decision # architecture exactly when all three adr-test answers are true
adr-test:
  hard-to-reverse: false
  surprising: false
  real-trade-off: true
from: IDEA-022#45 # a row (IDEA-NNN#NN, SPEC-NNN#NN), an idea or spec (IDEA-NNN, SPEC-NNN), or user
evidence: [RES-270, RES-278] # the RES files this decision rests on
decided: 2026-12-01 by Peter
---
# DEC-155: Four kinds of test for the mod, each one run with no step by hand

## Context
The checks of this repo run with Bun, also in CI. A mod runs only inside Claude Code. The research used a harness that starts a real Claude Code session with a throwaway config folder and a dummy API key, and reads the screen (RES-270). The agent proposed four kinds of test and asked where the screen test runs.

## Decision
Peter accepted the four kinds of test on 2026-12-01 and decided that no test needs a step by hand. His words on a screen test that a maintainer runs: "i do not want to have ot run the check by hand, nor will i remember to".

1. Tests of plain functions: the layout rules, the levels, the options. With bun:test, in the repo checks.
2. Tests of the rows that the mod returns for given inputs, with a stand-in for the API of Claude Code. With bun:test, in the repo checks.
3. A test of the manifest: each default has the type of its field, and each pick default is in its list (RES-278). In the repo checks.
4. The screen test in a real Claude Code session, with the harness. It runs in CI with no step by a person.

The agent's choice inside this decision, which is cheap to change: the screen test runs for each pull request that changes the mod, the manifest or the harness, before each release, and one time each day. A pull request that does not touch the mod does not wait for it, and a break by a new Claude Code version shows in the daily run.

## Considered Options
- The screen test as a command that a maintainer runs before a release and at each checkpoint. This was the agent's recommendation. Rejected by Peter.

## Consequences
- The mod's logic is written as plain functions with no call of the API of Claude Code inside them, so that tests 1 and 2 need no Claude Code.
- The harness moves into the repo, with its dependency `@xterm/headless` as a `devDependency`.
- The harness ran only on macOS so far. That it runs in the CI of this repo is not verified. The plan has an early task that proves it. If the screen test cannot run in CI, Peter decides again.
- CI installs Claude Code at the minimum version of DEC-147 and at the newest version, with a dummy key and a throwaway config folder. No login is in CI.
- The look in a real terminal with the statusline font is not a part of test 4: the harness reads characters and colors, not shapes. Peter looks at the pills at the checkpoints (DEC-126, DEC-148).
