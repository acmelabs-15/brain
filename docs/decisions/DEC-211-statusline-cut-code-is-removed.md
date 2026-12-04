---
id: DEC-211
status: accepted # proposed | accepted | superseded by DEC-NNN
kind: decision # architecture exactly when all three adr-test answers are true
adr-test:
  hard-to-reverse: false
  surprising: false
  real-trade-off: true
from: SPEC-010 # a row (IDEA-NNN#NN, SPEC-NNN#NN), an idea or spec (IDEA-NNN, SPEC-NNN), or user
evidence: [] # the RES files this decision rests on
decided: 2026-12-03 by Peter
---
# DEC-211: The code of the cut terminals and of Linux is removed, not kept unused

DEC-210 cut kitty, Apple Terminal and Linux from the statusline setup, and left open if their code goes or only stays with no use. An inventory of the tree (`session-8/CUT-inventory-result.md` of the scratch folder) gave the sizes. Peter decided on 2026-12-03, in the question dialog: the code is removed ("Remove all").

What goes:

1. **Apple Terminal:** the script `scripts/statusline/setup/apple-terminal.ts`, its test and the three evaluation cases `evals/setup/statusline-apple-terminal*` (21 files, about 970 lines), and each line for it in the setup text, the graders and the tests.
2. **The full font `Brain Mono`,** which exists only for Apple Terminal (DEC-160, DEC-169): `scripts/statusline/font/full-font.ts`, its tests, and the second output of the font build.
3. **kitty:** its lines in the config writer `scripts/statusline/setup/terminals.ts` and its two tests.
4. **Linux in the setup:** the Linux branches of the four setup scripts (`checks.ts`, `install-font.ts`, `nerd-font.ts`, `settings.ts`), their tests, and the workflow `.github/workflows/statusline-setup.yml`, which tests only the Linux setup. The setup stops on each platform that is not macOS, with a clear message.

What stays:

- The mod keeps running on Linux: GitHub runs the tests and the screen test on Ubuntu. The two Linux items of the Directory dialog (`mod/statusline/dialogs.ts`, SPEC-010 R15.6) stay.
- A helper in a shared font file that the font `Brain` also uses stays.
- "kitty graphics" is the name of the picture protocol of the dialog corners in Ghostty and iTerm2. Those lines stay.

## Considered Options
- Remove all but Linux. Not chosen: code and tests stay for a platform that the docs call not supported.
- Remove nothing, and only not offer. Not chosen: about 1,500 lines and 30 tests stay for things that the setup never reaches.

## Consequences
- The cleanup is one large task of about 30 files, most of it deletions. It changes the four setup scripts that Peter's switch uses; the tests of the Mac path cover them.
- One test run on GitHub, on a temporary branch, shows that the tests stay green on Ubuntu.
- DEC-210 names neither `Brain Mono` nor the workflow `statusline-setup.yml`. This record adds them to the cut.
