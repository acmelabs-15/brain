---
id: DEC-173
status: accepted # proposed | accepted | superseded by DEC-NNN
kind: decision # architecture exactly when all three adr-test answers are true
adr-test:
  hard-to-reverse: false
  surprising: false
  real-trade-off: true
from: IDEA-022#79 # a row (IDEA-NNN#NN, SPEC-NNN#NN), an idea or spec (IDEA-NNN, SPEC-NNN), or user
evidence: [RES-274, RES-269] # the RES files this decision rests on
decided: 2026-12-01 by Peter
---
# DEC-173: The statusline setup supports macOS and Linux

Each test and each research record of the statusline is for macOS, and the mod itself does not depend on the platform; only the font build and the setup do. Ghostty and kitty also run on Linux, where the setup needs other font folders, fontconfig in place of Core Text, and another wait until the system finds the new font (RES-274 marks this as not verified). Peter decided on 2026-12-01 that the setup of the first version supports macOS and Linux: Ghostty, kitty, iTerm2 and Apple Terminal on macOS, and Ghostty and kitty on Linux.

## Considered Options
- macOS only, with Linux in a later version. This was the agent's recommendation: no Linux step is tested and no Linux machine was in the plan. Not chosen by Peter.

## Consequences
- The setup finds the Nerd Font, installs the statusline font and waits for the system to find it in a different way on each platform. On Linux it uses `~/.local/share/fonts`, `fc-cache` and `fc-match`/`fc-list` (RES-274, not verified).
- The plan needs a Linux test: the setup steps that need no screen run in the CI of this repo on Ubuntu; the look of the pills in Ghostty and kitty on Linux needs a Linux desktop, which the plan must find, with Peter's approval at that time.
- Windows gets no setup in the first version. The setup tells a Windows user that it supports macOS and Linux, and enables nothing.
- The first release comes later than a release for macOS only.
- Changed by DEC-210 on 2026-12-03: Linux is not supported. DEC-211 removes the Linux setup code and its workflow, and the setup stops on each platform that is not macOS. The mod keeps running on Linux for the tests on GitHub.
