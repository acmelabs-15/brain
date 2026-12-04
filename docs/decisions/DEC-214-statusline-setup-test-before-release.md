---
id: DEC-214
status: accepted # proposed | accepted | superseded by DEC-NNN
kind: decision # architecture exactly when all three adr-test answers are true
adr-test:
  hard-to-reverse: false
  surprising: false
  real-trade-off: true
from: SPEC-010#30 # a row (IDEA-NNN#NN, SPEC-NNN#NN), an idea or spec (IDEA-NNN, SPEC-NNN), or user
evidence: [] # the RES files this decision rests on
decided: 2026-12-03 by Peter
---
# DEC-214: The statusline ships in a new plugin version, and the setup is tested in a throwaway project before the release

Checkpoint 30 of SPEC-010 was "the setup and Peter's switch". One fact stood against it: the setup turns the statusline on for the installed plugin `brain@acmelabs`, which is the release 0.13.0, and that release has no statusline. A full switch before the release leaves Peter's sessions with no statusline. Peter decided on 2026-12-03, in his own words: "the status line should be released as part of a new version of the plugin", and "we should be able to test that all the way through in a throwaway project before we do the release". He then approved the test below in the question dialog ("Build it").

What the test is:

1. **Throwaway:** the project, the config folder of Claude Code with a copy of Peter's `statusLine` command, the key file, the install of the plugin, and a copy of Peter's Ghostty config. A local marketplace with the name `acmelabs` gives the plugin of the branch the name of the release, `brain@acmelabs`, in that config folder. A probe showed it (`session-8/setup-try/` of the scratch folder); Peter's `~/.claude` did not change.
2. **Real, because macOS has one place for each:** the font file `Brain.ttf` in `~/Library/Fonts`, and one new iTerm2 profile. The setup asks before each write.
3. **Peter runs it as a person does:** he says "set up the statusline" and answers each question. That one session uses his login and a real model.
4. **Peter's own statusline keeps working:** his real Ghostty config, which maps its codes to `Statusline Bar 18`, and his real settings stay. In the test he keeps the old `StatuslineBar*` font files.

Peter's own switch comes with the release: the setup runs again on the released plugin, with his real settings and his real Ghostty config.

Peter also said that the setup must ask before it enables the statusline, "not just do it". The setup does that already: it starts only on the request "set up the statusline", and the plan question lists each write, with the switch to `on`, before the first write (`skills/setup-brain/STATUSLINE.md`, step 5). The test shows him that question; a change of it is a new decision.

## Considered Options
- A full switch on the branch before the release. Not chosen: each session of Peter then needs a start flag, and the flag gives the plugin another name than the one that the setup writes.
- The release first, and the first run of the setup on the released plugin. Not chosen: a defect of the setup, for example in iTerm2, then needs a second release.

## Consequences
- Checkpoint 30 is the test in the throwaway project and Peter's look there, in Ghostty and iTerm2. It is no switch of his own statusline.
- `~/.claude/statusline.ts` and its job keep working until the release, not until checkpoint 30.
- The move of his `statusLine` command runs on a copy before the release. Its first run on his real settings is after the release.
- This is the one use of Peter's login and of a real model that DEC-210 did not plan. He approved it with the test.
