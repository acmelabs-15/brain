---
id: DEC-160
status: accepted # proposed | accepted | superseded by DEC-NNN
kind: decision # architecture exactly when all three adr-test answers are true
adr-test:
  hard-to-reverse: false
  surprising: true
  real-trade-off: true
from: IDEA-022#60 # a row (IDEA-NNN#NN, SPEC-NNN#NN), an idea or spec (IDEA-NNN, SPEC-NNN), or user
evidence: [RES-287, RES-269] # the RES files this decision rests on
decided: 2026-12-01 by Peter
---
# DEC-160: The first version supports Apple Terminal, with one full font

## Context
The setup supports Ghostty, kitty and iTerm2, which can map a range of codes to the statusline font (DEC-148). Peter asked if the standard terminal of macOS can be supported too. Apple Terminal has one font for each profile and no such map. The statusline font has no letters, so Apple Terminal needs one full font: the letters of the text font with all shapes and icons of the statusline (RES-287, part 1). No source says how Apple Terminal sizes and places these shapes, and a test that Peter starts himself is ready and did not run (RES-287, parts 3 and 5).

## Decision
Peter decided on 2026-12-01: the first version supports Apple Terminal. The font build gets a second output, the full font, and the setup gets a way to set the font of an Apple Terminal profile. Peter's test of RES-287, part 5, is the first task of this part. If the test fails, Peter decides again.

## Considered Options
- A later version, after the test. This was the agent's recommendation: the first version already has three terminals to test, and the main points for Apple Terminal are not verified. Not chosen by Peter.
- The test before the decision. Not chosen: the test is a task of the plan.

## Consequences
- This changes DEC-148: the setup of the first version supports four terminals. Apple Terminal is the terminal with one font that the rule of DEC-149 applies to: the setup tells the person that it must set that terminal to use the font of Brain, and asks first.
- The full font takes the place of the person's text font in that profile. Its base is Google Sans Code Nerd Font, the font that the build already needs (DEC-124).
- Peter confirmed the family name of the full font in DEC-169. It was the agent's choice inside this decision: the family name of the full font is `Brain Mono`. Peter named it as an idea for the statusline font, and it was kept free for a full font (DEC-158).
- Not verified, and the test shows each point: which font Apple Terminal uses for a code that the profile font does not hold; if it cuts a shape at the edge of its cell, which the ring and each wide icon need; the height of a row and what the line spacing changes; if the 24-bit colors show on macOS 27.2 (RES-287, part 6).
- Not verified, and the test does not show it: if Claude Code passes the 24-bit colors and the special characters of the mod to Apple Terminal with no change. The plan has a look at a real session there.
- Apple says that Terminal has 24-bit colors from macOS 26. The spec says what the setup does on an older macOS.
- The setup can write the font of a profile with `defaults` only while Apple Terminal is closed, or with AppleScript, which starts Apple Terminal and has no value for the line spacing (RES-287, part 4). The spec chooses the way after the test, and says if the setup adds a profile or changes a profile of the person.
- The profile setting "Unicode East Asian Ambiguous characters are wide" must be off, or each divider, round end and icon is two cells wide (RES-287, part 3).
- The test files are in `~/Dev/ACMElabs/brain-statusline-scratch/session-3/row59/test/`. The commands in RES-287 name a temporary folder; the steps use this folder in its place.
- The first release comes later than a release for three terminals.
- Changed by DEC-210 on 2026-12-03: Apple Terminal is not supported. DEC-211 removes its setup script, its evaluation cases and the full font `Brain Mono`.
