---
id: RES-287
status: resolved # in-progress | resolved
outcome: answered
kind: research
from: IDEA-022#59
date: 2026-12-01
---
# RES-287: Apple Terminal and the statusline

## Question
Can Apple Terminal (Terminal.app, the standard terminal of macOS) show the Brain statusline with no map from a code range to a font? With the statusline font as the one font of a profile, does it draw each pill shape, the bar, the ring and each icon at the correct size and place, and does it show the 24-bit colors of the pills?

Needed by IDEA-022#60 ("Does the first version support Apple Terminal?").

## Answer
Sufficient-answer condition, five parts: (1) the code ranges that the statusline uses, and for each if the installed font file holds it, and what Apple Terminal does for a code that the profile font does not hold; (2) if Apple Terminal of the installed macOS shows 24-bit SGR colors, with the source and the versions; (3) what the sources say about the size and place of a wide glyph, of a private-use code, and about line height and baseline; (4) each way to set the font of a profile with no click, with its source and what it writes; (5) a prepared test that Peter starts himself. Parts 1 to 4 can end with "only a look at a window settles it"; then the test of part 5 is the answer for that point. Each part has an answer or a prepared test.

Short answer: not with the statusline font of today. That font holds only the 61 special characters. It holds no letter, no digit, no space, and not the two round ends of a pill. A full font can hold all of them, and a test copy of such a font is prepared. Apple says that Apple Terminal shows 24-bit colors from macOS 26. No source says how Apple Terminal sizes and places these glyphs: only a look at a window settles that, and the test of part 5 is ready.

Words in this record:

- A "code" is one Unicode character code, such as U+E0B4.
- A "cell" is the place of one character in the terminal.
- A "profile" is Apple's word for one set of settings of Apple Terminal. A profile has one font.
- A "full font" is a font that holds the letters, digits and signs for all text.
- A "round end" is the left or right end of a pill. The script calls it a cap.

### 1. The font
The statusline font of today is not a full font. The file `StatuslineBar18.ttf` has 62 glyphs: one empty glyph and 61 glyphs with a code.

| Codes | Use in the statusline | In the font file |
| --- | --- | --- |
| U+0020 to U+007E | Letters, digits, signs and the space | No |
| U+E0B6, U+E0B4 | The two round ends of a pill | No |
| U+E0D6, U+E0D7 | The divider between two parts of a pill | Yes |
| U+16A1 to U+16B4 | Ring, the filled part (20 steps) | Yes |
| U+16C0 to U+16D3 | Ring, the track (20 steps) | Yes |
| U+16D8 to U+16DB | Bar pieces | Yes |
| U+100010 to U+10001A | Icons. The script uses 10 of the 11. | Yes |
| U+2800 | The spacer row under a pill row | No |
| U+100000 to U+100003 | Old bar pieces. The script does not use them. | Yes |

Ghostty hides the three "No" rows today. It takes the letters from the terminal font, and it draws U+E0B4, U+E0B6 and U+2800 itself (RES-269).

What Apple Terminal does for a code that the profile font does not hold: no Apple page says it. The settings have one font and no list of other fonts. The macOS text system (CoreText) gives a substitute font from a list for a code that a font does not hold. This record asked CoreText directly, with the statusline font as the font of the text:

- Letters, digits and signs come from Menlo.
- The two round ends come from the font "LastResort", which draws a box and not a round end.
- The spacer comes from Apple Braille.
- Each other special character comes from the statusline font.

UNVERIFIED: that Apple Terminal uses the same substitutes. Test A of part 5 shows it.

With the normal font of Peter as the profile font (Google Sans Code Nerd Font Mono), CoreText gives the wrong glyphs:

- The ring and the bar come from Apple Symbols, as Runic letters.
- The icons come from an old statusline font (`StatuslineBar7`, `StatuslineBar12`), not from the newest one.
- The dividers and the round ends come from the Nerd Font, with its own shapes.

So no setting of today's fonts gives the correct look. Apple Terminal needs one full font that holds the letters, the two round ends, the spacer and the 56 special characters that the script takes from the statusline font. Test B of part 5 uses a test copy of such a font. UNVERIFIED: that Apple Terminal draws it correctly.

### 2. Colors
- Installed: macOS 27.2.1 (build 26B131) and Apple Terminal 2.15 (488.9).
- Apple's feature list for macOS Tahoe 26 says, in its Terminal entry: "With 24-bit color support, your commands now have over 16 million color choices."
- The program file of the installed Apple Terminal holds the texts `COLORTERM`, `truecolor` and `supportsDirectColor`.
- The release notes of macOS 27 and of macOS 27.2 name no change of color in Terminal.
- The Terminal user guide for macOS 27 does not name 24-bit color.

So the sources say yes, from macOS 26. No Apple page says it for macOS 27.2.1 in these words, and no page names the two codes `ESC[38;2;r;g;bm` and `ESC[48;2;r;g;bm`. Only a look at a window settles it for this machine. The test prints the value of `COLORTERM` and a color band of 162 steps (part 4a of the test file).

UNVERIFIED: that Claude Code passes the 24-bit codes of the mod to Apple Terminal with no change. No source in this record says how Claude Code selects its colors for a terminal. The test prints a file, so it does not show this.

### 3. Size and place
Apple publishes nothing about the size and place of a glyph in Apple Terminal. What the sources and the files say:

Width:

- Each glyph of the statusline font has an advance of one cell (1200 of 2000 units, 9.6 points at size 16).
- An icon is wider than its cell. The folder icon goes from -250 to 1450 units, so it goes 250 units past each cell edge.
- A track glyph of the ring lies in the cell to its left, fully or for its largest part. This is the design of the ring: two cells make one ring.
- A bar piece goes 200 units past its cell edge.
- UNVERIFIED: that Apple Terminal draws the part of a glyph that is outside its cell. If it cuts a glyph at the cell edge, the ring loses its track and each wide icon loses its sides.

Private-use codes:

- Apple Terminal has the setting "Unicode East Asian Ambiguous characters are wide", for each profile. Unicode gives the width "Ambiguous" to each private-use code. So with this setting on, each divider, each round end and each icon is two cells wide, and the layout breaks.
- The setting is off in each profile of this machine.
- The ring, the bar and the spacer are not private-use codes. Their width is "Neutral".

Line height and baseline:

- Apple Terminal has no setting for the baseline. Ghostty has `adjust-font-baseline = -1` on this machine.
- A profile has two numbers, `FontHeightSpacing` (line spacing) and `FontWidthSpacing` (character spacing). Each is 1 in the profile "Clear Dark".
- The program file of Apple Terminal holds the names `calculateCellSize` and `defaultLineHeightForFont:`. The second name is a function of macOS (AppKit). UNVERIFIED: that Apple Terminal takes the cell height from this function.
- AppKit gives these line heights at size 16: 20 for the statusline font, 19 for Menlo, and 24 for Google Sans Code Nerd Font Mono SemiBold. Ghostty uses a cell of 20 pixels for the same Nerd Font (RES-274).
- AppKit gives 20 for the same Nerd Font when the font object is made in a different way. So the number 24 is not certain for Apple Terminal.
- The dividers and the round ends are 20.03 points high at size 16. In a line of 24 points they do not fill the line: the fill of a pill is then higher than its ends.
- A report from 2022 shows this fault in Apple Terminal with a Nerd Font: a gap above the Powerline glyphs, which went away at a line spacing of about 0.8.

So the size and place are not known from sources. Tests B and D of part 5 show the cell height with a full font, at line spacing 1 and at 0.8333 (20 / 24).

### 4. How a setup can set the font of a profile
The font of a profile is the value `Font` of that profile. It holds the PostScript name of the font and the size.

| Way | Source | What it writes | Clicks |
| --- | --- | --- | --- |
| A `.terminal` profile file | Terminal user guide, "Import and export Terminal profiles" | One new profile in the settings of Apple Terminal (the key `Window Settings` of the domain `com.apple.Terminal`). No profile of the person changes. | The guide gives two ways, each with clicks: Import in the Profiles settings, or drag the file to the profiles list. |
| `open` with a `.terminal` file | `Info.plist` of Apple Terminal: it is an editor for the type "Terminal settings" | UNVERIFIED: what Apple Terminal does with the file. It starts Apple Terminal. | None, if it works. |
| `defaults write` or `defaults import` | `man defaults` | The same key `Window Settings`, directly in the settings file. A setup can add a profile or change the `Font` value of a profile. | None. |
| AppleScript (`osascript`) | The scripting dictionary of Apple Terminal, and the Terminal user guide | `font name` and `font size` of one profile ("settings set"), and `default settings`. | See below. |

Limits of each way:

- `defaults`: the man page says "you shouldn't modify the defaults of a running application", because the application "won't see the change and might even overwrite the default". So Apple Terminal must be closed. The `Font` value is binary data, so the command is long. The man page also warns that a later release limits the `defaults` command.
- AppleScript: the dictionary lets a script read the profiles and set the values of a profile. The list of profiles is read-only, so a script cannot add a profile. No value for the line spacing is in the dictionary. A script starts Apple Terminal. macOS has a privacy setting "Automation" for an app that controls a different app. UNVERIFIED: that macOS asks the person with a dialog at the first run.
- In each way, the font must be installed first. UNVERIFIED: what Apple Terminal shows when the font of a profile is not installed.
- A new profile does not become the profile of new windows. The setup must also set `Default Window Settings` and `Startup Window Settings`, or change the font of the person's own profile. The second way changes the font of all text in that profile.

The rule of DEC-149 fits each way: the setup asks before it changes the font.

### 5. The test that Peter starts
The test folder is prepared. Nothing in it ran in Apple Terminal.

```
/private/tmp/claude-501/-Users-peterkloss-Dev-ACMElabs-brain/9d9a0591-ec7c-4aba-9a43-100483f1193d/scratchpad/row59/test
```

The folder is in a temporary place: a restart of the Mac can clear it.

| File | Content |
| --- | --- |
| `statusline-rows.txt` | The rows of `~/.claude/statusline.ts` with their color codes, from three runs: the one-row layout, the two-row layout, and the two-row layout with warning and critical levels. Then a sheet with each special character. |
| `show.sh` | Prints what the terminal reports (`TERM_PROGRAM`, `TERM`, `COLORTERM`, columns and rows), then the text file. It writes nothing. |
| `Brain test A.terminal` | Profile with the statusline font of today (`StatuslineBar18-Regular`, size 16). |
| `Brain test B.terminal` | Profile with the full test font (`StatuslineFullTest-Regular`, size 16). |
| `Brain test C.terminal` | Profile with Peter's normal font (Google Sans Code Nerd Font Mono SemiBold, size 16) and no statusline font. |
| `Brain test D.terminal` | As B, with line spacing 0.8333. |
| `StatuslineFullTest.ttf` | The full test font: a copy of Google Sans Code Nerd Font Mono SemiBold with the 61 glyphs of the statusline font at their codes. It is a test file, not the build of the plugin. |

Each profile has a dark background, 168 columns and 42 rows. The window is about 1,620 points wide.

Steps, in this order:

1. Install the test font, before Apple Terminal starts. It is necessary for tests B and D only. Run this in Ghostty:

```
cp "/private/tmp/claude-501/-Users-peterkloss-Dev-ACMElabs-brain/9d9a0591-ec7c-4aba-9a43-100483f1193d/scratchpad/row59/test/StatuslineFullTest.ttf" ~/Library/Fonts/
```

   Change: one new file, `~/Library/Fonts/StatuslineFullTest.ttf`. macOS then has the font family "Statusline Full Test".

2. Open Apple Terminal. Choose Terminal > Settings, then click Profiles.

   Change: Apple Terminal writes its own state, such as the time of its last start.

3. Click the Action pop-up menu under the profiles list, then choose Import. Press Command-Shift-G, paste the path of the test folder, and press Return. Select `Brain test A.terminal`, then click Open. Do the same for B, C and D.

   Change: one new profile for each file, in the settings of Apple Terminal. Then make sure that the word "Default" is still under "Clear Dark". If it is not, select "Clear Dark" and click Default.

4. Choose Shell > New Window > Brain test A. In the new window, run:

```
sh "/private/tmp/claude-501/-Users-peterkloss-Dev-ACMElabs-brain/9d9a0591-ec7c-4aba-9a43-100483f1193d/scratchpad/row59/test/show.sh"
```

   Change: none in the profiles. Apple Terminal can save the position of the window.

5. Do step 4 again with Brain test B, C and D.

What to look at in each window:

| Place | Correct look |
| --- | --- |
| First line | `TERM_PROGRAM=Apple_Terminal` and a value for `COLORTERM` |
| Parts 1 to 3 | The pills look the same as in Ghostty. The text is easy to read. |
| 4a | One smooth change of color, with no bands |
| 4b | Round ends as high as the fill. No line and no gap at a divider. The fills of the two rows do not touch. |
| 4c | One ring in the first cell, as high as the capital F. The second cell is empty. |
| 4d | The pieces of one bar join with no gap. |
| 4e | Each icon is as high as the capital F and is not cut. |
| 4f | The three lines have the same length. |

What each test tells:

- A: the statusline font of today as the one font of a profile. It shows which font Apple Terminal uses for the letters and for the round ends.
- B: a full font. If B is correct, Apple Terminal can show the statusline, and the build must make a full font for it.
- C: no setup. It shows what a person sees who enables the statusline in Apple Terminal with no change of the font.
- D: it shows if the line spacing corrects a fill that is higher than the round ends in B.

How to remove the test:

1. In Apple Terminal, choose Terminal > Settings, then click Profiles. Select each "Brain test" profile and click the Remove button under the profiles list.
2. Quit Apple Terminal.
3. Remove the test font:

```
rm ~/Library/Fonts/StatuslineFullTest.ttf
```

4. Optional. Apple Terminal can keep one window position for each test profile, in a key such as `NSWindow Frame TTWindow Brain test A`. This command shows them:

```
defaults read com.apple.Terminal | grep "Brain test"
```

How to make the files again, if the folder is gone. Each tool is in the folder `tools` beside the folder `test`:

```
python3 -I tools/make-fixtures.py <row59 folder>
bun tools/make-rows.ts
uv run --with fonttools python3 -I tools/make-full-test-font.py ~/Library/Fonts/GoogleSansCodeNerdFontMono-SemiBold.ttf ~/Library/Fonts/StatuslineBar18.ttf test/StatuslineFullTest.ttf "Statusline Full Test"
uv run --with pyobjc-framework-Cocoa python3 -I tools/make-profiles.py test
```

### 6. Contrary evidence and what stays unknown
Contrary evidence:

- The task brief and DEC-124 call the statusline font "a changed copy of Google Sans Code Nerd Font". The file keeps the name records and the metrics of that font, but it holds no letter and no digit.
- Apple writes "built-in support for Powerline glyphs". The font that Apple Terminal brings (SF Mono Terminal) holds only 8 Powerline codes: U+E0A0 to U+E0A3 and U+E0B0 to U+E0B3. It does not hold the round ends U+E0B4 and U+E0B6. A forum post says that a person must choose that font to get the glyphs.
- Apple's sentence about 24-bit color is under the heading "New fonts", and it is for macOS 26, not for the installed macOS 27.2.1.
- Older pages say that Apple Terminal has only 256 colors. They are from before macOS 26.
- AppKit gives two line heights for the same Nerd Font at size 16: 24 and 20.

UNVERIFIED, and only a look at a window settles each point:

- Which substitute font Apple Terminal uses for a code that the profile font does not hold.
- If Apple Terminal draws the part of a glyph that is outside its cell.
- The cell height and the place of the baseline for each font, and what the line spacing changes.
- If the 24-bit colors show with no change on macOS 27.2.1.

UNVERIFIED, and the test does not show it:

- If Claude Code passes the 24-bit codes and the special characters of the mod to Apple Terminal with no change.
- What `open` does with a `.terminal` file, and if Import changes the default profile.
- If `defaults write` of a profile works as this record describes. No command of this kind ran.
- Why AppKit gives 24 for the Nerd Font.
- How the look is at a font size other than 16, and on a display with a different scale.

## Findings

### Capability check
- The Skill tool loaded `brain:source-driven-development`; its source hierarchy, retrieval safety and citation rules apply here. Source: /Users/peterkloss/.claude/plugins/cache/acmelabs/brain/0.13.0/skills/source-driven-development/SKILL.md:1, checked 2026-12-01.
- Local reads answered, and `uv run --with fonttools` read the tables of the font file with no install into the system Python. Source: /private/tmp/claude-501/-Users-peterkloss-Dev-ACMElabs-brain/9d9a0591-ec7c-4aba-9a43-100483f1193d/scratchpad/row59/tools/cmap.py (run on /Users/peterkloss/Library/Fonts/StatuslineBar18.ttf), checked 2026-12-01.
- Web reads answered: `curl` got the Terminal user guide with HTTP 200, and the page names macOS 27 and the guide version 2.15 in its link `/guide/terminal/trml4299c696/2.15/mac/27`. Source: https://support.apple.com/guide/terminal/import-and-export-terminal-profiles-trml4299c696/mac (ETag `aaa4f7741191037209d8febac312adc1--gzip`, Last-Modified Tue, 17 Nov 2026), checked 2026-12-01.

### Versions
- The installed system is macOS 27.2.1, build 26B131. Source: /System/Library/CoreServices/SystemVersion.plist (command `sw_vers`), checked 2026-12-01.
- The installed Apple Terminal is version 2.15, build 488.9. Source: /System/Applications/Utilities/Terminal.app/Contents/Info.plist (`CFBundleShortVersionString`, `CFBundleVersion`), checked 2026-12-01.

### The font
- `StatuslineBar18.ttf` has 62 glyphs and 61 codes: U+16A1-U+16B4, U+16C0-U+16D3, U+16D8-U+16DB, U+E0D6-U+E0D7, U+100000-U+100003 and U+100010-U+10001A. It has no glyph at U+0020, U+0041, U+0061, U+0030, U+0025, U+002F, U+0024, U+2022, U+2026, U+2800, U+E0B4 or U+E0B6. Source: /Users/peterkloss/Library/Fonts/StatuslineBar18.ttf (fontTools `getBestCmap`, through /private/tmp/claude-501/-Users-peterkloss-Dev-ACMElabs-brain/9d9a0591-ec7c-4aba-9a43-100483f1193d/scratchpad/row59/tools/cmap.py), checked 2026-12-01.
- The font has 2000 units per em, `hhea` ascent 1932, descent -572 and line gap 0, a cap height of 1432, the fixed-pitch flag in `post`, and an advance of 1200 units for each glyph. Source: /Users/peterkloss/Library/Fonts/StatuslineBar18.ttf (tables `head`, `hhea`, `OS/2`, `post`, `hmtx`), checked 2026-12-01.
- The script takes the round ends of a pill from U+E0B6 and U+E0B4. Source: /Users/peterkloss/.claude/statusline.ts:270-271, checked 2026-12-01.
- The script takes the bar pieces from U+16D8-U+16DB, the dividers from U+E0D6 and U+E0D7, the ring from U+16A0 plus a step and U+16C0 plus a step, and the icons from U+100010-U+10001A. Source: /Users/peterkloss/.claude/statusline.ts:283-286, :378-379, :505-506 and :307-319, checked 2026-12-01.
- The script puts the spacer U+2800 on a row after each pill row. Source: /Users/peterkloss/.claude/statusline.ts:891-900, checked 2026-12-01.
- Three runs of the script printed these codes above U+007E, and no other: U+16A1-U+16B4, U+16C0-U+16D3, U+16D8-U+16DB, U+2800, U+E0B4, U+E0B6, U+E0D6, U+E0D7 and 10 icon codes of U+100010-U+10001A. Source: /private/tmp/claude-501/-Users-peterkloss-Dev-ACMElabs-brain/9d9a0591-ec7c-4aba-9a43-100483f1193d/scratchpad/row59/test/statusline-rows.txt, checked 2026-12-01.
- The Ghostty config maps U+100000-U+10001F, U+E0D6-U+E0D7 and U+16A0-U+16DF to "Statusline Bar 18". The terminal font is "GoogleSansCode Nerd Font Mono" SemiBold at size 16, with `adjust-font-baseline = -1`. Source: /Users/peterkloss/.config/ghostty/config:5-10 and :24-26, checked 2026-12-01.
- The Text settings of a profile have one font: "To change the font used, click Change in the Font section, then select the font, typeface, and size." The page for macOS 27 lists no second font and no map from a code range to a font. Source: https://support.apple.com/guide/terminal/change-profiles-text-settings-trmltxt/mac , checked 2026-12-01.
- `CTFontCreateForString` "Returns a font reference that most accurately maps the string range based on the current font", and the result is "The best substitute font from the cascade list of the current font that can encode the specified string range". Source: https://developer.apple.com/documentation/coretext/ctfontcreateforstring(_:_:_:) (read as its data file https://developer.apple.com/tutorials/data/documentation/coretext/ctfontcreateforstring(_:_:_:).json), checked 2026-12-01.
- The cascade list of a font "is a CFArray object containing CTFontDescriptor elements. If unspecified, the global cascade list is used". Source: https://developer.apple.com/documentation/coretext/kctfontcascadelistattribute (read as its data file https://developer.apple.com/tutorials/data/documentation/coretext/kctfontcascadelistattribute.json), checked 2026-12-01.
- With `StatuslineBar18-Regular` at size 16 as the font, `CTFontCreateForString` gives Menlo-Regular for U+0020, U+0041, U+0061, U+0035, U+0025, U+002F, U+0024, U+2022 and U+2026. It gives AppleBraille for U+2800 and LastResort for U+E0B4 and U+E0B6. It gives the statusline font for U+E0D6, U+E0D7, U+16A1, U+16B4, U+16C0, U+16D8, U+16DB, U+100000, U+100010, U+100013 and U+10001A. Source: /private/tmp/claude-501/-Users-peterkloss-Dev-ACMElabs-brain/9d9a0591-ec7c-4aba-9a43-100483f1193d/scratchpad/row59/tools/ct.py (run with pyobjc CoreText on macOS 27.2.1), checked 2026-12-01.
- The default cascade list of `StatuslineBar18-Regular` starts with Menlo-Regular, Monaco, .AppleSymbolsFB, CourierNewPSMT and Helvetica. Source: /private/tmp/claude-501/-Users-peterkloss-Dev-ACMElabs-brain/9d9a0591-ec7c-4aba-9a43-100483f1193d/scratchpad/row59/tools/ct.py (`CTFontCopyDefaultCascadeListForLanguages`), checked 2026-12-01.
- With `GoogleSansCodeNFM-SemiBold` at size 16 as the font, `CTFontCreateForString` gives AppleSymbols for U+16A1, U+16B4, U+16C0, U+16D8 and U+16DB. It gives StatuslineBar4-Regular for U+100000, StatuslineBar7-Regular for U+100010 and U+100013, and StatuslineBar12-Regular for U+10001A. U+2800, U+E0B4, U+E0B6, U+E0D6 and U+E0D7 stay in the Nerd Font. Source: /private/tmp/claude-501/-Users-peterkloss-Dev-ACMElabs-brain/9d9a0591-ec7c-4aba-9a43-100483f1193d/scratchpad/row59/tools/ct.py, checked 2026-12-01.
- The program file of Apple Terminal holds the method name `-[TTView drawAttributedString:forLine:inContext:atPoint:isTextMarked:size:containsCursor:atColumn:containsInsertionPoint:atColumn:selectedTextRanges:selectionColor:withANSIBackgroundColor:]`. Source: /System/Applications/Utilities/Terminal.app/Contents/MacOS/Terminal (command `strings -a`), checked 2026-12-01.
- Apple Terminal brings its own fonts, among them `SFMono-Terminal.ttf` (family "SF Mono Terminal"). Of the private-use codes it holds U+E0A0-U+E0A3, U+E0B0-U+E0B3, U+F6D5-U+F6D8 and U+F8FF. It holds no glyph at U+E0B4, U+E0B6, U+E0D6, U+E0D7, U+16A1, U+16D8, U+2800 or U+100010. Source: /System/Applications/Utilities/Terminal.app/Contents/Resources/Fonts/SFMono-Terminal.ttf (fontTools `getBestCmap`, through /private/tmp/claude-501/-Users-peterkloss-Dev-ACMElabs-brain/9d9a0591-ec7c-4aba-9a43-100483f1193d/scratchpad/row59/tools/has.py), checked 2026-12-01.
- The default profile and the startup profile of this machine are "Clear Dark", and its font is `SFMonoTerminal-Regular` at size 12. Source: /Users/peterkloss/Library/Preferences/com.apple.Terminal.plist (read through `defaults export com.apple.Terminal -`, keys `Default Window Settings`, `Startup Window Settings` and `Window Settings`), checked 2026-12-01.
- A forum post about Terminal of macOS Tahoe says: "You need to choose SF Mono Terminal font, or use the theme that has the font configured already (e.g., Clear Dark)." This is a user report, not an Apple source. Source: https://forums.macrumors.com/threads/apples-terminal-app-gets-colorful-redesign-in-macos-tahoe.2459101/page-4 , checked 2026-12-01.

### Colors
- Apple's feature list for macOS Tahoe has a Terminal entry with three items. "New fonts": "With 24-bit color support, your commands now have over 16 million color choices." "Powerline glyphs": "With built-in support for Powerline glyphs, you can now add informative status bars and prompts to your experience". Source: https://www.apple.com/os/pdf/All_New_Features_macOS_Tahoe_Sept_2025.pdf (page 15 of 16, Last-Modified Mon, 15 Sep 2025), checked 2026-12-01.
- The program file of the installed Apple Terminal holds the texts `DirectColor`, `truecolor`, `COLORTERM`, `supportsDirectColor`, `TERM_PROGRAM` and `xterm-256color`. Source: /System/Applications/Utilities/Terminal.app/Contents/MacOS/Terminal (command `strings -a`), checked 2026-12-01.
- The release notes of macOS 27 have one Terminal entry, a resolved issue: "Terminal might hang when you click Terminate in the “Do you want to terminate running process…” dialog". They name no change of color. Source: https://developer.apple.com/documentation/macos-release-notes/macos-27-release-notes (read as its data file https://developer.apple.com/tutorials/data/documentation/macos-release-notes/macos-27-release-notes.json), checked 2026-12-01.
- The release notes of macOS 27.2 do not contain the word "Terminal". Source: https://developer.apple.com/documentation/macos-release-notes/macos-27_2-release-notes (read as its data file https://developer.apple.com/tutorials/data/documentation/macos-release-notes/macos-27_2-release-notes.json), checked 2026-12-01.
- The Text settings page for macOS 27 names "Display ANSI colors" and "ANSI Colors". It does not name 24-bit color. Source: https://support.apple.com/guide/terminal/change-profiles-text-settings-trmltxt/mac , checked 2026-12-01.
- The script sends 24-bit colors: the fill of a pill is `ESC[48;2;255;107;128m` and its text is `ESC[38;2;255;232;238m`. Source: /Users/peterkloss/.claude/statusline.ts:290-293, checked 2026-12-01.

### Size and place
- In the statusline font, the folder icon (U+100010) has an outline from x -250 to x 1450, with an advance of 1200. The track glyph U+16C0 has an outline from x -1380 to x 180, and the track glyphs U+16C6 to U+16D3 end left of x 0. A bar piece (U+16D9) goes from x -200 to x 1400. A divider fills x 0 to 1200 and y -572 to 1932. Source: /Users/peterkloss/Library/Fonts/StatuslineBar18.ttf (tables `glyf` and `hmtx`, through /private/tmp/claude-501/-Users-peterkloss-Dev-ACMElabs-brain/9d9a0591-ec7c-4aba-9a43-100483f1193d/scratchpad/row59/tools/cmap.py), checked 2026-12-01.
- The Advanced settings of a profile have the option "Unicode East Asian Ambiguous characters are wide: Treat the characters as East Asian Wide; otherwise, the characters are treated as East Asian Narrow". Source: https://support.apple.com/guide/terminal/change-profiles-advanced-settings-trmladvn/mac , checked 2026-12-01.
- Unicode 18.0 gives the East Asian width "A" (Ambiguous) to U+E000-U+F8FF, U+F0000-U+FFFFD and U+100000-U+10FFFD. It gives "N" (Neutral) to U+16A0-U+16EA and to U+2800-U+28FF. Source: https://www.unicode.org/Public/UCD/latest/ucd/EastAsianWidth.txt (lines 716, 1308, 1695, 2751 and 2752), checked 2026-12-01.
- No profile of this machine holds the key `EastAsianAmbiguousWide`. Source: /Users/peterkloss/Library/Preferences/com.apple.Terminal.plist (read through `defaults read com.apple.Terminal`), checked 2026-12-01.
- The profile file "Clear Dark" of the app holds the keys `Font`, `FontAntialias`, `FontHeightSpacing` (1) and `FontWidthSpacing` (1). Source: /System/Applications/Utilities/Terminal.app/Contents/Resources/Initial Settings/Clear Dark.terminal:166-180, checked 2026-12-01.
- The program file of Apple Terminal holds the names `calculateCellSize`, `cellSizeForProfile:controller:kern:`, `defaultLineHeightForFont:`, `_baselineOffset`, `_leading`, `FontHeightSpacing`, `FontWidthSpacing` and `EastAsianAmbiguousWide`. Source: /System/Applications/Utilities/Terminal.app/Contents/MacOS/Terminal (command `strings -a`), checked 2026-12-01.
- `defaultLineHeight(for:)` of `NSLayoutManager` "Returns the default line height for a line of text that uses a specified font", and "The value returned may vary according to the layout manager’s typesetter behavior". Source: https://developer.apple.com/documentation/appkit/nslayoutmanager/defaultlineheight(for:) (read as its data file https://developer.apple.com/tutorials/data/documentation/appkit/nslayoutmanager/defaultlineheight(for:).json), checked 2026-12-01.
- For a font made with `NSFont.fontWithName` at size 16, that function gives 20 for `StatuslineBar18-Regular`, 19 for `Menlo-Regular`, and 24 for `GoogleSansCodeNFM-SemiBold` and for `FiraCodeNF-Reg`. Source: /private/tmp/claude-501/-Users-peterkloss-Dev-ACMElabs-brain/9d9a0591-ec7c-4aba-9a43-100483f1193d/scratchpad/row59/tools/lh2.py (run with pyobjc AppKit on macOS 27.2.1), checked 2026-12-01.
- At size 16 the largest advance is 9.6 points for `StatuslineBar18-Regular` and for `GoogleSansCodeNFM-SemiBold`, and 9.63 points for `Menlo-Regular`. The cap height of the statusline font is 11.456 points. Source: /private/tmp/claude-501/-Users-peterkloss-Dev-ACMElabs-brain/9d9a0591-ec7c-4aba-9a43-100483f1193d/scratchpad/row59/tools/lh.py and /private/tmp/claude-501/-Users-peterkloss-Dev-ACMElabs-brain/9d9a0591-ec7c-4aba-9a43-100483f1193d/scratchpad/row59/tools/ct.py (run with pyobjc AppKit on macOS 27.2.1), checked 2026-12-01.
- For the same two Nerd Fonts made with `CTFontCreateWithName` at size 16, the function gives 20. The ascent is 15.456 and the descent 4.576 in each case, with a leading of 0. Source: /private/tmp/claude-501/-Users-peterkloss-Dev-ACMElabs-brain/9d9a0591-ec7c-4aba-9a43-100483f1193d/scratchpad/row59/tools/lh2.py, checked 2026-12-01.
- For the full test font, the function gives 24 at size 16 when the font is made by its name, and 20 when it is made from the file. A copy of the font with the typo-metrics flag off gives the same two numbers. Source: /private/tmp/claude-501/-Users-peterkloss-Dev-ACMElabs-brain/9d9a0591-ec7c-4aba-9a43-100483f1193d/scratchpad/row59/tools/lh3.py (the font was registered for one process only), checked 2026-12-01.
- A report of 2022 for Terminal.app on macOS 12.4 with a Fira Code Nerd Font says: "Some powerline glyphs seem to be smaller than the box height", "It seems to be related to the line spacing setting in the font selection window. It is 1 by default", and the fault "disappears if I set it down to about 0.8". A maintainer answered: "I believe this is the HHEA vs TYPO vs WIN problem." This is a user report, not an Apple source. Source: https://github.com/ryanoasis/nerd-fonts/issues/843 , checked 2026-12-01.
- The Nerd Fonts change that followed says about the cell height: "This is a little bit complicated and not really specified, each font rendering application or engine can handle the font metrics differently". Source: https://github.com/ryanoasis/nerd-fonts/pull/1060 (merged 2023-01-22), checked 2026-12-01.

### How a setup can set the font
- The Terminal user guide gives two ways to import a profile: "Click the Action pop-up menu, choose Import, select the file that contains the profile, then click Open", or "Drag the file that contains the profile from the Finder to the profiles list." "The exported files end with a .terminal extension". Source: https://support.apple.com/guide/terminal/import-and-export-terminal-profiles-trml4299c696/mac , checked 2026-12-01.
- A `.terminal` file of the app is an XML property list with the keys of one profile, among them `name`, `type` ("Window Settings"), `ProfileCurrentVersion` (2.09), `Font`, `FontAntialias`, `FontHeightSpacing`, `FontWidthSpacing`, `columnCount` and `rowCount`. Source: /System/Applications/Utilities/Terminal.app/Contents/Resources/Initial Settings/Clear Dark.terminal:1-219, checked 2026-12-01.
- The `Font` value is a keyed archive (`NSKeyedArchiver`) of an `NSFont`. It holds `NSName` (the PostScript name, such as `SFMonoTerminal-Regular`), `NSSize` and `NSfFlags` (16). Source: /System/Applications/Utilities/Terminal.app/Contents/Resources/Initial Settings/Clear Dark.terminal:166-176 (decoded with /private/tmp/claude-501/-Users-peterkloss-Dev-ACMElabs-brain/9d9a0591-ec7c-4aba-9a43-100483f1193d/scratchpad/row59/tools/readprofile.py), checked 2026-12-01.
- The settings of Apple Terminal on this machine hold a dictionary `Window Settings` with 12 profiles, each with the same keys as a `.terminal` file, and the keys `Default Window Settings` and `Startup Window Settings`. Source: /Users/peterkloss/Library/Preferences/com.apple.Terminal.plist (read through `defaults export com.apple.Terminal -`), checked 2026-12-01.
- Apple Terminal declares the document type "Terminal settings" (`com.apple.terminal.settings`) with the role Editor. Source: /System/Applications/Utilities/Terminal.app/Contents/Info.plist (`CFBundleDocumentTypes`), checked 2026-12-01.
- `defaults` can write a value with `write domain key 'value'`, add pairs to a dictionary with `-dict-add`, write raw bytes with `-data`, and read a whole domain from a file with `import domain path`. Source: /usr/share/man/man1/defaults.1 (command `man defaults`, lines 80, 119, 187 and 226 of the formatted page), checked 2026-12-01.
- The man page says: "Since applications do access the defaults system while they're running, you shouldn't modify the defaults of a running application. If you change a default in a domain that belongs to a running application, the application won't see the change and might even overwrite the default." It also says: "WARNING: The defaults command will be changed in an upcoming major release to only operate on preferences domains". Source: /usr/share/man/man1/defaults.1 (command `man defaults`, lines 46-50 and 169-172 of the formatted page), checked 2026-12-01.
- The scripting dictionary of Apple Terminal has the class "settings set" with the properties `name`, `font name` ("The name of the font used to display the tab’s contents"), `font size` (an integer) and `font antialiasing`. It has no property for the line spacing or the character spacing. Source: /System/Applications/Utilities/Terminal.app/Contents/Resources/Terminal.sdef:365-400, checked 2026-12-01.
- In the dictionary, the application has the element "settings set" with `access="r"`, and the properties `default settings` ("The settings set used for new windows") and `startup settings`. Source: /System/Applications/Utilities/Terminal.app/Contents/Resources/Terminal.sdef:353-362, checked 2026-12-01.
- The Terminal user guide says: "Terminal is a scriptable app that responds to AppleScript commands. These commands are described in Terminal’s AppleScript dictionary", and "You can run AppleScript scripts from Terminal using the osascript command". Source: https://support.apple.com/guide/terminal/automate-tasks-using-applescript-and-terminal-trml1003/mac , checked 2026-12-01.
- macOS has a privacy setting for an app that controls a different app: "Choose Apple menu > System Settings, then click Privacy & Security in the sidebar", "Click Automation", "For each app in the list, turn the ability to control other apps on or off". Source: https://support.apple.com/guide/mac-help/allow-apps-to-control-other-apps-on-mac-mchl07817563/mac , checked 2026-12-01.
- "When you open Terminal, the first window you see uses the startup profile. The default profile is used when you open additional windows." A person sets the default profile with "Select the profile that you want to use as the default profile. Click Default at the bottom of the profiles list". Source: https://support.apple.com/guide/terminal/default-startup-terminal-window-profiles-trml5856b1f2/mac , checked 2026-12-01.
- A person opens a window with one profile with "Choose Shell > New Window, then choose a profile from the list of profiles at the end of the menu", and removes a profile with "Select the profile you want to remove. Click the Remove button under the profiles list". Source: https://support.apple.com/guide/terminal/open-new-terminal-windows-and-tabs-trmlb20c7888/mac and https://support.apple.com/guide/terminal/profiles-change-terminal-windows-trml107/mac , checked 2026-12-01.

### The test
- The test text file holds the output of three runs of `~/.claude/statusline.ts` with `STATUSLINE_COLUMNS=166`: 2 rows of 162 and 1 cells (one-row layout), 4 rows of 72, 1, 158 and 1 cells, and 4 rows of 81, 1, 160 and 1 cells (two-row layout). Then it holds a sheet that the tool made with the codes and the colors of the script. Source: /private/tmp/claude-501/-Users-peterkloss-Dev-ACMElabs-brain/9d9a0591-ec7c-4aba-9a43-100483f1193d/scratchpad/row59/tools/make-rows.ts and /private/tmp/claude-501/-Users-peterkloss-Dev-ACMElabs-brain/9d9a0591-ec7c-4aba-9a43-100483f1193d/scratchpad/row59/test/statusline-rows.txt, checked 2026-12-01.
- The script ran with a throwaway `HOME` and with `STATUSLINE_CREDITS` set, as in RES-279. After the runs, the throwaway home held only its `.claude.json` and one cache file of Bun. Source: /private/tmp/claude-501/-Users-peterkloss-Dev-ACMElabs-brain/9d9a0591-ec7c-4aba-9a43-100483f1193d/scratchpad/row59/home (file list), checked 2026-12-01.
- `show.sh` prints `TERM_PROGRAM`, `TERM_PROGRAM_VERSION`, `TERM`, `COLORTERM` and the size of the window, then the text file. A run in the agent's shell printed the first lines with no error. Source: /private/tmp/claude-501/-Users-peterkloss-Dev-ACMElabs-brain/9d9a0591-ec7c-4aba-9a43-100483f1193d/scratchpad/row59/test/show.sh, checked 2026-12-01.
- The four profile files pass `plutil -lint`. Their fonts are `StatuslineBar18-Regular` (A), `StatuslineFullTest-Regular` (B and D) and `GoogleSansCodeNFM-SemiBold` (C), each at size 16. The line spacing is 1 in A, B and C and 0.8333 in D. Source: /private/tmp/claude-501/-Users-peterkloss-Dev-ACMElabs-brain/9d9a0591-ec7c-4aba-9a43-100483f1193d/scratchpad/row59/tools/make-profiles.py and /private/tmp/claude-501/-Users-peterkloss-Dev-ACMElabs-brain/9d9a0591-ec7c-4aba-9a43-100483f1193d/scratchpad/row59/test/Brain test A.terminal, checked 2026-12-01.
- The full test font has 11634 glyphs and 2551520 bytes. It holds the 61 codes of the statusline font with the glyphs of that font, and U+0041, U+E0B4, U+E0B6 and U+2800 from the Nerd Font. CoreText loads the file and finds a glyph for U+0041, U+0020, U+2800, U+E0B4, U+E0B6, U+E0D6, U+16A1, U+16D8, U+100010 and U+10001A. Source: /private/tmp/claude-501/-Users-peterkloss-Dev-ACMElabs-brain/9d9a0591-ec7c-4aba-9a43-100483f1193d/scratchpad/row59/test/StatuslineFullTest.ttf (made by /private/tmp/claude-501/-Users-peterkloss-Dev-ACMElabs-brain/9d9a0591-ec7c-4aba-9a43-100483f1193d/scratchpad/row59/tools/make-full-test-font.py, checked by /private/tmp/claude-501/-Users-peterkloss-Dev-ACMElabs-brain/9d9a0591-ec7c-4aba-9a43-100483f1193d/scratchpad/row59/tools/file-font-check.py), checked 2026-12-01.
- The full test font is not installed: `NSFont.fontWithName` gives no font for `StatuslineFullTest-Regular`. Source: /private/tmp/claude-501/-Users-peterkloss-Dev-ACMElabs-brain/9d9a0591-ec7c-4aba-9a43-100483f1193d/scratchpad/row59/tools/make-profiles.py (its output "installed now: False"), checked 2026-12-01.
- This machine has a built-in Retina display (3456 x 2234) and an external display of 5120 x 1440 with no scale. Source: command `system_profiler SPDisplaysDataType`, checked 2026-12-01.

## Follow-ups
- For IDEA-022#60: if the first version supports Apple Terminal, the font build must make a full font: the letters of the text font, the two round ends, the spacer and the special characters in one file. DEC-124 describes a font with the special characters only. Is the full font a second output of the build, or the one font for each terminal?
- For IDEA-022#60: the full font becomes the font of all text in the profile. A person who uses SF Mono Terminal today gets Google Sans Code for all text. DEC-149 has the question to the person; the spec must say this effect in that question.
- Does Claude Code pass the 24-bit colors and the special characters of the mod to Apple Terminal with no change? The test prints a file. A look at a Claude Code session in Apple Terminal answers it, and Peter must start that session.
- A person can have the setting "Unicode East Asian Ambiguous characters are wide" on. Then each private-use code is two cells wide. Does the setup read this setting and stop, or does the build move the dividers, the round ends and the icons to codes that are not private-use codes?
- Why does AppKit give a line of 24 for the Nerd Font when the font is made by its name, and 20 for the statusline font? The answer decides if a full font can get a line of 20 from its own tables.
- Gap for the domain-modeling skill: the glossary has no word for the round end of a pill (the script says "cap"), for the divider between two parts, for a cell, or for a profile of a terminal.
- Side effects: no setting changed and no window opened. Files are only in the session scratch folder `row59`. `uv run --with` put fonttools, pypdf and pyobjc packages into the cache of `uv`. `curl` and the search tool fetched pages from apple.com, github.com, unicode.org and macrumors.com, with no personal data in a request.

## Next action
None.
