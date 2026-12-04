---
id: RES-296
status: resolved # in-progress | resolved
outcome: answered
kind: task
from: SPEC-010#31 # a row (IDEA-NNN#NN, SPEC-NNN#NN), an idea or spec (IDEA-NNN, SPEC-NNN), or user
date: 2026-12-01
---
# RES-296: Does Apple Terminal draw the statusline with a full font

## Question
Task 31 runs the test of RES-287 part 5 in Apple Terminal, with screenshots in place of Peter's look (DEC-176). Each of the 4 test profiles A to D shows the test file. Each look of the look table of RES-287 part 5 gets a result. The result decides if the full font `Brain Mono` works in Apple Terminal (DEC-160, DEC-169, SPEC-010 R10.5), and which line spacing task 32 and the setup use (SPEC-010 R11.4, R11.7).

## Answer
Sufficient answer: for each profile A to D, a screenshot of its window, and for each look of the table a result (pass, fail or cannot tell) with what the image shows. Each of the 4 profiles has a screenshot and a result for each look.

**Short answer: D passes, B fails.** A full font draws the statusline correctly in Apple Terminal with the line spacing 0.8333. At line spacing 1 (test B), the row is 24 pixels high, and each round end and divider is about 20 pixels high, so the fill stands 4 pixels above each end. Test D has a row of 20 pixels, and the round ends are as high as the fill. One small fault stays in D: a faint line of 1 pixel on the right side of each divider.

What this tells task 32 and the setup:

- `Brain Mono` works in Apple Terminal (DEC-160 stays as decided). Apple Terminal takes each code from the profile font, with no font substitution, when the font holds the code (tests B and D).
- The profile of the setup sets the line spacing `FontHeightSpacing` to 0.8333 at size 16. At line spacing 1 the look is wrong.
- Apple Terminal makes each cell 10 pixels wide at size 16 on a display with scale 1. The glyphs have an advance of 9.6 points. So a glyph that fills its cell leaves a gap of 0.4 pixel. On the right side of a divider, this gap shows as a darker line (see 4b). Task 32 can close it if the divider glyphs U+E0D6 and U+E0D7 reach a little past the cell edge, as the round end U+E0B6 does (to 1272 of 1200 units). This is a proposal, not a tested fix.
- Apple Terminal shows the 24-bit colors on macOS 27.2.1: `COLORTERM=truecolor`, and the 162 steps of 4a change smoothly.

### Method
- Machine: macOS 27.2.1, Apple Terminal 2.15 (488.9). Apple Terminal did not run before the test.
- Backup: `defaults export com.apple.Terminal` to a file in the session scratchpad. `Default Window Settings` and `Startup Window Settings` were both "Clear Dark".
- Font: `StatuslineFullTest.ttf` copied to `~/Library/Fonts/`. AppKit found the family "Statusline Full Test" (PostScript name `StatuslineFullTest-Regular`) at the first check, before Apple Terminal started.
- Profiles: a copy of each `.terminal` file of the test folder, with 3 keys added: `CommandString` (`clear`, then `sh show.sh`, then a wait for a close file, then `exit`), `RunCommandAsShell` false and `shellExitAction` 0. The originals in the test folder did not change. `open "<copy>.terminal"` started Apple Terminal and opened one window with that profile. This way needed no AppleScript to control Apple Terminal, so macOS showed no Automation dialog.
- Screenshots: the window number came from `CGWindowListCopyWindowInfo` (JXA). `screencapture -l <number> -o -x` saved the window only. `CGPreflightScreenCaptureAccess` gave true before the test, and each image shows the text of the window.
- Each window opened on the external display (scale 1). So each image has 1 pixel for each point, and each cell is 10 by 21 (A), 24 (B, C) or 20 (D) pixels.
- Judgment: each image was read whole, then crops were enlarged with nearest-neighbour scaling. Small scripts measured the pixel rows and columns: the height of the fill and of the round ends, the line at a divider, the box of each icon and of the capital F, the end of each line of 4f, and the color steps of 4a.
- A second pass tried to put the 4 windows on the built-in Retina display with the window-position keys of the 4 profiles. Apple Terminal put them on the external display again. Their content is pixel-identical to the first pass, so the result repeats. No image at scale 2 exists.

### Results

Screenshots: `~/Dev/ACMElabs/brain-statusline-scratch/session-5/t31/A.png` to `D.png`. The second pass is in `repeat/`, the enlarged crops in `zoom/`, the scripts in `tools/`.

| Look | A: statusline font only | B: full font, spacing 1 | C: Nerd Font, no setup | D: full font, spacing 0.8333 |
| --- | --- | --- | --- | --- |
| First line | Pass | Pass | Pass | Pass |
| Parts 1 to 3 | Fail | Fail | Fail | Pass, with the divider line of 4b |
| 4a | Pass | Pass | Pass | Pass |
| 4b | Fail | Fail | Fail | Fail on one point: a line at each divider |
| 4c | Pass | Pass | Fail | Pass |
| 4d | Pass | Pass | Fail | Pass |
| 4e | Pass | Pass | Fail: wrong icons | Pass |
| 4f | Pass | Pass | Pass | Pass |

First line, each profile: `TERM_PROGRAM=Apple_Terminal 488.9  TERM=xterm-256color  COLORTERM=truecolor  columns=168 rows=42`.

Test A (`A.png`, rows of 21 pixels):

- Parts 1 to 3: each round end is a box with a question mark, the "LastResort" glyph, not a round end. The next fill cuts the right side of the left box. The letters come from a thin substitute font that looks like Menlo. The rings, bars, dividers and icons come from the statusline font and look correct. The text is easy to read.
- 4b: each round end is a question-mark box. At the dividers the fill stands above the divider glyph, a small notch.
- 4c: one ring in the first cell, about as high as the F. The second cell holds only the right edge of the ring.
- 4d: the five pieces of each bar join with no gap. Between the two bars there is a gap of 4 pixels.
- 4e: each icon is complete and about as high as the F, with a free cell before the F.
- 4f: the three lines end at the same pixel (x 425).

Test B (`B.png`, rows of 24 pixels):

- Parts 1 to 3: real round ends, rings, bars and icons. Each round end and each divider is lower than the fill. The fill shows a step above each end: the look is not the same as in Ghostty. The text is easy to read.
- 4b: the fill of the F pill covers y 613 to 636 (24 pixels). Its left round end covers y 617 to 635 (about 19.5 pixels). So the end is 4 pixels short at the top and about 1 pixel at the bottom. Each divider is short in the same way, with a dark notch above and below. At the right side of each divider there is a darker line of 1 pixel (as in D).
- 4c: one ring in the first cell (x 29 to 41, y 14 pixels high; the F is 12 pixels). The font draws the ring from 64 units below the baseline to 64 units above the cap height, so the extra pixel at the top and at the bottom is the design. The second cell holds only the right edge of the ring (about 1.4 pixels, also the design).
- 4d: the pieces of each bar join with no gap.
- 4e: each icon is 12 pixels high, as the F, except "commit" (8 pixels, a wide flat shape). No icon is cut, and each icon leaves at least 9 pixels before the F.
- 4f: the three lines end at x 425.

Test C (`C.png`, rows of 24 pixels):

- Parts 1 to 3: the ring and the bar are Runic letters (Apple Symbols). Each divider is a black diamond shape of the Nerd Font. Several icons are other icons from the old fonts `StatuslineBar*`: a magnifier in the "api" pill (the GitHub icon), a bell for "worktree", a chip for "merge". The round ends are the Nerd Font's ends, lower than the fill as in B.
- 4b: the same short round ends as in B, and black diamonds at the dividers.
- 4c and 4d: Runic letters in place of each ring and bar.
- 4e: each icon is as high as the F and is not cut, but 6 of the 10 icons are other icons (git, worktree, merge, commit, credits, GitHub), and the folder is a filled folder.
- 4f: the three lines end at x 425.

Test D (`D.png`, rows of 20 pixels):

- Parts 1 to 3: the pills look as designed: round ends as high as the fill, rings, bars and icons in place. The text is easy to read, and no letter is cut. The divider line of 4b shows at each divider.
- 4b: the fill of the F pill covers y 517 to 556 for the two rows. The left round end of the first row covers y 517 to 535, with a half-covered pixel at 536. So the end is as high as the fill. The divider shape is complete, with no notch. At x 149, the right side of the divider pair, a full-height line of 1 pixel has the color (167, 102, 107) in a fill of (216, 126, 130). That is the line of the look table.
- 4c: as in B: one ring in the first cell, 14 pixels high for an F of 12, by design.
- 4d: each bar is one shape from x 32 to 77 and from x 82 to 127, with no gap inside. The top edge has a faint mark of less than 1 pixel at each join. The gap of 4 pixels between the two bars is the round end of the design.
- 4e: as in B: each icon is 12 pixels high, "commit" 8. None is cut, and each leaves a free space before the F.
- 4f: the three lines end at x 425.

A point of 4b that no profile passes: "The fills of the two rows do not touch." In each profile the fill of the first row touches the fill of the second row, with no dark pixel between them. The fill is the background color of the cell, and Apple Terminal paints it over the full row. The statusline itself puts the spacer row U+2800 after each pill row, so this point does not change the result. UNVERIFIED: that Ghostty gives the same; this test did not open Ghostty.

### What each test tells
- A: with the statusline font of today as the one font of a profile, Apple Terminal takes the letters from a substitute font (it looks like Menlo) and the round ends from LastResort. This confirms the CoreText result of RES-287 part 1. That font alone does not work.
- B: a full font works for each glyph, but not at line spacing 1. Apple Terminal makes a row of 24 pixels for this font at size 16, the number that AppKit gives for the font made by its name (RES-287 part 3).
- C: a person who enables the statusline with no setup sees Runic letters, diamond dividers and wrong icons. The setup must set the font.
- D: the line spacing 0.8333 makes a row of 20 pixels, and the round ends then are as high as the fill. This is the correct look, except the line of 1 pixel at each divider.

### Cleanup
1. Each test window closed itself when its close file appeared. The window list showed no Terminal window after each close.
2. The first quit was `pkill -x Terminal`, with no window open. At the next start, Apple Terminal restored one stale window of profile C. It closed itself, because its close file existed. To leave no stale window, Apple Terminal started once more with a window that closed at once, and quit through `NSRunningApplication.terminate` with no window open. No dialog showed.
3. `defaults import com.apple.Terminal <backup>.plist` restored the keys of the backup. The import does not remove keys that the backup lacks, so `defaults delete` removed the 5 keys that Apple Terminal added: `NSWindow Frame TTWindow Brain test A` to `D`, and `Man Page Window Settings`.
4. After that, `defaults export com.apple.Terminal` gave a property list identical to the backup (`diff` of the two XML files: no difference). `defaults read com.apple.Terminal | grep -c "Brain test"` gave 0. `Default Window Settings` and `Startup Window Settings` are both "Clear Dark".
5. `rm ~/Library/Fonts/StatuslineFullTest.ttf`. AppKit then gave no font for `StatuslineFullTest-Regular`, and `ls` found no file. Apple Terminal does not run.
6. The list of recent documents of Apple Terminal (`com.apple.terminal.sfl4`) did not change (last change 25 August).

### Limits of a judgment from screenshots
- Each image is at scale 1. A fault smaller than 1 pixel, such as a hairline at a join, can show only as a weaker pixel. The look on the built-in Retina display (scale 2) is not tested.
- The images show a printed file, not a Claude Code session. If Claude Code passes the codes of the mod to Apple Terminal with no change stays open (RES-287 part 6, checkpoint 4).
- The test is at font size 16. At a different size the row height and the cell width round in a different way, so 0.8333 can give a different result.
- The colors in each image are in the color space of the display. Converted to sRGB with the profile in the image, the fill is (255, 108, 127) for the code (255, 107, 128). The look of the colors on Peter's display is not judged here.
- The comparison "as in Ghostty" is with the design of the font and the look table, not with a Ghostty window.

## Findings
- Apple Terminal did not run before the test: `pgrep -x Terminal` gave no process. Source: local command, checked 2026-12-01.
- The settings backup holds `Default Window Settings` = "Clear Dark" and `Startup Window Settings` = "Clear Dark", and no "Brain test" key. Source: `defaults export com.apple.Terminal` to /private/tmp/claude-501/-Users-peterkloss-Dev-ACMElabs-brain/e2269a53-4029-40be-8482-f2d2f7fcbaca/scratchpad/t31/terminal-backup.plist (SHA-256 7ef7ad66…5fe376), checked 2026-12-01.
- Screen capture access was granted before the test: `CGPreflightScreenCaptureAccess()` gave true. Source: JXA call through `osascript -l JavaScript`, checked 2026-12-01.
- After the copy of the font, `NSFont.fontWithName("StatuslineFullTest-Regular", 16)` gave the family "Statusline Full Test". Source: JXA call through `osascript -l JavaScript`, checked 2026-12-01.
- `open` of a `.terminal` file starts Apple Terminal, adds the profile to `Window Settings` and opens one window with it. After the run, the settings held the profiles "Brain test A" to "D" and their keys `NSWindow Frame TTWindow Brain test A` to `D`. Source: `defaults read com.apple.Terminal`, checked 2026-12-01.
- The windows were 1700 points wide for 168 columns, so a cell is 10 pixels wide. Their heights were 929 (A), 1055 (B, C) and 887 (D) for 42 rows. Source: `CGWindowListCopyWindowInfo` through /Users/peterkloss/Dev/ACMElabs/brain-statusline-scratch/session-5/t31/tools/wins.js, checked 2026-12-01.
- A pill of 4c has 10 cells and the pills are 100 pixels apart, which confirms the cell width of 10 pixels. Source: /Users/peterkloss/Dev/ACMElabs/brain-statusline-scratch/session-3/row59/test/statusline-rows.txt:27 and /Users/peterkloss/Dev/ACMElabs/brain-statusline-scratch/session-5/t31/D.png, checked 2026-12-01.
- The first line of each window reads `TERM_PROGRAM=Apple_Terminal 488.9  TERM=xterm-256color  COLORTERM=truecolor  columns=168 rows=42`. Source: /Users/peterkloss/Dev/ACMElabs/brain-statusline-scratch/session-5/t31/A.png, B.png, C.png, D.png, checked 2026-12-01.
- In 4a, the largest step between two cells is 3 of 255 in each channel in each profile, with 140 to 149 different colors in 162 cells. Source: /Users/peterkloss/Dev/ACMElabs/brain-statusline-scratch/session-5/t31/tools/band.py on A.png to D.png, checked 2026-12-01.
- In D, the fill of the F pill of 4b is (216, 126, 129) in the display color space and (255, 108, 127) in sRGB. Source: /Users/peterkloss/Dev/ACMElabs/brain-statusline-scratch/session-5/t31/tools/srgb.py on D.png (embedded profile "Display"), checked 2026-12-01.
- In B, at x 335 the fill covers y 613 to 660, and at x 326 the left round end covers y 617 to 635 and y 641 to 659. Source: /Users/peterkloss/Dev/ACMElabs/brain-statusline-scratch/session-5/t31/tools/px.py on B.png, checked 2026-12-01.
- In D, at x 335 the fill covers y 517 to 556, and at x 326 the left round end covers y 517 to 535 and y 537 to 555, with a half-dark pixel at y 536. Source: /Users/peterkloss/Dev/ACMElabs/brain-statusline-scratch/session-5/t31/tools/px.py on D.png, checked 2026-12-01.
- In D, the column x 149 at the right side of the first divider of 4b has the color (167, 102, 107) from y 517 to 555, beside a fill of (216, 126, 130). The columns x 126 to 136 on the left side have the fill color. Source: /Users/peterkloss/Dev/ACMElabs/brain-statusline-scratch/session-5/t31/tools/px.py on D.png, and zoom/D-4b-div.png, checked 2026-12-01.
- In the full test font, the divider glyphs U+E0D6 and U+E0D7 span x 0 to 1200 with an advance of 1200, the round end U+E0B6 spans x 1 to 1272, and U+E0B4 spans x -72 to 1200. The ring track U+16C0 spans y -64 to 1496, and the capital F spans y 0 to 1432. The font has 2000 units per em. Source: /Users/peterkloss/Dev/ACMElabs/brain-statusline-scratch/session-3/row59/test/StatuslineFullTest.ttf (fontTools, tables `glyf`, `hmtx`, `head`, `OS/2`), checked 2026-12-01.
- In B and D, each icon of 4e is 12 pixels high, as the F, except U+100018 "commit" at 8 pixels. Each icon box ends at least 9 pixels before the F. In C the boxes are 12 pixels high too. Source: /Users/peterkloss/Dev/ACMElabs/brain-statusline-scratch/session-5/t31/tools/icons.py on B.png, C.png and D.png, checked 2026-12-01.
- In D, each bar of 4d is one shape from x 32 to 77 and from x 82 to 127, rows 684 to 688. Source: /Users/peterkloss/Dev/ACMElabs/brain-statusline-scratch/session-5/t31/tools/bbox.py on D.png, checked 2026-12-01.
- In each profile, the three lines of 4f go from x 14 to x 425. Source: /Users/peterkloss/Dev/ACMElabs/brain-statusline-scratch/session-5/t31/tools/fourf.py on A.png to D.png, checked 2026-12-01.
- The second pass gave images with the same size and no different pixel below the title bar, for each profile. Source: /Users/peterkloss/Dev/ACMElabs/brain-statusline-scratch/session-5/t31/tools/cmp.py on the files of t31/ and t31/repeat/, checked 2026-12-01.
- The built-in display is 2056 by 1285 points at scale 2, and the external display 5120 by 1440 points at scale 1. Source: `NSScreen.screens` through JXA, checked 2026-12-01.
- After the restore and the 5 deletes, the exported settings are identical to the backup. Source: `diff` of `plutil -convert xml1` copies of terminal-backup.plist and terminal-after.plist in /private/tmp/claude-501/-Users-peterkloss-Dev-ACMElabs-brain/e2269a53-4029-40be-8482-f2d2f7fcbaca/scratchpad/t31/, checked 2026-12-01.

## Follow-ups
- For task 32: the divider glyphs U+E0D6 and U+E0D7 of `Brain Mono` can reach past the cell edge by a small amount, to cover the gap of 0.4 pixel that Apple Terminal leaves at size 16. Does the build do this, and does it change the look in Ghostty?
- For task 33: the setup sets `FontHeightSpacing` 0.8333 in the profile. Does the value hold at other font sizes? A test at a second size and on the Retina display answers it.
- For task 33: `open` of a `.terminal` file adds the profile to the settings and opens a window, with no click. The setup can use this way, with a `.terminal` file that has the font and the line spacing.
- A quit with `pkill` leaves a window state that Apple Terminal restores at its next start. A script that quits Apple Terminal uses a normal quit (`NSRunningApplication.terminate`).

## Next action
None.
